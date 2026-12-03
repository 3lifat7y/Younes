using System.IO.Compression;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using PosSystem.Application.Common.Interfaces;
using PosSystem.Infrastructure.Persistence;

namespace PosSystem.Infrastructure.Services;

/// <summary>
/// Creates a portable compressed ZIP backup containing all database tables in JSON format.
/// Works identically across SQL Server (including remote/shared hosting), SQLite, and InMemory providers.
/// </summary>
public class DatabaseBackupService : IDatabaseBackupService
{
    private readonly ApplicationDbContext _context;
    private readonly ITimeZoneService _timeZoneService;

    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        WriteIndented = true,
        ReferenceHandler = ReferenceHandler.IgnoreCycles,
        DefaultIgnoreCondition = JsonIgnoreCondition.Never
    };

    public DatabaseBackupService(ApplicationDbContext context, ITimeZoneService timeZoneService)
    {
        _context = context;
        _timeZoneService = timeZoneService;
    }

    public async Task<DatabaseBackupResult> CreateBackupAsync(CancellationToken cancellationToken = default)
    {
        var utcNow = DateTime.UtcNow;
        var cairoStamp = _timeZoneService.ConvertToCairoLocal(utcNow).ToString("yyyy-MM-dd-HHmm");

        var appUsers = await _context.AppUsers.IgnoreQueryFilters().AsNoTracking().ToListAsync(cancellationToken);
        var userPermissions = await _context.UserSectionPermissions.IgnoreQueryFilters().AsNoTracking().ToListAsync(cancellationToken);
        var systemAuthSettings = await _context.SystemAuthSettings.IgnoreQueryFilters().AsNoTracking().ToListAsync(cancellationToken);
        var categories = await _context.Categories.IgnoreQueryFilters().AsNoTracking().ToListAsync(cancellationToken);
        var suppliers = await _context.Suppliers.IgnoreQueryFilters().AsNoTracking().ToListAsync(cancellationToken);
        var products = await _context.Products.IgnoreQueryFilters().AsNoTracking().ToListAsync(cancellationToken);
        var barcodes = await _context.Barcodes.IgnoreQueryFilters().AsNoTracking().ToListAsync(cancellationToken);
        var barcodeReservations = await _context.BarcodeReservations.IgnoreQueryFilters().AsNoTracking().ToListAsync(cancellationToken);
        var barcodeHistories = await _context.BarcodeHistories.IgnoreQueryFilters().AsNoTracking().ToListAsync(cancellationToken);
        var inventoryItems = await _context.InventoryItems.IgnoreQueryFilters().AsNoTracking().ToListAsync(cancellationToken);
        var customers = await _context.Customers.IgnoreQueryFilters().AsNoTracking().ToListAsync(cancellationToken);
        var customerBalanceAdjustments = await _context.CustomerBalanceAdjustments.IgnoreQueryFilters().AsNoTracking().ToListAsync(cancellationToken);
        var purchaseInvoices = await _context.PurchaseInvoices.IgnoreQueryFilters().AsNoTracking().ToListAsync(cancellationToken);
        var purchaseInvoiceItems = await _context.PurchaseInvoiceItems.IgnoreQueryFilters().AsNoTracking().ToListAsync(cancellationToken);
        var salesInvoices = await _context.SalesInvoices.IgnoreQueryFilters().AsNoTracking().ToListAsync(cancellationToken);
        var salesInvoiceItems = await _context.SalesInvoiceItems.IgnoreQueryFilters().AsNoTracking().ToListAsync(cancellationToken);
        var salePayments = await _context.SalePayments.IgnoreQueryFilters().AsNoTracking().ToListAsync(cancellationToken);
        var returns = await _context.Returns.IgnoreQueryFilters().AsNoTracking().ToListAsync(cancellationToken);
        var returnItems = await _context.ReturnItems.IgnoreQueryFilters().AsNoTracking().ToListAsync(cancellationToken);

        var metadata = new
        {
            exportedAtUtc = utcNow,
            exportedAtCairo = _timeZoneService.FormatCairoLocal(utcNow),
            provider = _context.Database.ProviderName ?? "Unknown",
            counts = new
            {
                appUsers = appUsers.Count,
                userPermissions = userPermissions.Count,
                systemAuthSettings = systemAuthSettings.Count,
                categories = categories.Count,
                suppliers = suppliers.Count,
                products = products.Count,
                barcodes = barcodes.Count,
                barcodeReservations = barcodeReservations.Count,
                barcodeHistories = barcodeHistories.Count,
                inventoryItems = inventoryItems.Count,
                customers = customers.Count,
                customerBalanceAdjustments = customerBalanceAdjustments.Count,
                purchaseInvoices = purchaseInvoices.Count,
                purchaseInvoiceItems = purchaseInvoiceItems.Count,
                salesInvoices = salesInvoices.Count,
                salesInvoiceItems = salesInvoiceItems.Count,
                salePayments = salePayments.Count,
                returns = returns.Count,
                returnItems = returnItems.Count
            }
        };

        var payload = new
        {
            metadata,
            tables = new
            {
                appUsers,
                userPermissions,
                systemAuthSettings,
                categories,
                suppliers,
                products,
                barcodes,
                barcodeReservations,
                barcodeHistories,
                inventoryItems,
                customers,
                customerBalanceAdjustments,
                purchaseInvoices,
                purchaseInvoiceItems,
                salesInvoices,
                salesInvoiceItems,
                salePayments,
                returns,
                returnItems
            }
        };

        using var ms = new MemoryStream();
        using (var archive = new ZipArchive(ms, ZipArchiveMode.Create, leaveOpen: true))
        {
            var metaEntry = archive.CreateEntry("backup-metadata.json", CompressionLevel.Optimal);
            await using (var metaStream = metaEntry.Open())
            {
                await JsonSerializer.SerializeAsync(metaStream, metadata, JsonOptions, cancellationToken);
            }

            var dataEntry = archive.CreateEntry("database-backup.json", CompressionLevel.Optimal);
            await using (var dataStream = dataEntry.Open())
            {
                await JsonSerializer.SerializeAsync(dataStream, payload, JsonOptions, cancellationToken);
            }
        }

        return new DatabaseBackupResult(
            ms.ToArray(),
            $"younes-pos-backup-{cairoStamp}.zip",
            "application/zip");
    }
}
