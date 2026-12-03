using MediatR;
using Microsoft.EntityFrameworkCore;
using PosSystem.Application.Common.Interfaces;

namespace PosSystem.Application.Features.Products.Queries.ExportProducts;

public record ExportProductsResult(byte[] Content, string FileName, string ContentType);

public record ExportProductsQuery : IRequest<ExportProductsResult>;

public class ExportProductsQueryHandler : IRequestHandler<ExportProductsQuery, ExportProductsResult>
{
    private readonly IApplicationDbContext _context;
    private readonly IProductExcelExporter _excelExporter;
    private readonly ITimeZoneService _timeZoneService;

    public ExportProductsQueryHandler(
        IApplicationDbContext context,
        IProductExcelExporter excelExporter,
        ITimeZoneService timeZoneService)
    {
        _context = context;
        _excelExporter = excelExporter;
        _timeZoneService = timeZoneService;
    }

    public async Task<ExportProductsResult> Handle(ExportProductsQuery request, CancellationToken cancellationToken)
    {
        var products = await _context.Products
            .AsNoTracking()
            .OrderBy(p => p.Id)
            .Select(p => new ProductExportItemDto(
                p.Id,
                p.Name,
                p.Barcode != null ? p.Barcode.BarcodeNumber : null,
                p.Barcode != null ? p.Barcode.BarcodeFormat : null,
                p.Barcode != null ? p.Barcode.Source : null,
                p.CategoryId,
                p.Category != null ? p.Category.Name : null,
                p.SupplierId,
                p.Supplier != null ? p.Supplier.Name : null,
                p.DefaultPurchasePrice,
                p.SellingPrice,
                p.InventoryItem != null,
                p.InventoryItem != null ? p.InventoryItem.AvailableQuantity : null,
                p.InventoryItem != null ? p.InventoryItem.LastUpdatedUtc : null,
                p.CreatedAtUtc,
                p.CreatedByUserId,
                p.LastModifiedAtUtc,
                p.LastModifiedByUserId))
            .ToListAsync(cancellationToken);

        var bytes = await _excelExporter.ExportProductsAsync(products, cancellationToken);
        var cairoDate = _timeZoneService.ConvertToCairoLocal(DateTime.UtcNow).ToString("yyyy-MM-dd");

        return new ExportProductsResult(
            bytes,
            $"products-{cairoDate}.xlsx",
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    }
}
