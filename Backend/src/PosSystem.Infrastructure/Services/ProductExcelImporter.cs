using System.Globalization;
using ClosedXML.Excel;
using PosSystem.Application.Common.Interfaces;
using PosSystem.Domain.Exceptions;

namespace PosSystem.Infrastructure.Services;

/// <summary>
/// ClosedXML-backed Excel parser supporting the full export format and flexible header matching.
/// </summary>
public class ProductExcelImporter : IProductExcelImporter
{
    public IReadOnlyList<ProductImportRowDto> ParseProducts(Stream excelStream)
    {
        if (excelStream == null || !excelStream.CanRead)
        {
            throw new BusinessRuleValidationException("INVALID_EXCEL_FILE", "يرجى إرفاق ملف Excel صالح.");
        }

        XLWorkbook workbook;
        try
        {
            workbook = new XLWorkbook(excelStream);
        }
        catch (Exception)
        {
            throw new BusinessRuleValidationException("INVALID_EXCEL_FILE", "تعذر قراءة الملف. تأكد من أنه ملف Excel (.xlsx) صحيح غير تالف.");
        }

        using (workbook)
        {
            var worksheet = workbook.Worksheets.FirstOrDefault(w =>
                string.Equals(w.Name, "Products", StringComparison.OrdinalIgnoreCase))
                ?? workbook.Worksheets.FirstOrDefault();

            if (worksheet == null)
            {
                throw new BusinessRuleValidationException("EMPTY_EXCEL_FILE", "ملف الإكسيل لا يحتوي على أي أوراق عمل.");
            }

            var firstRow = worksheet.FirstRowUsed();
            var lastRow = worksheet.LastRowUsed();
            if (firstRow == null || lastRow == null || lastRow.RowNumber() < 2)
            {
                throw new BusinessRuleValidationException("EMPTY_EXCEL_FILE", "ملف الإكسيل فارغ ولا يحتوي على بيانات منتجات.");
            }

            var headerMap = new Dictionary<string, int>(StringComparer.OrdinalIgnoreCase);
            var headerRow = worksheet.Row(1);
            var lastCol = worksheet.LastColumnUsed()?.ColumnNumber() ?? 0;

            for (int col = 1; col <= lastCol; col++)
            {
                var headerText = headerRow.Cell(col).GetString().Trim();
                if (!string.IsNullOrWhiteSpace(headerText) && !headerMap.ContainsKey(headerText))
                {
                    headerMap[headerText] = col;
                }
            }

            var nameCol = FindColumn(headerMap, "Name", "ProductName", "اسم المنتج", "الاسم");
            if (nameCol == null)
            {
                throw new BusinessRuleValidationException(
                    "MISSING_NAME_COLUMN",
                    "ملف الإكسيل يجب أن يحتوي على عمود باسم 'Name' لأسماء المنتجات.");
            }

            var barcodeCol = FindColumn(headerMap, "BarcodeNumber", "Barcode", "الباركود");
            var barcodeFormatCol = FindColumn(headerMap, "BarcodeFormat");
            var barcodeSourceCol = FindColumn(headerMap, "BarcodeSource");
            var categoryIdCol = FindColumn(headerMap, "CategoryId");
            var categoryNameCol = FindColumn(headerMap, "CategoryName", "Category", "التصنيف");
            var supplierIdCol = FindColumn(headerMap, "SupplierId");
            var supplierNameCol = FindColumn(headerMap, "SupplierName", "Supplier", "المورد");
            var purchasePriceCol = FindColumn(headerMap, "DefaultPurchasePrice", "PurchasePrice", "CostPrice", "سعر الشراء");
            var sellingPriceCol = FindColumn(headerMap, "SellingPrice", "Price", "سعر البيع");
            var hasInventoryCol = FindColumn(headerMap, "HasInventoryRecord");
            var quantityCol = FindColumn(headerMap, "AvailableQuantity", "Quantity", "Stock", "الكمية");

            var rows = new List<ProductImportRowDto>();

            for (int rowNum = 2; rowNum <= lastRow.RowNumber(); rowNum++)
            {
                var row = worksheet.Row(rowNum);
                if (row.IsEmpty())
                {
                    continue;
                }

                var name = GetCellText(row.Cell(nameCol.Value));
                var barcode = barcodeCol.HasValue ? GetCellText(row.Cell(barcodeCol.Value)) : null;

                // Skip completely blank trailing rows
                if (string.IsNullOrWhiteSpace(name) && string.IsNullOrWhiteSpace(barcode))
                {
                    continue;
                }

                var barcodeFormat = barcodeFormatCol.HasValue ? GetCellText(row.Cell(barcodeFormatCol.Value)) : null;
                var barcodeSource = barcodeSourceCol.HasValue ? GetCellText(row.Cell(barcodeSourceCol.Value)) : null;
                var categoryId = categoryIdCol.HasValue ? GetNullableInt(row.Cell(categoryIdCol.Value)) : null;
                var categoryName = categoryNameCol.HasValue ? GetCellText(row.Cell(categoryNameCol.Value)) : null;
                var supplierId = supplierIdCol.HasValue ? GetNullableInt(row.Cell(supplierIdCol.Value)) : null;
                var supplierName = supplierNameCol.HasValue ? GetCellText(row.Cell(supplierNameCol.Value)) : null;
                var purchasePrice = purchasePriceCol.HasValue ? GetDecimal(row.Cell(purchasePriceCol.Value)) : 0m;
                var sellingPrice = sellingPriceCol.HasValue ? GetDecimal(row.Cell(sellingPriceCol.Value)) : 0m;
                var qty = quantityCol.HasValue ? GetNullableInt(row.Cell(quantityCol.Value)) : null;
                var hasInventory = hasInventoryCol.HasValue
                    ? GetBool(row.Cell(hasInventoryCol.Value))
                    : qty.HasValue;

                rows.Add(new ProductImportRowDto(
                    rowNum,
                    name ?? string.Empty,
                    string.IsNullOrWhiteSpace(barcode) ? null : barcode.Trim(),
                    string.IsNullOrWhiteSpace(barcodeFormat) ? null : barcodeFormat.Trim(),
                    string.IsNullOrWhiteSpace(barcodeSource) ? null : barcodeSource.Trim(),
                    string.IsNullOrWhiteSpace(categoryName) ? null : categoryName.Trim(),
                    categoryId,
                    string.IsNullOrWhiteSpace(supplierName) ? null : supplierName.Trim(),
                    supplierId,
                    purchasePrice,
                    sellingPrice,
                    hasInventory,
                    qty));
            }

            return rows;
        }
    }

    private static int? FindColumn(Dictionary<string, int> headerMap, params string[] candidates)
    {
        foreach (var candidate in candidates)
        {
            if (headerMap.TryGetValue(candidate, out var col))
            {
                return col;
            }
        }
        return null;
    }

    private static string? GetCellText(IXLCell cell)
    {
        if (cell.IsEmpty()) return null;

        if (cell.DataType == XLDataType.Number)
        {
            return cell.GetDouble().ToString("0.################", CultureInfo.InvariantCulture);
        }

        var text = cell.GetString()?.Trim();
        return string.IsNullOrWhiteSpace(text) ? null : text;
    }

    private static decimal GetDecimal(IXLCell cell)
    {
        if (cell.IsEmpty()) return 0m;
        if (cell.DataType == XLDataType.Number)
        {
            return Convert.ToDecimal(cell.GetDouble(), CultureInfo.InvariantCulture);
        }

        var text = cell.GetString()?.Trim();
        return decimal.TryParse(text, NumberStyles.Any, CultureInfo.InvariantCulture, out var parsed)
            ? parsed
            : 0m;
    }

    private static int? GetNullableInt(IXLCell cell)
    {
        if (cell.IsEmpty()) return null;
        if (cell.DataType == XLDataType.Number)
        {
            return Convert.ToInt32(Math.Round(cell.GetDouble(), MidpointRounding.AwayFromZero));
        }

        var text = cell.GetString()?.Trim();
        if (string.IsNullOrWhiteSpace(text)) return null;

        if (int.TryParse(text, NumberStyles.Integer, CultureInfo.InvariantCulture, out var parsed))
        {
            return parsed;
        }

        if (decimal.TryParse(text, NumberStyles.Any, CultureInfo.InvariantCulture, out var dec))
        {
            return Convert.ToInt32(Math.Round(dec, MidpointRounding.AwayFromZero));
        }

        return null;
    }

    private static bool GetBool(IXLCell cell)
    {
        if (cell.IsEmpty()) return false;
        if (cell.DataType == XLDataType.Boolean) return cell.GetBoolean();
        var text = cell.GetString()?.Trim();
        return bool.TryParse(text, out var parsed) && parsed;
    }
}
