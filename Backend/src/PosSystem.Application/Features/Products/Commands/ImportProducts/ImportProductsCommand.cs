using MediatR;
using Microsoft.EntityFrameworkCore;
using PosSystem.Application.Common.Interfaces;
using PosSystem.Domain.Entities;

namespace PosSystem.Application.Features.Products.Commands.ImportProducts;

public record ImportProductsCommand(Stream FileStream, string FileName) : IRequest<ImportProductsResultDto>;

public record ImportProductsResultDto(
    int TotalRows,
    int ImportedCount,
    int SkippedCount,
    int FailedCount,
    IReadOnlyList<string> Warnings,
    IReadOnlyList<string> Errors);

public class ImportProductsCommandHandler : IRequestHandler<ImportProductsCommand, ImportProductsResultDto>
{
    private readonly IApplicationDbContext _context;
    private readonly IProductExcelImporter _excelImporter;
    private readonly IBarcodeService _barcodeService;
    private readonly ICurrentUserService _currentUserService;

    public ImportProductsCommandHandler(
        IApplicationDbContext context,
        IProductExcelImporter excelImporter,
        IBarcodeService barcodeService,
        ICurrentUserService currentUserService)
    {
        _context = context;
        _excelImporter = excelImporter;
        _barcodeService = barcodeService;
        _currentUserService = currentUserService;
    }

    public async Task<ImportProductsResultDto> Handle(ImportProductsCommand request, CancellationToken cancellationToken)
    {
        var parsedRows = _excelImporter.ParseProducts(request.FileStream);
        if (parsedRows.Count == 0)
        {
            return new ImportProductsResultDto(0, 0, 0, 0, Array.Empty<string>(), Array.Empty<string>());
        }

        var currentUserId = _currentUserService.UserId ?? 1;
        var now = DateTime.UtcNow;

        var warnings = new List<string>();
        var errors = new List<string>();
        int skippedCount = 0;
        int failedCount = 0;

        await using var transaction = await _context.BeginTransactionAsync(cancellationToken);
        try
        {
            // Load existing lookup maps once (no N+1 queries)
            var existingProductNames = (await _context.Products
                .AsNoTracking()
                .Select(p => p.Name)
                .ToListAsync(cancellationToken))
                .ToHashSet(StringComparer.OrdinalIgnoreCase);

            var categoriesList = await _context.Categories
                .AsNoTracking()
                .Select(c => new { c.Id, c.Name })
                .ToListAsync(cancellationToken);
            var categoryByName = new Dictionary<string, int>(StringComparer.OrdinalIgnoreCase);
            var validCategoryIds = new HashSet<int>();
            foreach (var c in categoriesList)
            {
                categoryByName.TryAdd(c.Name, c.Id);
                validCategoryIds.Add(c.Id);
            }

            var suppliersList = await _context.Suppliers
                .AsNoTracking()
                .Select(s => new { s.Id, s.Name })
                .ToListAsync(cancellationToken);
            var supplierByName = new Dictionary<string, int>(StringComparer.OrdinalIgnoreCase);
            var validSupplierIds = new HashSet<int>();
            foreach (var s in suppliersList)
            {
                supplierByName.TryAdd(s.Name, s.Id);
                validSupplierIds.Add(s.Id);
            }

            var existingBarcodesList = await _context.Barcodes
                .IgnoreQueryFilters()
                .Include(b => b.Product)
                .ToListAsync(cancellationToken);
            var existingBarcodes = new Dictionary<string, Barcode>(StringComparer.OrdinalIgnoreCase);
            foreach (var b in existingBarcodesList)
            {
                existingBarcodes.TryAdd(b.BarcodeNumber, b);
            }

            var existingReservationsList = await _context.BarcodeReservations
                .IgnoreQueryFilters()
                .Include(r => r.Product)
                .ToListAsync(cancellationToken);
            var existingReservations = new Dictionary<string, BarcodeReservation>(StringComparer.OrdinalIgnoreCase);
            foreach (var r in existingReservationsList)
            {
                existingReservations.TryAdd(r.BarcodeNumber, r);
            }

            // 1. Pre-create any missing categories and suppliers referenced by name
            var newCategories = new List<Category>();
            var newSuppliers = new List<Supplier>();

            foreach (var row in parsedRows)
            {
                if (!string.IsNullOrWhiteSpace(row.CategoryName) &&
                    row.CategoryName.Trim().Length >= 2 &&
                    !categoryByName.ContainsKey(row.CategoryName.Trim()) &&
                    newCategories.All(c => !string.Equals(c.Name, row.CategoryName.Trim(), StringComparison.OrdinalIgnoreCase)))
                {
                    newCategories.Add(new Category(row.CategoryName.Trim()));
                }

                if (!string.IsNullOrWhiteSpace(row.SupplierName) &&
                    row.SupplierName.Trim().Length >= 2 &&
                    !supplierByName.ContainsKey(row.SupplierName.Trim()) &&
                    newSuppliers.All(s => !string.Equals(s.Name, row.SupplierName.Trim(), StringComparison.OrdinalIgnoreCase)))
                {
                    newSuppliers.Add(new Supplier(row.SupplierName.Trim()));
                }
            }

            if (newCategories.Count > 0 || newSuppliers.Count > 0)
            {
                _context.Categories.AddRange(newCategories);
                _context.Suppliers.AddRange(newSuppliers);
                await _context.SaveChangesAsync(cancellationToken);

                foreach (var c in newCategories)
                {
                    categoryByName.TryAdd(c.Name, c.Id);
                    validCategoryIds.Add(c.Id);
                }
                foreach (var s in newSuppliers)
                {
                    supplierByName.TryAdd(s.Name, s.Id);
                    validSupplierIds.Add(s.Id);
                }
            }

            // 2. Prepare valid new Product entities
            var stagedImports = new List<(Product Entity, ProductImportRowDto Row)>();

            foreach (var row in parsedRows)
            {
                var trimmedName = row.Name?.Trim() ?? string.Empty;
                if (trimmedName.Length < 2 || trimmedName.Length > 200)
                {
                    failedCount++;
                    errors.Add($"صف {row.RowNumber}: اسم المنتج غير صالح (يجب أن يكون بين 2 و 200 حرف).");
                    continue;
                }

                if (row.DefaultPurchasePrice < 0 || row.SellingPrice < 0)
                {
                    failedCount++;
                    errors.Add($"صف {row.RowNumber} ({trimmedName}): لا يمكن أن يكون السعر سالباً.");
                    continue;
                }

                if (existingProductNames.Contains(trimmedName))
                {
                    skippedCount++;
                    continue;
                }

                int? resolvedCategoryId = null;
                if (!string.IsNullOrWhiteSpace(row.CategoryName) && categoryByName.TryGetValue(row.CategoryName.Trim(), out var catIdByName))
                {
                    resolvedCategoryId = catIdByName;
                }
                else if (row.CategoryId.HasValue && validCategoryIds.Contains(row.CategoryId.Value))
                {
                    resolvedCategoryId = row.CategoryId.Value;
                }

                int? resolvedSupplierId = null;
                if (!string.IsNullOrWhiteSpace(row.SupplierName) && supplierByName.TryGetValue(row.SupplierName.Trim(), out var supIdByName))
                {
                    resolvedSupplierId = supIdByName;
                }
                else if (row.SupplierId.HasValue && validSupplierIds.Contains(row.SupplierId.Value))
                {
                    resolvedSupplierId = row.SupplierId.Value;
                }

                var product = new Product(
                    trimmedName,
                    resolvedCategoryId,
                    resolvedSupplierId,
                    row.DefaultPurchasePrice,
                    row.SellingPrice);

                _context.Products.Add(product);
                existingProductNames.Add(trimmedName);
                stagedImports.Add((product, row));
            }

            if (stagedImports.Count > 0)
            {
                await _context.SaveChangesAsync(cancellationToken);

                // 3. Attach Barcodes & Initial Inventory for newly created products
                foreach (var (product, row) in stagedImports)
                {
                    if (!string.IsNullOrWhiteSpace(row.BarcodeNumber))
                    {
                        var code = row.BarcodeNumber.Trim();
                        var activeBarcodeConflict = existingBarcodes.TryGetValue(code, out var existingBarcode) &&
                                                    existingBarcode.Product != null &&
                                                    !existingBarcode.Product.IsDeleted;
                        var activeReservationConflict = existingReservations.TryGetValue(code, out var existingReservation) &&
                                                        existingReservation.Product != null &&
                                                        !existingReservation.Product.IsDeleted;

                        if (activeBarcodeConflict || activeReservationConflict)
                        {
                            warnings.Add($"صف {row.RowNumber} ({product.Name}): تم استيراد المنتج بدون الباركود '{code}' لأنه مستخدم بالفعل.");
                        }
                        else
                        {
                            if (existingBarcode != null)
                            {
                                _context.Barcodes.Remove(existingBarcode);
                                existingBarcodes.Remove(code);
                            }

                            if (existingReservation != null)
                            {
                                existingReservation.ReassignToProduct(product.Id, currentUserId);
                            }
                            else
                            {
                                var newReservation = new BarcodeReservation(
                                    code,
                                    product.Id,
                                    currentUserId,
                                    BarcodeReservation.StatusActive);
                                _context.BarcodeReservations.Add(newReservation);
                                existingReservations[code] = newReservation;
                            }

                            var format = string.IsNullOrWhiteSpace(row.BarcodeFormat)
                                ? _barcodeService.DetectSymbology(code)
                                : row.BarcodeFormat.Trim();
                            var source = string.IsNullOrWhiteSpace(row.BarcodeSource)
                                ? Barcode.SourceManual
                                : row.BarcodeSource.Trim();

                            var barcode = new Barcode(product.Id, code, format, source);
                            _context.Barcodes.Add(barcode);
                            existingBarcodes[code] = barcode;
                        }
                    }

                    if (row.HasInventoryRecord && row.AvailableQuantity.HasValue)
                    {
                        _context.InventoryItems.Add(new InventoryItem(product.Id, row.AvailableQuantity.Value, now));
                    }
                }

                await _context.SaveChangesAsync(cancellationToken);
            }

            await transaction.CommitAsync(cancellationToken);

            return new ImportProductsResultDto(
                parsedRows.Count,
                stagedImports.Count,
                skippedCount,
                failedCount,
                warnings,
                errors);
        }
        catch
        {
            await transaction.RollbackAsync(cancellationToken);
            throw;
        }
    }
}
