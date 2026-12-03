namespace PosSystem.Application.Common.Interfaces;

public record ProductImportRowDto(
    int RowNumber,
    string Name,
    string? BarcodeNumber,
    string? BarcodeFormat,
    string? BarcodeSource,
    string? CategoryName,
    int? CategoryId,
    string? SupplierName,
    int? SupplierId,
    decimal DefaultPurchasePrice,
    decimal SellingPrice,
    bool HasInventoryRecord,
    int? AvailableQuantity);

/// <summary>
/// Parses an uploaded Excel (.xlsx) workbook into structured product import rows.
/// </summary>
public interface IProductExcelImporter
{
    IReadOnlyList<ProductImportRowDto> ParseProducts(Stream excelStream);
}
