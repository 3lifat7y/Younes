namespace PosSystem.Application.Common.Interfaces;

public record ProductExportItemDto(
    int Id,
    string Name,
    string? BarcodeNumber,
    string? BarcodeFormat,
    string? BarcodeSource,
    int? CategoryId,
    string? CategoryName,
    int? SupplierId,
    string? SupplierName,
    decimal DefaultPurchasePrice,
    decimal SellingPrice,
    bool HasInventoryRecord,
    int? AvailableQuantity,
    DateTime? InventoryLastUpdatedUtc,
    DateTime CreatedAtUtc,
    int? CreatedByUserId,
    DateTime? LastModifiedAtUtc,
    int? LastModifiedByUserId);

/// <summary>
/// Generates a flat, import-ready Excel (.xlsx) workbook containing full product catalog details.
/// </summary>
public interface IProductExcelExporter
{
    Task<byte[]> ExportProductsAsync(IReadOnlyList<ProductExportItemDto> products, CancellationToken cancellationToken = default);
}
