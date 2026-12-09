using System.Collections.Concurrent;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Printing;
using System.Drawing.Text;
using PosSystem.PrintAgent.Models;

namespace PosSystem.PrintAgent.Services;

public sealed class DirectPrinterService
{
    private const int ThermalWidthHundredths = 283; // 72mm printable width (72 / 25.4 * 100)
    private const float ThermalWidthPt = 204f; // 72mm in points (72 / 25.4 * 72)

    private readonly ConcurrentDictionary<string, SemaphoreSlim> _printerLocks = new(StringComparer.OrdinalIgnoreCase);
    private readonly AgentConfigStore _configStore;

    public DirectPrinterService(AgentConfigStore configStore)
    {
        _configStore = configStore;
    }

    public IReadOnlyList<PrinterInfoDto> GetInstalledPrinters()
    {
        var defaultPrinter = new PrinterSettings().PrinterName;
        var list = new List<PrinterInfoDto>();

        foreach (string name in PrinterSettings.InstalledPrinters)
        {
            var ps = new PrinterSettings { PrinterName = name };
            var (isOffline, portName, queuedJobs, statusText) = WinSpoolerProbe.Inspect(name);
            list.Add(new PrinterInfoDto(
                Name: name,
                IsDefault: string.Equals(name, defaultPrinter, StringComparison.OrdinalIgnoreCase),
                IsValid: ps.IsValid,
                IsOffline: isOffline,
                PortName: portName,
                QueuedJobs: queuedJobs,
                StatusText: statusText
            ));
        }

        return list;
    }

    public async Task<PrintResponseDto> PrintReceiptAsync(PrintReceiptRequest request, CancellationToken ct = default)
    {
        string? printerName = !string.IsNullOrWhiteSpace(request.PrinterName)
            ? request.PrinterName.Trim()
            : _configStore.Get().ReceiptPrinterName;

        if (string.IsNullOrWhiteSpace(printerName))
        {
            return new PrintResponseDto(false, "يرجى اختيار طابعة الفواتير من الإعدادات وحفظها أولاً.", ErrorCode: "PRINTER_NOT_CONFIGURED");
        }

        int copies = Math.Clamp(request.Copies <= 0 ? _configStore.Get().ReceiptCopies : request.Copies, 1, 10);
        return await ExecuteWithPrinterLockAsync(printerName, () =>
        {
            var r = request.Receipt;
            int totalHeightHundredths = MeasureThermalReceiptHeight(r);

            for (int copy = 0; copy < copies; copy++)
            {
                using var doc = CreateThermalDocument(printerName, $"Receipt-{r.InvoiceNumber}", totalHeightHundredths);
                doc.PrintPage += (_, e) =>
                {
                    if (e.Graphics is null) return;
                    DrawThermalReceipt(e.Graphics, r);
                    e.HasMorePages = false;
                };
                doc.Print();
            }

            return new PrintResponseDto(true, $"تمت طباعة الفاتورة ({r.InvoiceNumber}) على طابعة {printerName}.", printerName);
        }, ct);
    }

    public async Task<PrintResponseDto> PrintDailyReportAsync(PrintDailyReportRequest request, CancellationToken ct = default)
    {
        string? printerName = !string.IsNullOrWhiteSpace(request.PrinterName)
            ? request.PrinterName.Trim()
            : _configStore.Get().ReceiptPrinterName;

        if (string.IsNullOrWhiteSpace(printerName))
        {
            return new PrintResponseDto(false, "يرجى اختيار طابعة الفواتير من الإعدادات وحفظها أولاً.", ErrorCode: "PRINTER_NOT_CONFIGURED");
        }

        int copies = Math.Clamp(request.Copies <= 0 ? 1 : request.Copies, 1, 5);
        return await ExecuteWithPrinterLockAsync(printerName, () =>
        {
            int totalHeightHundredths = MeasureDailyReportHeight(request.Summary, request.Invoices);

            for (int copy = 0; copy < copies; copy++)
            {
                using var doc = CreateThermalDocument(printerName, $"DailyReport-{request.Summary?.DateLocal ?? "today"}", totalHeightHundredths);
                doc.PrintPage += (_, e) =>
                {
                    if (e.Graphics is null) return;
                    DrawDailyReport(e.Graphics, request.Summary, request.Invoices);
                    e.HasMorePages = false;
                };
                doc.Print();
            }

            return new PrintResponseDto(true, $"تمت طباعة التقرير اليومي على طابعة {printerName}.", printerName);
        }, ct);
    }

    public async Task<PrintResponseDto> PrintReturnsReceiptAsync(PrintReturnsReceiptRequest request, CancellationToken ct = default)
    {
        string? printerName = !string.IsNullOrWhiteSpace(request.PrinterName)
            ? request.PrinterName.Trim()
            : _configStore.Get().ReceiptPrinterName;

        if (string.IsNullOrWhiteSpace(printerName))
        {
            return new PrintResponseDto(false, "يرجى اختيار طابعة الفواتير من الإعدادات وحفظها أولاً.", ErrorCode: "PRINTER_NOT_CONFIGURED");
        }

        int copies = Math.Clamp(request.Copies <= 0 ? 1 : request.Copies, 1, 5);
        return await ExecuteWithPrinterLockAsync(printerName, () =>
        {
            var r = request.Receipt;
            int totalHeightHundredths = MeasureReturnsReceiptHeight(r);

            for (int copy = 0; copy < copies; copy++)
            {
                using var doc = CreateThermalDocument(printerName, $"Return-{r.ReturnNumber}", totalHeightHundredths);
                doc.PrintPage += (_, e) =>
                {
                    if (e.Graphics is null) return;
                    DrawReturnsReceipt(e.Graphics, r);
                    e.HasMorePages = false;
                };
                doc.Print();
            }

            return new PrintResponseDto(true, $"تمت طباعة إيصال المرتجع ({r.ReturnNumber}) على طابعة {printerName}.", printerName);
        }, ct);
    }

    public async Task<PrintResponseDto> PrintBarcodeAsync(PrintBarcodeRequest request, CancellationToken ct = default)
    {
        string? printerName = !string.IsNullOrWhiteSpace(request.PrinterName)
            ? request.PrinterName.Trim()
            : _configStore.Get().BarcodePrinterName;

        if (string.IsNullOrWhiteSpace(printerName))
        {
            return new PrintResponseDto(false, "يرجى اختيار طابعة الباركود من الإعدادات وحفظها أولاً.", ErrorCode: "PRINTER_NOT_CONFIGURED");
        }

        int copies = Math.Clamp(request.Copies <= 0 ? _configStore.Get().BarcodeCopies : request.Copies, 1, 100);
        string rollSize = string.IsNullOrWhiteSpace(request.RollSize) ? _configStore.Get().BarcodeRollSize : request.RollSize.Trim();
        bool is50x30 = rollSize.Equals("50x30", StringComparison.OrdinalIgnoreCase);
        bool isSingle = rollSize.Equals("38x25-single", StringComparison.OrdinalIgnoreCase);

        int widthHundredths = is50x30 ? 197 : 150;   // 50mm or 38mm
        int heightHundredths = is50x30 ? 118 : 98;   // 30mm or 25mm
        float widthPt = is50x30 ? 141.7f : 107.7f;
        float heightPt = is50x30 ? 85.0f : 70.8f;

        using var barcodeImage = BinarizeForThermal(DecodeBase64Image(request.BarcodeImageBase64));
        string storeName = string.IsNullOrWhiteSpace(request.StoreName) ? "يونس للعطور ومستحضرات التجميل" : request.StoreName.Trim();
        string productName = string.IsNullOrWhiteSpace(request.ProductName) ? string.Empty : request.ProductName.Trim();

        return await ExecuteWithPrinterLockAsync(printerName, () =>
        {
            int printedPages = 0;
            using var doc = new PrintDocument();
            doc.PrinterSettings.PrinterName = printerName;
            doc.DocumentName = $"Barcode-{request.BarcodeNumber}";
            doc.PrintController = new StandardPrintController();
            doc.OriginAtMargins = false;

            var paperSize = new PaperSize(is50x30 ? "Label50x30" : "Label38x25", widthHundredths, heightHundredths);
            doc.DefaultPageSettings.PaperSize = paperSize;
            doc.DefaultPageSettings.Margins = new Margins(0, 0, 0, 0);
            doc.PrinterSettings.DefaultPageSettings.PaperSize = paperSize;
            doc.PrinterSettings.DefaultPageSettings.Margins = new Margins(0, 0, 0, 0);

            doc.PrintPage += (_, e) =>
            {
                if (e.Graphics is null) return;
                e.Graphics.PageUnit = GraphicsUnit.Point;
                e.Graphics.Clear(Color.White);
                e.Graphics.InterpolationMode = InterpolationMode.NearestNeighbor;
                e.Graphics.PixelOffsetMode = PixelOffsetMode.Half;
                e.Graphics.TextRenderingHint = TextRenderingHint.SingleBitPerPixelGridFit;

                if (is50x30)
                {
                    DrawSingleBarcodeLabel(e.Graphics, widthPt, heightPt, barcodeImage, storeName, request.BarcodeNumber, productName, request.SellingPrice, isWide: true);
                }
                else if (isSingle)
                {
                    DrawSingleBarcodeLabel(e.Graphics, widthPt, heightPt, barcodeImage, storeName, request.BarcodeNumber, productName, request.SellingPrice, isWide: false);
                }
                else
                {
                    DrawDoubleBarcodeLabel(e.Graphics, widthPt, heightPt, barcodeImage, storeName, request.BarcodeNumber, productName, request.SellingPrice);
                }

                printedPages++;
                e.HasMorePages = printedPages < copies;
            };

            doc.Print();
            return new PrintResponseDto(true, $"تمت طباعة {copies} ملصق باركود على طابعة {printerName}.", printerName);
        }, ct);
    }

    private async Task<PrintResponseDto> ExecuteWithPrinterLockAsync(
        string printerName,
        Func<PrintResponseDto> action,
        CancellationToken ct)
    {
        var semaphore = _printerLocks.GetOrAdd(printerName, _ => new SemaphoreSlim(1, 1));
        await semaphore.WaitAsync(ct);

        try
        {
            var settings = new PrinterSettings { PrinterName = printerName };
            if (!settings.IsValid)
            {
                return new PrintResponseDto(
                    false,
                    $"الطابعة '{printerName}' غير معرفة أو غير متوفرة على هذا الجهاز.",
                    printerName,
                    "PRINTER_NOT_FOUND");
            }

            var (isOffline, _, _, statusText) = WinSpoolerProbe.Inspect(printerName);
            if (isOffline)
            {
                return new PrintResponseDto(
                    false,
                    $"الطابعة '{printerName}' غير متصلة حالياً ({statusText}). يرجى التأكد من توصيل الكابل وتشغيل الطابعة.",
                    printerName,
                    "PRINTER_OFFLINE");
            }

            return await Task.Run(action, ct);
        }
        catch (Exception ex)
        {
            return new PrintResponseDto(
                false,
                $"فشلت الطباعة على '{printerName}': {ex.Message}",
                printerName,
                "PRINT_EXECUTION_ERROR");
        }
        finally
        {
            semaphore.Release();
        }
    }

    private static PrintDocument CreateThermalDocument(string printerName, string jobName, int heightHundredths)
    {
        var doc = new PrintDocument();
        doc.PrinterSettings.PrinterName = printerName;
        doc.DocumentName = jobName;
        doc.PrintController = new StandardPrintController();
        doc.OriginAtMargins = false;

        int safeHeight = Math.Max(heightHundredths, 120);
        var paperSize = new PaperSize("Thermal72mm", ThermalWidthHundredths, safeHeight);
        doc.DefaultPageSettings.PaperSize = paperSize;
        doc.DefaultPageSettings.Margins = new Margins(0, 0, 0, 0);
        doc.PrinterSettings.DefaultPageSettings.PaperSize = paperSize;
        doc.PrinterSettings.DefaultPageSettings.Margins = new Margins(0, 0, 0, 0);
        return doc;
    }

    private static Image? DecodeBase64Image(string? raw)
    {
        if (string.IsNullOrWhiteSpace(raw)) return null;
        try
        {
            string base64 = raw.Contains(',') ? raw[(raw.IndexOf(',') + 1)..] : raw;
            byte[] bytes = Convert.FromBase64String(base64);
            using var ms = new MemoryStream(bytes);
            return Image.FromStream(ms);
        }
        catch
        {
            return null;
        }
    }

    /// <summary>
    /// Converts decoded barcode PNG into pure black-and-white pixels so 203 DPI thermal heads render razor-sharp bars.
    /// </summary>
    private static Bitmap? BinarizeForThermal(Image? source)
    {
        if (source is null) return null;
        try
        {
            var bmp = new Bitmap(source.Width, source.Height);
            using (var g = Graphics.FromImage(bmp))
            {
                g.Clear(Color.White);
                g.DrawImage(source, 0, 0, source.Width, source.Height);
            }

            for (int y = 0; y < bmp.Height; y++)
            {
                for (int x = 0; x < bmp.Width; x++)
                {
                    var c = bmp.GetPixel(x, y);
                    int lum = (c.R * 299 + c.G * 587 + c.B * 114) / 1000;
                    bmp.SetPixel(x, y, lum < 160 ? Color.Black : Color.White);
                }
            }

            return bmp;
        }
        finally
        {
            source.Dispose();
        }
    }

    private static void DrawDoubleBarcodeLabel(
        Graphics g,
        float widthPt,
        float heightPt,
        Image? img,
        string storeName,
        string barcodeNumber,
        string productName,
        decimal sellingPrice)
    {
        float halfHeight = (heightPt - 2f) / 2f;
        DrawBarcodeHalf(g, 0f, widthPt, halfHeight, img, storeName, barcodeNumber, productName, sellingPrice);

        using var dashPen = new Pen(Color.Gray, 0.5f) { DashStyle = DashStyle.Dash };
        float midY = halfHeight + 1f;
        g.DrawLine(dashPen, widthPt * 0.05f, midY, widthPt * 0.95f, midY);

        DrawBarcodeHalf(g, halfHeight + 2f, widthPt, halfHeight, img, storeName, barcodeNumber, productName, sellingPrice);
    }

    private static void DrawBarcodeHalf(
        Graphics g,
        float offsetY,
        float widthPt,
        float halfHeight,
        Image? img,
        string storeName,
        string barcodeNumber,
        string productName,
        decimal sellingPrice)
    {
        // Compensate for EML-200L hardware right-offset so label sits dead-center on physical 38mm sticker
        float leftPad = 1.5f;
        float rightPad = 11.5f;
        float contentW = widthPt - leftPad - rightPad;
        float textLeftPad = 3.5f;
        float textRightPad = 13.5f;
        float textW = widthPt - textLeftPad - textRightPad;
        float topY = offsetY + 1f;
        float headerH = 7.5f;
        float footerH = 9f;
        float imgY = topY + headerH + 0.5f;
        float imgHeight = Math.Max(10f, halfHeight - headerH - footerH - 3f);

        using var headerFont = new Font("Tahoma", 3.6f, FontStyle.Bold, GraphicsUnit.Point);
        using var numFont = new Font("Consolas", 4.8f, FontStyle.Bold, GraphicsUnit.Point);
        using var footerFont = new Font("Tahoma", 5.4f, FontStyle.Bold, GraphicsUnit.Point);
        using var rtlRight = new StringFormat(StringFormatFlags.DirectionRightToLeft) { Alignment = StringAlignment.Near, LineAlignment = StringAlignment.Near, Trimming = StringTrimming.EllipsisCharacter, FormatFlags = StringFormatFlags.DirectionRightToLeft | StringFormatFlags.NoWrap };
        using var leftAlign = new StringFormat { Alignment = StringAlignment.Near, LineAlignment = StringAlignment.Near, FormatFlags = StringFormatFlags.NoWrap };
        using var rtlLeft = new StringFormat(StringFormatFlags.DirectionRightToLeft) { Alignment = StringAlignment.Far, LineAlignment = StringAlignment.Near, FormatFlags = StringFormatFlags.DirectionRightToLeft | StringFormatFlags.NoWrap };

        // Top row: Full store name on right, barcode number on left (centered inside physical sticker)
        float numW = 24f;
        g.DrawString(storeName, headerFont, Brushes.Black, new RectangleF(textLeftPad + numW, topY, textW - numW, headerH), rtlRight);
        g.DrawString(barcodeNumber, numFont, Brushes.Black, new RectangleF(textLeftPad, topY, numW, headerH), leftAlign);

        // Center: Sharp barcode bars centered on sticker
        if (img is not null)
        {
            g.DrawImage(img, leftPad, imgY, contentW, imgHeight);
        }

        // Bottom row: Product name on right, Selling price on left (centered inside physical sticker, no trailing .00)
        float bottomY = imgY + imgHeight + 0.5f;
        string priceText = $"{sellingPrice:#,0.##} ج.م";
        float priceW = 32f;
        if (!string.IsNullOrWhiteSpace(productName))
        {
            g.DrawString(productName, footerFont, Brushes.Black, new RectangleF(textLeftPad + priceW, bottomY, textW - priceW, footerH), rtlRight);
        }
        g.DrawString(priceText, footerFont, Brushes.Black, new RectangleF(textLeftPad, bottomY, priceW, footerH), rtlLeft);
    }

    private static void DrawSingleBarcodeLabel(
        Graphics g,
        float widthPt,
        float heightPt,
        Image? img,
        string storeName,
        string barcodeNumber,
        string productName,
        decimal sellingPrice,
        bool isWide)
    {
        float leftPad = isWide ? 4f : 1.5f;
        float rightPad = isWide ? 8f : 11.5f;
        float contentW = widthPt - leftPad - rightPad;
        float textLeftPad = isWide ? 6f : 3.5f;
        float textRightPad = isWide ? 10f : 13.5f;
        float textW = widthPt - textLeftPad - textRightPad;
        float topY = 2.5f;
        float headerH = isWide ? 12f : 10.5f;
        float footerH = isWide ? 13f : 11.5f;
        float imgY = topY + headerH + 1.5f;
        float imgHeight = Math.Max(18f, heightPt - headerH - footerH - 8f);

        using var headerFont = new Font("Tahoma", isWide ? 5.6f : 4.5f, FontStyle.Bold, GraphicsUnit.Point);
        using var numFont = new Font("Consolas", isWide ? 7f : 6f, FontStyle.Bold, GraphicsUnit.Point);
        using var footerFont = new Font("Tahoma", isWide ? 8f : 7.2f, FontStyle.Bold, GraphicsUnit.Point);
        using var rtlRight = new StringFormat(StringFormatFlags.DirectionRightToLeft) { Alignment = StringAlignment.Near, LineAlignment = StringAlignment.Near, Trimming = StringTrimming.EllipsisCharacter, FormatFlags = StringFormatFlags.DirectionRightToLeft | StringFormatFlags.NoWrap };
        using var leftAlign = new StringFormat { Alignment = StringAlignment.Near, LineAlignment = StringAlignment.Near, FormatFlags = StringFormatFlags.NoWrap };
        using var rtlLeft = new StringFormat(StringFormatFlags.DirectionRightToLeft) { Alignment = StringAlignment.Far, LineAlignment = StringAlignment.Near, FormatFlags = StringFormatFlags.DirectionRightToLeft | StringFormatFlags.NoWrap };

        // Top row: Full store name on right, barcode number on left
        float numW = isWide ? 38f : 30f;
        g.DrawString(storeName, headerFont, Brushes.Black, new RectangleF(textLeftPad + numW, topY, textW - numW, headerH), rtlRight);
        g.DrawString(barcodeNumber, numFont, Brushes.Black, new RectangleF(textLeftPad, topY, numW, headerH), leftAlign);

        // Center: Sharp barcode bars centered on sticker
        if (img is not null)
        {
            g.DrawImage(img, leftPad, imgY, contentW, imgHeight);
        }

        // Bottom row: Product name on right, Selling price on left (no trailing .00)
        float bottomY = imgY + imgHeight + 1.5f;
        string priceText = $"{sellingPrice:#,0.##} ج.م";
        float priceW = isWide ? 46f : 38f;
        if (!string.IsNullOrWhiteSpace(productName))
        {
            g.DrawString(productName, footerFont, Brushes.Black, new RectangleF(textLeftPad + priceW, bottomY, textW - priceW, footerH), rtlRight);
        }
        g.DrawString(priceText, footerFont, Brushes.Black, new RectangleF(textLeftPad, bottomY, priceW, footerH), rtlLeft);
    }

    private static int MeasureThermalReceiptHeight(ReceiptDataPayload r)
    {
        float yPt = 10f; // top padding
        yPt += 34f; // store name + subtitle
        yPt += 28f; // invoice number + date
        if (!string.IsNullOrWhiteSpace(r.CustomerName))
        {
            yPt += 13f; // customer name row
        }
        yPt += 18f; // table header
        yPt += Math.Max(1, r.Items.Count) * 16f;
        yPt += 52f; // totals + footer
        yPt += 18f; // bottom breathing room
        return (int)Math.Ceiling(yPt / 72f * 100f);
    }

    private static void DrawThermalReceipt(Graphics g, ReceiptDataPayload r)
    {
        g.PageUnit = GraphicsUnit.Point;
        g.Clear(Color.White);
        g.TextRenderingHint = TextRenderingHint.AntiAliasGridFit;

        float left = 6f;
        float right = ThermalWidthPt - 6f;
        float contentW = right - left;
        float y = 6f;

        using var titleFont = new Font("Tahoma", 11f, FontStyle.Bold, GraphicsUnit.Point);
        using var subFont = new Font("Tahoma", 8f, FontStyle.Bold, GraphicsUnit.Point);
        using var regularFont = new Font("Tahoma", 8f, FontStyle.Regular, GraphicsUnit.Point);
        using var boldFont = new Font("Tahoma", 8f, FontStyle.Bold, GraphicsUnit.Point);
        using var totalFont = new Font("Tahoma", 9.5f, FontStyle.Bold, GraphicsUnit.Point);

        using var rtlCenter = new StringFormat(StringFormatFlags.DirectionRightToLeft) { Alignment = StringAlignment.Center };
        using var rtlRight = new StringFormat(StringFormatFlags.DirectionRightToLeft) { Alignment = StringAlignment.Near };
        using var rtlLeft = new StringFormat(StringFormatFlags.DirectionRightToLeft) { Alignment = StringAlignment.Far };
        using var center = new StringFormat { Alignment = StringAlignment.Center };

        using var dashPen = new Pen(Color.Black, 0.8f) { DashStyle = DashStyle.Dash };
        using var solidPen = new Pen(Color.Black, 1.2f);

        string store = string.IsNullOrWhiteSpace(r.StoreName) ? "يونس للعطور ومستحضرات التجميل" : r.StoreName;
        g.DrawString(store, titleFont, Brushes.Black, new RectangleF(left, y, contentW, 18f), rtlCenter);
        y += 17f;
        g.DrawString("إيصال مبيعات معتمد", subFont, Brushes.Black, new RectangleF(left, y, contentW, 13f), rtlCenter);
        y += 14f;

        g.DrawLine(dashPen, left, y, right, y);
        y += 4f;

        DrawKeyValueRow(g, left, contentW, y, "رقم الفاتورة:", r.InvoiceNumber, boldFont, rtlRight, rtlLeft);
        y += 13f;
        DrawKeyValueRow(g, left, contentW, y, "التاريخ والوقت:", r.DateTimeLocal, regularFont, rtlRight, rtlLeft);
        y += 13f;
        if (!string.IsNullOrWhiteSpace(r.CustomerName))
        {
            const float labelW = 34f;
            using var rtlLeftSingleLine = new StringFormat(StringFormatFlags.DirectionRightToLeft | StringFormatFlags.NoWrap)
            {
                Alignment = StringAlignment.Far,
                Trimming = StringTrimming.EllipsisCharacter
            };
            g.DrawString("العميل:", boldFont, Brushes.Black, new RectangleF(left + (contentW - labelW), y, labelW, 14f), rtlRight);
            g.DrawString(r.CustomerName, boldFont, Brushes.Black, new RectangleF(left, y, contentW - labelW, 14f), rtlLeftSingleLine);
            y += 13f;
        }

        g.DrawLine(dashPen, left, y, right, y);
        y += 4f;

        // Table Header: RTL -> Right: الصنف, Middle: الكمية, Left: السعر
        float priceW = 46f;
        float qtyW = 30f;
        float nameW = contentW - priceW - qtyW;
        g.DrawString("الصنف", boldFont, Brushes.Black, new RectangleF(left + priceW + qtyW, y, nameW, 13f), rtlRight);
        g.DrawString("الكمية", boldFont, Brushes.Black, new RectangleF(left + priceW, y, qtyW, 13f), center);
        g.DrawString("السعر", boldFont, Brushes.Black, new RectangleF(left, y, priceW, 13f), rtlLeft);
        y += 13f;
        g.DrawLine(solidPen, left, y, right, y);
        y += 3f;

        foreach (var item in r.Items)
        {
            g.DrawString(item.ProductName, boldFont, Brushes.Black, new RectangleF(left + priceW + qtyW, y, nameW, 14f), rtlRight);
            g.DrawString(item.Quantity.ToString("0.##"), regularFont, Brushes.Black, new RectangleF(left + priceW, y, qtyW, 14f), center);
            g.DrawString(item.UnitSellingPrice.ToString("0.00"), regularFont, Brushes.Black, new RectangleF(left, y, priceW, 14f), rtlLeft);
            y += 14f;
        }

        y += 2f;
        g.DrawLine(solidPen, left, y, right, y);
        y += 4f;

        DrawKeyValueRow(g, left, contentW, y, "إجمالي الفاتورة:", $"{r.TotalAmount:0.00} ج.م", totalFont, rtlRight, rtlLeft);
        y += 15f;
        DrawKeyValueRow(g, left, contentW, y, "المدفوع:", $"{r.PaidAmount:0.00} ج.م", boldFont, rtlRight, rtlLeft);
        y += 13f;
        DrawKeyValueRow(g, left, contentW, y, "المتبقي:", $"{r.RemainingAmount:0.00} ج.م", boldFont, rtlRight, rtlLeft);
        y += 14f;

        g.DrawLine(dashPen, left, y, right, y);
        y += 5f;
        g.DrawString("شكراً لزيارتكم", subFont, Brushes.Black, new RectangleF(left, y, contentW, 14f), rtlCenter);
    }

    private static int MeasureDailyReportHeight(DailySummaryPayload? summary, IReadOnlyList<DailyInvoicePayload> invoices)
    {
        float yPt = 10f + 42f + 80f + 24f + Math.Max(1, invoices.Count) * 14f + 24f;
        return (int)Math.Ceiling(yPt / 72f * 100f);
    }

    private static void DrawDailyReport(Graphics g, DailySummaryPayload? s, IReadOnlyList<DailyInvoicePayload> invoices)
    {
        g.PageUnit = GraphicsUnit.Point;
        g.Clear(Color.White);
        g.TextRenderingHint = TextRenderingHint.AntiAliasGridFit;

        float left = 6f;
        float right = ThermalWidthPt - 6f;
        float contentW = right - left;
        float y = 6f;

        using var titleFont = new Font("Tahoma", 10.5f, FontStyle.Bold, GraphicsUnit.Point);
        using var subFont = new Font("Tahoma", 8f, FontStyle.Bold, GraphicsUnit.Point);
        using var regularFont = new Font("Tahoma", 7.5f, FontStyle.Regular, GraphicsUnit.Point);
        using var boldFont = new Font("Tahoma", 7.5f, FontStyle.Bold, GraphicsUnit.Point);
        using var rtlCenter = new StringFormat(StringFormatFlags.DirectionRightToLeft) { Alignment = StringAlignment.Center };
        using var rtlRight = new StringFormat(StringFormatFlags.DirectionRightToLeft) { Alignment = StringAlignment.Near };
        using var rtlLeft = new StringFormat(StringFormatFlags.DirectionRightToLeft) { Alignment = StringAlignment.Far };
        using var dashPen = new Pen(Color.Black, 0.8f) { DashStyle = DashStyle.Dash };
        using var solidPen = new Pen(Color.Black, 1.2f);

        g.DrawString("يونس للعطور ومستحضرات التجميل", titleFont, Brushes.Black, new RectangleF(left, y, contentW, 16f), rtlCenter);
        y += 16f;
        g.DrawString("تقرير العمليات والمبيعات اليومية", subFont, Brushes.Black, new RectangleF(left, y, contentW, 13f), rtlCenter);
        y += 13f;
        g.DrawString($"تاريخ التقرير: {s?.DateLocal ?? "اليوم"}", regularFont, Brushes.Black, new RectangleF(left, y, contentW, 12f), rtlCenter);
        y += 13f;

        g.DrawLine(solidPen, left, y, right, y);
        y += 4f;

        DrawKeyValueRow(g, left, contentW, y, "إجمالي المبيعات:", $"{s?.TotalSalesAmount ?? 0:0.00} ج.م", boldFont, rtlRight, rtlLeft);
        y += 12f;
        DrawKeyValueRow(g, left, contentW, y, "عدد الفواتير:", $"{s?.TotalInvoicesCount ?? 0} فاتورة", regularFont, rtlRight, rtlLeft);
        y += 12f;
        DrawKeyValueRow(g, left, contentW, y, "السداد النقدي (كاش):", $"{s?.CashPaymentsTotal ?? 0:0.00} ج.م", regularFont, rtlRight, rtlLeft);
        y += 12f;
        DrawKeyValueRow(g, left, contentW, y, "السداد الإلكتروني:", $"{s?.ElectronicWalletPaymentsTotal ?? 0:0.00} ج.م", regularFont, rtlRight, rtlLeft);
        y += 12f;
        DrawKeyValueRow(g, left, contentW, y, "إجمالي المحصل:", $"{s?.TotalPaidAmount ?? 0:0.00} ج.م", boldFont, rtlRight, rtlLeft);
        y += 12f;
        DrawKeyValueRow(g, left, contentW, y, "المتبقي الآجل:", $"{s?.TotalRemainingAmount ?? 0:0.00} ج.م", boldFont, rtlRight, rtlLeft);
        y += 13f;

        g.DrawLine(dashPen, left, y, right, y);
        y += 4f;
        g.DrawString($"بيان الفواتير المكتملة ({invoices.Count})", boldFont, Brushes.Black, new RectangleF(left, y, contentW, 13f), rtlRight);
        y += 13f;

        foreach (var inv in invoices)
        {
            DrawKeyValueRow(g, left, contentW, y, inv.InvoiceNumber, $"{inv.TotalAmount:0.00} ج.م", regularFont, rtlRight, rtlLeft);
            y += 12f;
        }

        y += 3f;
        g.DrawLine(dashPen, left, y, right, y);
        y += 4f;
        g.DrawString("نظام يونس لإدارة نقاط البيع", regularFont, Brushes.Black, new RectangleF(left, y, contentW, 12f), rtlCenter);
    }

    private static int MeasureReturnsReceiptHeight(ReturnReceiptDataPayload r)
    {
        float yPt = 10f + 34f + 42f + 16f + Math.Max(1, r.Items.Count) * 14f + 54f + 18f;
        return (int)Math.Ceiling(yPt / 72f * 100f);
    }

    private static void DrawReturnsReceipt(Graphics g, ReturnReceiptDataPayload r)
    {
        g.PageUnit = GraphicsUnit.Point;
        g.Clear(Color.White);
        g.TextRenderingHint = TextRenderingHint.AntiAliasGridFit;

        float left = 6f;
        float right = ThermalWidthPt - 6f;
        float contentW = right - left;
        float y = 6f;

        using var titleFont = new Font("Tahoma", 10.5f, FontStyle.Bold, GraphicsUnit.Point);
        using var subFont = new Font("Tahoma", 8f, FontStyle.Bold, GraphicsUnit.Point);
        using var regularFont = new Font("Tahoma", 7.5f, FontStyle.Regular, GraphicsUnit.Point);
        using var boldFont = new Font("Tahoma", 7.5f, FontStyle.Bold, GraphicsUnit.Point);
        using var rtlCenter = new StringFormat(StringFormatFlags.DirectionRightToLeft) { Alignment = StringAlignment.Center };
        using var rtlRight = new StringFormat(StringFormatFlags.DirectionRightToLeft) { Alignment = StringAlignment.Near };
        using var rtlLeft = new StringFormat(StringFormatFlags.DirectionRightToLeft) { Alignment = StringAlignment.Far };
        using var center = new StringFormat { Alignment = StringAlignment.Center };
        using var dashPen = new Pen(Color.Black, 0.8f) { DashStyle = DashStyle.Dash };
        using var solidPen = new Pen(Color.Black, 1.2f);

        g.DrawString(string.IsNullOrWhiteSpace(r.StoreName) ? "يونس للعطور ومستحضرات التجميل" : r.StoreName, titleFont, Brushes.Black, new RectangleF(left, y, contentW, 16f), rtlCenter);
        y += 16f;
        g.DrawString(string.IsNullOrWhiteSpace(r.ReceiptTitle) ? "إيصال مرتجع مبيعات" : r.ReceiptTitle, subFont, Brushes.Black, new RectangleF(left, y, contentW, 13f), rtlCenter);
        y += 13f;

        g.DrawLine(dashPen, left, y, right, y);
        y += 4f;

        DrawKeyValueRow(g, left, contentW, y, "رقم المرتجع:", r.ReturnNumber, boldFont, rtlRight, rtlLeft);
        y += 12f;
        DrawKeyValueRow(g, left, contentW, y, "الفاتورة الأصلية:", r.OriginalInvoiceNumber, regularFont, rtlRight, rtlLeft);
        y += 12f;
        DrawKeyValueRow(g, left, contentW, y, "التاريخ:", r.ReturnDateTimeCairo, regularFont, rtlRight, rtlLeft);
        y += 12f;

        g.DrawLine(dashPen, left, y, right, y);
        y += 4f;

        float totalW = 46f;
        float qtyW = 28f;
        float nameW = contentW - totalW - qtyW;
        g.DrawString("الصنف", boldFont, Brushes.Black, new RectangleF(left + totalW + qtyW, y, nameW, 12f), rtlRight);
        g.DrawString("كمية", boldFont, Brushes.Black, new RectangleF(left + totalW, y, qtyW, 12f), center);
        g.DrawString("المسترد", boldFont, Brushes.Black, new RectangleF(left, y, totalW, 12f), rtlLeft);
        y += 12f;
        g.DrawLine(solidPen, left, y, right, y);
        y += 3f;

        foreach (var item in r.Items)
        {
            g.DrawString(item.ProductName, boldFont, Brushes.Black, new RectangleF(left + totalW + qtyW, y, nameW, 13f), rtlRight);
            g.DrawString(item.QuantityReturned.ToString("0.##"), regularFont, Brushes.Black, new RectangleF(left + totalW, y, qtyW, 13f), center);
            g.DrawString(item.LineTotalRefund.ToString("0.00"), regularFont, Brushes.Black, new RectangleF(left, y, totalW, 13f), rtlLeft);
            y += 13f;
        }

        g.DrawLine(solidPen, left, y, right, y);
        y += 4f;
        DrawKeyValueRow(g, left, contentW, y, "إجمالي المرتجع:", $"{r.TotalRefundAmount:0.00} ج.م", subFont, rtlRight, rtlLeft);
        y += 13f;
        DrawKeyValueRow(g, left, contentW, y, "المسترد نقداً:", $"{r.CashRefundAmount:0.00} ج.م", regularFont, rtlRight, rtlLeft);
        y += 12f;
        DrawKeyValueRow(g, left, contentW, y, "خصم من الآجل:", $"{r.BalanceReductionAmount:0.00} ج.م", regularFont, rtlRight, rtlLeft);
        y += 13f;

        g.DrawLine(dashPen, left, y, right, y);
        y += 4f;
        g.DrawString("شكراً لاختياركم • نسعد بخدمتكم دائماً", regularFont, Brushes.Black, new RectangleF(left, y, contentW, 12f), rtlCenter);
    }

    private static void DrawKeyValueRow(
        Graphics g,
        float left,
        float contentW,
        float y,
        string label,
        string value,
        Font font,
        StringFormat rtlRight,
        StringFormat rtlLeft)
    {
        float half = contentW / 2f;
        g.DrawString(label, font, Brushes.Black, new RectangleF(left + half, y, half, 14f), rtlRight);
        g.DrawString(value, font, Brushes.Black, new RectangleF(left, y, half, 14f), rtlLeft);
    }
}
