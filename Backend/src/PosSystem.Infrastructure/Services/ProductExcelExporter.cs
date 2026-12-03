using ClosedXML.Excel;
using PosSystem.Application.Common.Interfaces;

namespace PosSystem.Infrastructure.Services;

/// <summary>
/// ClosedXML-backed Excel exporter producing a clean, flat .xlsx sheet suitable for system migration and re-import.
/// </summary>
public class ProductExcelExporter : IProductExcelExporter
{
    private static readonly string[] Headers =
    [
        "Id",
        "Name",
        "BarcodeNumber",
        "BarcodeFormat",
        "BarcodeSource",
        "CategoryId",
        "CategoryName",
        "SupplierId",
        "SupplierName",
        "DefaultPurchasePrice",
        "SellingPrice",
        "HasInventoryRecord",
        "AvailableQuantity",
        "InventoryLastUpdatedUtc",
        "CreatedAtUtc",
        "CreatedByUserId",
        "LastModifiedAtUtc",
        "LastModifiedByUserId"
    ];

    public Task<byte[]> ExportProductsAsync(IReadOnlyList<ProductExportItemDto> products, CancellationToken cancellationToken = default)
    {
        using var workbook = new XLWorkbook();
        var worksheet = workbook.Worksheets.Add("Products");

        for (int col = 0; col < Headers.Length; col++)
        {
            var cell = worksheet.Cell(1, col + 1);
            cell.Value = Headers[col];
            cell.Style.Font.Bold = true;
            cell.Style.Fill.BackgroundColor = XLColor.FromHtml("#F2F4F7");
        }

        for (int i = 0; i < products.Count; i++)
        {
            cancellationToken.ThrowIfCancellationRequested();
            var row = i + 2;
            var p = products[i];

            worksheet.Cell(row, 1).Value = p.Id;
            worksheet.Cell(row, 2).Value = p.Name;

            var barcodeCell = worksheet.Cell(row, 3);
            barcodeCell.Style.NumberFormat.Format = "@";
            barcodeCell.Value = p.BarcodeNumber ?? string.Empty;

            worksheet.Cell(row, 4).Value = p.BarcodeFormat ?? string.Empty;
            worksheet.Cell(row, 5).Value = p.BarcodeSource ?? string.Empty;

            if (p.CategoryId.HasValue) worksheet.Cell(row, 6).Value = p.CategoryId.Value;
            worksheet.Cell(row, 7).Value = p.CategoryName ?? string.Empty;

            if (p.SupplierId.HasValue) worksheet.Cell(row, 8).Value = p.SupplierId.Value;
            worksheet.Cell(row, 9).Value = p.SupplierName ?? string.Empty;

            var purchasePriceCell = worksheet.Cell(row, 10);
            purchasePriceCell.Value = p.DefaultPurchasePrice;
            purchasePriceCell.Style.NumberFormat.Format = "0.00##";

            var sellingPriceCell = worksheet.Cell(row, 11);
            sellingPriceCell.Value = p.SellingPrice;
            sellingPriceCell.Style.NumberFormat.Format = "0.00##";

            worksheet.Cell(row, 12).Value = p.HasInventoryRecord;
            if (p.AvailableQuantity.HasValue) worksheet.Cell(row, 13).Value = p.AvailableQuantity.Value;

            SetUtcDateCell(worksheet.Cell(row, 14), p.InventoryLastUpdatedUtc);
            SetUtcDateCell(worksheet.Cell(row, 15), p.CreatedAtUtc);

            if (p.CreatedByUserId.HasValue) worksheet.Cell(row, 16).Value = p.CreatedByUserId.Value;
            SetUtcDateCell(worksheet.Cell(row, 17), p.LastModifiedAtUtc);
            if (p.LastModifiedByUserId.HasValue) worksheet.Cell(row, 18).Value = p.LastModifiedByUserId.Value;
        }

        worksheet.SheetView.FreezeRows(1);
        worksheet.Columns().AdjustToContents();

        using var ms = new MemoryStream();
        workbook.SaveAs(ms);
        return Task.FromResult(ms.ToArray());
    }

    private static void SetUtcDateCell(IXLCell cell, DateTime? value)
    {
        if (!value.HasValue) return;
        cell.Value = value.Value;
        cell.Style.DateFormat.Format = "yyyy-MM-dd HH:mm:ss";
    }
}
