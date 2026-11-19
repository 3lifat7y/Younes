import { Injectable, inject } from '@angular/core';
import * as qz from 'qz-tray';
import html2canvas from 'html2canvas';
import { QzTrayService } from './qz-tray.service';
import { PrinterDiscoveryService } from './printer-discovery.service';
import { PrintingConfigurationService } from './printing-configuration.service';
import { PrintJobResult } from '../models/printing.models';
import { SimpleSalesReceiptDto } from '../models/pos.models';
import { BarcodeLabelDto, formatBarcodeImageSrc } from '../models/product.models';

/**
 * Silent Printing Orchestration Service
 * Younes Perfumes & Cosmetics POS System
 *
 * Responsibilities:
 * - High-resolution browser-side DOM rasterization for 80mm thermal receipts and barcode labels.
 * - Resolves Arabic cursive shaping (connected letters) and RTL bidirectional text layout
 *   by capturing browser-rendered DOM to high-DPI raster PNG images.
 * - Dispatches print jobs directly to QZ Tray as pixel images (type: 'pixel', format: 'image', flavor: 'base64'),
 *   bypassing Java's deficient HTML/text rendering engine and eliminating disconnected Arabic and page-splitting bugs.
 * - Prevents duplicate concurrent print submissions using in-flight job locks.
 * - Strictly preserves DEC-07 (80mm continuous roll, 72mm printable width, 9 approved fields)
 *   and DEC-01 (MZ-Z5808 adhesive rolls: 38x25mm double-stacked / single, 50x30mm).
 */
@Injectable({
  providedIn: 'root'
})
export class SilentPrintingService {
  private readonly qzTrayService = inject(QzTrayService);
  private readonly discoveryService = inject(PrinterDiscoveryService);
  private readonly configService = inject(PrintingConfigurationService, { optional: true });

  /**
   * Concurrency protection: set of in-flight print job keys to prevent duplicate submissions.
   */
  private readonly inFlightJobs = new Set<string>();

  /**
   * Rasterize an HTML string into a high-resolution PNG Base64 data string.
   * Renders the HTML in an offscreen container within the browser document,
   * waits for fonts and images to finish decoding, and captures via html2canvas at high DPI.
   */
  async rasterizeHtmlToImage(
    html: string,
    widthMm: number,
    options?: { scale?: number; fixedHeightMm?: number }
  ): Promise<{ base64Data: string; heightMm: number }> {
    if (typeof document === 'undefined') {
      // Safe fallback for SSR or headless unit tests without full DOM
      return { base64Data: '', heightMm: options?.fixedHeightMm || 100 };
    }

    const container = document.createElement('div');
    container.style.position = 'fixed';
    container.style.left = '-9999px';
    container.style.top = '0';
    container.style.width = `${widthMm}mm`;
    container.style.maxWidth = `${widthMm}mm`;
    container.style.boxSizing = 'border-box';
    container.style.margin = '0';
    container.style.padding = '0';
    container.style.background = '#ffffff';
    container.style.color = '#000000';
    container.style.zIndex = '-9999';
    container.style.visibility = 'visible';
    container.style.overflow = 'hidden';

    if (options?.fixedHeightMm) {
      container.style.height = `${options.fixedHeightMm}mm`;
      container.style.maxHeight = `${options.fixedHeightMm}mm`;
    }

    container.innerHTML = html;
    document.body.appendChild(container);

    try {
      // 1. Wait for document web fonts to complete loading
      if (document.fonts && document.fonts.ready) {
        await document.fonts.ready;
      }

      // 2. Wait for all contained images (e.g. barcode images) to decode
      const imgElements = Array.from(container.querySelectorAll<HTMLImageElement>('img'));
      if (imgElements.length > 0) {
        await Promise.all(
          imgElements.map((img: HTMLImageElement) => {
            if (img.complete && img.naturalWidth > 0) {
              return Promise.resolve();
            }
            if (typeof img.decode === 'function') {
              return img.decode().catch(() => {});
            }
            return new Promise<void>(resolve => {
              img.onload = () => resolve();
              img.onerror = () => resolve();
            });
          })
        );
      }

      // 3. Allow microtask paint / layout settlement
      await new Promise(resolve => setTimeout(resolve, 30));

      const scale = options?.scale || 2; // 2x gives 192 DPI (matches standard 203 DPI thermal printers)
      const canvas = await html2canvas(container, {
        scale,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff'
      });

      // 4. Calculate exact natural millimeter height
      const heightPx = options?.fixedHeightMm
        ? (options.fixedHeightMm * 96) / 25.4
        : (container.offsetHeight || (canvas.height / scale));
      const heightMm = options?.fixedHeightMm || Math.ceil((heightPx * 25.4) / 96);

      const dataUrl = canvas.toDataURL('image/png');
      const base64Data = dataUrl.replace(/^data:image\/png;base64,/, '');

      return {
        base64Data,
        heightMm: Math.max(heightMm, 15)
      };
    } finally {
      if (container.parentElement) {
        container.parentElement.removeChild(container);
      }
    }
  }

  /**
   * Execute silent 80mm thermal receipt printing for an invoice.
   * Strictly outputs the 9 approved fields per DEC-07 without opening browser print preview.
   * Renders Arabic text with connected cursive letters and exact RTL layout via high-DPI rasterization.
   */
  async printThermalReceipt(
    receipt: SimpleSalesReceiptDto,
    options?: { printerName?: string; copies?: number }
  ): Promise<PrintJobResult> {
    const printerName = options?.printerName || this.configService?.receiptPrinterName() || '';
    if (!printerName || printerName.trim().length === 0) {
      return {
        success: false,
        state: 'PRINTER_NOT_FOUND',
        printerName: '',
        messageAr: 'لم يتم تحديد طابعة الفواتير. يرجى تحديد طابعة الفواتير في الإعدادات.'
      };
    }

    const jobKey = `receipt-${receipt.invoiceNumber || 'POS'}`;
    if (this.inFlightJobs.has(jobKey)) {
      return {
        success: false,
        state: 'FAILED',
        printerName,
        messageAr: `جاري إرسال الفاتورة (${receipt.invoiceNumber}) بالفعل إلى الطابعة، يرجى الانتظار...`
      };
    }

    this.inFlightJobs.add(jobKey);

    try {
      const isConnected = await this.qzTrayService.connect();
      if (!isConnected) {
        return {
          success: false,
          state: 'DISCONNECTED',
          printerName,
          messageAr: 'خدمة الطباعة غير متصلة. يرجى التأكد من تشغيل برنامج QZ Tray على هذا الجهاز'
        };
      }

      const copies = Math.max(1, options?.copies || 1);
      const widthMm = this.configService?.receiptPaperWidthMm() || 80;
      const printableWidth = widthMm === 80 ? 72 : widthMm;
      const html = this.buildThermalReceiptHtml(receipt, printableWidth);

      // Rasterize the HTML to a high-DPI PNG image to ensure 100% connected Arabic cursive text
      const { base64Data, heightMm } = await this.rasterizeHtmlToImage(html, printableWidth);

      const qz = this.qzTrayService.getQz();
      const config = qz.configs.create(printerName, {
        copies,
        size: { width: printableWidth, height: heightMm },
        units: 'mm',
        margins: 0,
        scaleContent: false,
        jobName: `Receipt-${receipt.invoiceNumber || 'POS'}`
      });

      const data: qz.PrintData[] = [
        {
          type: 'pixel',
          format: 'image',
          flavor: 'base64',
          data: base64Data
        }
      ];

      await qz.print(config, data);

      const isVirtual = this.discoveryService.isVirtualPrinterName(printerName);
      const messageAr = isVirtual
        ? `تم إرسال الفاتورة (${receipt.invoiceNumber}) إلى الطابعة الافتراضية (${printerName}) بنجاح`
        : `تم إرسال الفاتورة (${receipt.invoiceNumber}) بنجاح إلى طابور الطباعة (${printerName})`;

      return {
        success: true,
        state: 'SUBMITTED',
        printerName,
        messageAr
      };
    } catch (err: any) {
      const errorMsg = err?.message || String(err);
      return {
        success: false,
        state: 'FAILED',
        printerName,
        messageAr: `فشل إرسال الفاتورة إلى (${printerName}): ${errorMsg}`,
        error: errorMsg
      };
    } finally {
      this.inFlightJobs.delete(jobKey);
    }
  }

  /**
   * Execute silent thermal barcode label printing.
   * Dispatches direct print job formatted for adhesive sticker rolls (38x25mm / 50x30mm).
   * Renders exact physical label dimensions as a single image per label to eliminate duplication.
   */
  async printBarcodeLabels(
    labelData: BarcodeLabelDto,
    options?: { rollSize?: string; copies?: number; printerName?: string }
  ): Promise<PrintJobResult> {
    const printerName = options?.printerName || this.configService?.barcodePrinterName() || '';
    if (!printerName || printerName.trim().length === 0) {
      return {
        success: false,
        state: 'PRINTER_NOT_FOUND',
        printerName: '',
        messageAr: 'لم يتم تحديد طابعة الباركود. يرجى تحديد طابعة الباركود في الإعدادات.'
      };
    }

    const jobKey = `barcode-${labelData.barcodeNumber || 'Label'}`;
    if (this.inFlightJobs.has(jobKey)) {
      return {
        success: false,
        state: 'FAILED',
        printerName,
        messageAr: `جاري إرسال ملصقات الباركود (${labelData.barcodeNumber}) بالفعل إلى الطابعة، يرجى الانتظار...`
      };
    }

    this.inFlightJobs.add(jobKey);

    try {
      const isConnected = await this.qzTrayService.connect();
      if (!isConnected) {
        return {
          success: false,
          state: 'DISCONNECTED',
          printerName,
          messageAr: 'خدمة الطباعة غير متصلة. يرجى التأكد من تشغيل برنامج QZ Tray على هذا الجهاز'
        };
      }

      const rollSize = options?.rollSize || this.configService?.barcodeRollSize() || '38x25-double';
      const copies = Math.max(1, options?.copies || 1);
      const is50 = rollSize === '50x30';
      const labelWidthMm = is50 ? 50 : 38;
      const labelHeightMm = is50 ? 30 : 25;
      const html = this.buildBarcodeLabelHtml(labelData, rollSize);

      // Rasterize the label into a single high-resolution image with exact sticker dimensions
      const { base64Data } = await this.rasterizeHtmlToImage(html, labelWidthMm, {
        fixedHeightMm: labelHeightMm
      });

      const qz = this.qzTrayService.getQz();
      const config = qz.configs.create(printerName, {
        copies,
        size: { width: labelWidthMm, height: labelHeightMm },
        units: 'mm',
        margins: 0,
        scaleContent: false,
        jobName: `Barcode-${labelData.barcodeNumber || 'Label'}`
      });

      const data: qz.PrintData[] = [
        {
          type: 'pixel',
          format: 'image',
          flavor: 'base64',
          data: base64Data
        }
      ];

      await qz.print(config, data);

      const isVirtual = this.discoveryService.isVirtualPrinterName(printerName);
      const messageAr = isVirtual
        ? `تم إرسال ${copies} ملصق باركود بنجاح إلى الطابعة الافتراضية (${printerName})`
        : `تم إرسال ${copies} ملصق باركود بنجاح إلى طابور الطباعة (${printerName})`;

      return {
        success: true,
        state: 'SUBMITTED',
        printerName,
        messageAr
      };
    } catch (err: any) {
      const errorMsg = err?.message || String(err);
      return {
        success: false,
        state: 'FAILED',
        printerName,
        messageAr: `فشل إرسال ملصقات الباركود إلى (${printerName}): ${errorMsg}`,
        error: errorMsg
      };
    } finally {
      this.inFlightJobs.delete(jobKey);
    }
  }

  /**
   * Execute a test print job for 80mm thermal receipt printer.
   * Uses an isolated test fixture with zero database or inventory impact.
   */
  async testPrintReceipt(printerName: string, widthMm = 80, copies = 1): Promise<PrintJobResult> {
    if (!printerName || printerName.trim().length === 0) {
      return {
        success: false,
        state: 'PRINTER_NOT_FOUND',
        printerName: '',
        messageAr: 'لم يتم تحديد طابعة الفواتير لإجراء الاختبار'
      };
    }

    const isConnected = await this.qzTrayService.connect();
    if (!isConnected) {
      return {
        success: false,
        state: 'DISCONNECTED',
        printerName,
        messageAr: 'خدمة الطباعة غير متصلة. يرجى التأكد من تشغيل برنامج QZ Tray'
      };
    }

    const printableWidth = widthMm === 80 ? 72 : widthMm;
    const testHtml = this.generateTestReceiptHtml();
    const { base64Data, heightMm } = await this.rasterizeHtmlToImage(testHtml, printableWidth);

    try {
      const qz = this.qzTrayService.getQz();
      const config = qz.configs.create(printerName, {
        copies,
        size: { width: printableWidth, height: heightMm },
        units: 'mm',
        margins: 0,
        scaleContent: false,
        jobName: 'Younes-POS-Test-Receipt'
      });

      const data: qz.PrintData[] = [
        {
          type: 'pixel',
          format: 'image',
          flavor: 'base64',
          data: base64Data
        }
      ];

      await qz.print(config, data);

      const isVirtual = this.discoveryService.isVirtualPrinterName(printerName);
      const messageAr = isVirtual
        ? `تم إرسال مهمة الاختبار بنجاح إلى الطابعة الافتراضية (${printerName})`
        : `تم إرسال مهمة الاختبار بنجاح إلى طابور الطباعة (${printerName})`;

      return {
        success: true,
        state: 'SUBMITTED',
        printerName,
        messageAr
      };
    } catch (err: any) {
      const errorMsg = err?.message || String(err);
      return {
        success: false,
        state: 'FAILED',
        printerName,
        messageAr: `فشل إرسال مهمة اختبار الفاتورة إلى (${printerName}): ${errorMsg}`,
        error: errorMsg
      };
    }
  }

  /**
   * Execute a test print job for thermal barcode label printer.
   * Uses an isolated test sticker with zero database or inventory impact.
   */
  async testPrintBarcode(printerName: string, rollSize = '38x25-double', copies = 1): Promise<PrintJobResult> {
    if (!printerName || printerName.trim().length === 0) {
      return {
        success: false,
        state: 'PRINTER_NOT_FOUND',
        printerName: '',
        messageAr: 'لم يتم تحديد طابعة الباركود لإجراء الاختبار'
      };
    }

    const isConnected = await this.qzTrayService.connect();
    if (!isConnected) {
      return {
        success: false,
        state: 'DISCONNECTED',
        printerName,
        messageAr: 'خدمة الطباعة غير متصلة. يرجى التأكد من تشغيل برنامج QZ Tray'
      };
    }

    const is50 = rollSize === '50x30';
    const labelWidthMm = is50 ? 50 : 38;
    const labelHeightMm = is50 ? 30 : 25;
    const testHtml = this.generateTestBarcodeHtml(rollSize);
    const { base64Data } = await this.rasterizeHtmlToImage(testHtml, labelWidthMm, {
      fixedHeightMm: labelHeightMm
    });

    try {
      const qz = this.qzTrayService.getQz();
      const config = qz.configs.create(printerName, {
        copies,
        size: { width: labelWidthMm, height: labelHeightMm },
        units: 'mm',
        margins: 0,
        scaleContent: false,
        jobName: 'Younes-POS-Test-Barcode'
      });

      const data: qz.PrintData[] = [
        {
          type: 'pixel',
          format: 'image',
          flavor: 'base64',
          data: base64Data
        }
      ];

      await qz.print(config, data);

      const isVirtual = this.discoveryService.isVirtualPrinterName(printerName);
      const messageAr = isVirtual
        ? `تم إرسال ملصق الاختبار بنجاح إلى الطابعة الافتراضية (${printerName})`
        : `تم إرسال ملصق الاختبار بنجاح إلى طابور الطباعة (${printerName})`;

      return {
        success: true,
        state: 'SUBMITTED',
        printerName,
        messageAr
      };
    } catch (err: any) {
      const errorMsg = err?.message || String(err);
      return {
        success: false,
        state: 'FAILED',
        printerName,
        messageAr: `فشل إرسال مهمة اختبار الباركود إلى (${printerName}): ${errorMsg}`,
        error: errorMsg
      };
    }
  }

  /**
   * Build HTML for an authentic 80mm thermal receipt per DEC-07 (9 approved fields).
   * Exact layout matching manual print preview with IBM Plex Sans Arabic font and RTL shaping.
   */
  buildThermalReceiptHtml(receipt: SimpleSalesReceiptDto, printableWidthMm: number): string {
    const itemsRows = (receipt.items || []).map(item => `
      <tr style="border-bottom: 1px dotted #ccc;">
        <td style="padding: 3px 0; font-weight: 700; text-align: right; line-height: 1.25;">${item.productName}</td>
        <td style="padding: 3px 0; font-family: monospace, 'Courier New', Courier; font-weight: bold; text-align: center;">${item.quantity}</td>
        <td style="padding: 3px 0; font-family: monospace, 'Courier New', Courier; font-weight: bold; text-align: left;">${Number(item.unitSellingPrice).toFixed(2)}</td>
      </tr>
    `).join('');

    return `
      <div style="width: ${printableWidthMm}mm; max-width: ${printableWidthMm}mm; box-sizing: border-box; padding: 2mm 2.5mm 3mm 2.5mm; font-family: 'IBM Plex Sans Arabic', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Tahoma, Arial, sans-serif; font-size: 11.5px; line-height: 1.35; color: #000000; background: #ffffff; direction: rtl; text-align: right;">
        <!-- 1. Store Name -->
        <div style="text-align: center; padding-bottom: 3px;">
          <div style="font-size: 16px; font-weight: 900; letter-spacing: -0.02em; line-height: 1.25; margin-bottom: 2px;">
            ${receipt.storeName || 'يونس للعطور ومستحضرات التجميل'}
          </div>
          <div style="font-size: 11px; font-weight: 700; background: #eee; display: inline-block; padding: 1px 6px; border-radius: 4px;">
            إيصال مبيعات معتمد
          </div>
        </div>

        <div style="border-top: 1.5px dashed #000000; margin: 5px 0; height: 0;"></div>

        <!-- 2. Invoice Number & 3. Cairo Date/Time -->
        <div style="font-size: 11.5px; line-height: 1.45;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 2px;">
            <span style="font-weight: 600;">رقم الفاتورة:</span>
            <strong style="font-family: monospace, 'Courier New', Courier; font-weight: 700;">${receipt.invoiceNumber}</strong>
          </div>
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <span style="font-weight: 600;">التاريخ والوقت:</span>
            <span style="font-family: monospace, 'Courier New', Courier; font-weight: 700;">${receipt.dateTimeLocal}</span>
          </div>
        </div>

        <div style="border-top: 1.5px dashed #000000; margin: 5px 0; height: 0;"></div>

        <!-- 4. Products, 5. Quantities, 6. Unit Selling Prices -->
        <table style="width: 100%; border-collapse: collapse; font-size: 11.5px; margin: 3px 0;">
          <thead>
            <tr style="border-bottom: 1.5px solid #000000;">
              <th style="text-align: right; padding: 3px 0; font-weight: 800;">الصنف</th>
              <th style="text-align: center; padding: 3px 0; font-weight: 800; width: 42px;">الكمية</th>
              <th style="text-align: left; padding: 3px 0; font-weight: 800; width: 65px;">السعر</th>
            </tr>
          </thead>
          <tbody>
            ${itemsRows}
          </tbody>
        </table>

        <div style="border-top: 2px solid #000000; margin: 5px 0; height: 0;"></div>

        <!-- 7. Total Amount, 8. Paid Amount, 9. Remaining Amount -->
        <div style="font-size: 12px; line-height: 1.55; padding-top: 2px;">
          <div style="display: flex; justify-content: space-between; align-items: center; font-weight: 900; font-size: 14px; margin-bottom: 2px;">
            <span>إجمالي الفاتورة:</span>
            <span style="font-family: monospace, 'Courier New', Courier;">${Number(receipt.totalAmount).toFixed(2)} ج.م</span>
          </div>
          <div style="display: flex; justify-content: space-between; align-items: center; font-weight: 700; margin-bottom: 2px;">
            <span>المدفوع:</span>
            <span style="font-family: monospace, 'Courier New', Courier;">${Number(receipt.paidAmount).toFixed(2)} ج.م</span>
          </div>
          <div style="display: flex; justify-content: space-between; align-items: center; font-weight: 800; ${Number(receipt.remainingAmount) > 0 ? 'color: #DC2626;' : ''}">
            <span>المتبقي:</span>
            <span style="font-family: monospace, 'Courier New', Courier;">${Number(receipt.remainingAmount).toFixed(2)} ج.م</span>
          </div>
        </div>

        <div style="border-top: 1.5px dashed #000000; margin: 5px 0; height: 0;"></div>

        <!-- Approved Arabic Footer Note -->
        <div style="text-align: center; font-size: 10.5px; font-weight: 700; padding-top: 4px; margin-top: 5px;">
          شكراً لزيارتكم • نسعد بخدمتكم دائماً
        </div>
      </div>
    `;
  }

  /**
   * Build HTML for an authentic barcode adhesive label sticker per DEC-01.
   * Exact layout matching manual print preview with precise MZ-Z5808 roll constraints.
   */
  buildBarcodeLabelHtml(label: BarcodeLabelDto, rollSize: string): string {
    const barcodeSrc = formatBarcodeImageSrc(label.barcodeImageBase64);
    const priceFormatted = Number(label.sellingPrice).toFixed(2);

    if (rollSize === '38x25-single') {
      return `
        <div style="width: 38mm; height: 25mm; max-height: 25mm; box-sizing: border-box; padding: 0.8mm 1.5mm; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; text-align: center; direction: rtl; display: flex; flex-direction: column; justify-content: center; align-items: center; color: #000000; background: #ffffff; overflow: hidden;">
          <div style="width: 100%; height: 16.5mm; display: flex; align-items: center; justify-content: center; margin: 0; overflow: hidden;">
            <img src="${barcodeSrc}" alt="Barcode" style="max-width: 34mm; max-height: 16.5mm; height: 16.5mm; width: auto; object-fit: contain; image-rendering: pixelated; filter: contrast(160%);" />
          </div>
          <div style="font-family: monospace, 'Courier New', Courier; font-size: 8.5pt; font-weight: 800; letter-spacing: 1.2px; margin: 0.8mm 0 0 0; color: #000000; line-height: 1;">
            ${label.barcodeNumber}
          </div>
          <div style="width: 100%; display: flex; align-items: center; justify-content: center; gap: 3px; font-family: 'IBM Plex Sans Arabic', -apple-system, sans-serif; font-size: 7.5pt; font-weight: 700; color: #000000; line-height: 1; margin: 0.6mm 0 0 0;">
            <span>السعر:</span>
            <span style="font-size: 8.5pt; font-weight: 900;">${priceFormatted}</span>
            <span>ج.م</span>
          </div>
        </div>
      `;
    }

    if (rollSize === '50x30') {
      return `
        <div style="width: 50mm; height: 29.5mm; max-height: 29.5mm; box-sizing: border-box; padding: 1.5mm 2mm; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; text-align: center; direction: rtl; display: flex; flex-direction: column; justify-content: center; align-items: center; color: #000000; background: #ffffff; overflow: hidden;">
          <div style="width: 100%; height: 18mm; display: flex; align-items: center; justify-content: center; margin: 0; overflow: hidden;">
            <img src="${barcodeSrc}" alt="Barcode" style="max-width: 46mm; max-height: 18mm; height: 18mm; width: auto; object-fit: contain; image-rendering: pixelated; filter: contrast(150%);" />
          </div>
          <div style="font-family: monospace, 'Courier New', Courier; font-size: 8.5pt; font-weight: 800; letter-spacing: 1.5px; margin: 1mm 0 0 0; color: #000000; line-height: 1;">
            ${label.barcodeNumber}
          </div>
          <div style="width: 100%; display: flex; align-items: center; justify-content: center; gap: 3px; font-family: 'IBM Plex Sans Arabic', -apple-system, sans-serif; font-size: 8pt; font-weight: 700; color: #000000; line-height: 1; margin: 0.8mm 0 0 0;">
            <span>السعر:</span>
            <span style="font-size: 10pt; font-weight: 900;">${priceFormatted}</span>
            <span>ج.م</span>
          </div>
        </div>
      `;
    }

    // Default: 38x25-double (two stacked 38x12.2mm sections per MZ-Z5808 standard)
    const renderHalf = () => `
      <div style="width: 38mm; height: 12.2mm; max-height: 12.2mm; box-sizing: border-box; padding: 0.4mm 1.5mm; display: flex; flex-direction: column; justify-content: center; align-items: center; text-align: center; overflow: hidden;">
        <div style="width: 100%; height: 7.5mm; display: flex; align-items: center; justify-content: center; margin: 0; overflow: hidden;">
          <img src="${barcodeSrc}" alt="Barcode" style="max-width: 34mm; max-height: 7.5mm; height: 7.5mm; width: auto; object-fit: contain; image-rendering: pixelated; filter: contrast(160%);" />
        </div>
        <div style="font-family: monospace, 'Courier New', Courier; font-size: 6pt; font-weight: 800; letter-spacing: 0.8px; margin: 0.2mm 0 0 0; color: #000000; line-height: 1;">
          ${label.barcodeNumber}
        </div>
        <div style="width: 100%; display: flex; align-items: center; justify-content: center; gap: 2px; font-family: 'IBM Plex Sans Arabic', -apple-system, sans-serif; font-size: 5.2pt; font-weight: 700; color: #000000; line-height: 1; margin: 0.2mm 0 0 0;">
          <span>السعر:</span>
          <span style="font-size: 6pt; font-weight: 900;">${priceFormatted}</span>
          <span>ج.م</span>
        </div>
      </div>
    `;

    return `
      <div style="width: 38mm; height: 25mm; max-height: 25mm; box-sizing: border-box; padding: 0; margin: 0 auto; display: flex; flex-direction: column; justify-content: space-between; align-items: center; text-align: center; background: #ffffff; color: #000000; overflow: hidden;">
        ${renderHalf()}
        <div style="width: 90%; height: 0; border-bottom: 0.3pt dashed #777777; margin: 0 auto; box-sizing: border-box;"></div>
        ${renderHalf()}
      </div>
    `;
  }

  private generateTestReceiptHtml(): string {
    return `
      <div style="width: 72mm; margin: 0 auto; padding: 2mm 2.5mm; font-family: 'IBM Plex Sans Arabic', -apple-system, sans-serif; font-size: 11px; line-height: 1.35; color: #000000; background: #ffffff; direction: rtl; text-align: right;">
        <div style="text-align: center; font-weight: bold; font-size: 14px; border-bottom: 1.5px dashed #000000; padding-bottom: 4px; margin-bottom: 6px;">
          يونس للعطور ومستحضرات التجميل
          <div style="font-size: 11px; margin-top: 2px; font-weight: normal;">إيصال اختبار الطباعة الصامتة (80مم)</div>
        </div>
        <div style="display: flex; justify-content: space-between; font-size: 10px; margin-bottom: 2px;">
          <span>رقم الفاتورة:</span>
          <strong>TEST-0001</strong>
        </div>
        <div style="display: flex; justify-content: space-between; font-size: 10px; margin-bottom: 4px; border-bottom: 1px dashed #000000; padding-bottom: 4px;">
          <span>التاريخ:</span>
          <span>${new Date().toLocaleDateString('ar-EG')}</span>
        </div>
        <table style="width: 100%; border-collapse: collapse; font-size: 10px; margin-bottom: 6px;">
          <thead>
            <tr style="border-bottom: 1px solid #000000;">
              <th style="text-align: right; padding-bottom: 2px;">الصنف</th>
              <th style="text-align: center; padding-bottom: 2px; width: 45px;">الكمية</th>
              <th style="text-align: left; padding-bottom: 2px; width: 55px;">السعر</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style="padding: 2.5px 0;">عطر يونس الملكي الفاخر</td>
              <td style="text-align: center; font-family: monospace;">1</td>
              <td style="text-align: left; font-family: monospace;">150.00</td>
            </tr>
          </tbody>
        </table>
        <div style="border-top: 1.5px solid #000000; padding-top: 4px; font-weight: bold; font-size: 12px; display: flex; justify-content: space-between;">
          <span>الإجمالي:</span>
          <span style="font-family: monospace;">150.00 ج.م</span>
        </div>
        <div style="text-align: center; font-size: 10px; font-weight: bold; margin-top: 8px; padding-top: 4px; border-top: 1px dashed #000000;">
          اختبار الطباعة الصامتة بنجاح
        </div>
      </div>
    `;
  }

  private generateTestBarcodeHtml(rollSize: string): string {
    const is50 = rollSize === '50x30';
    const isSingle = rollSize === '38x25-single';
    const sampleBarcodeBase64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

    const testLabel: BarcodeLabelDto = {
      productName: 'صنف اختبار تجريبي',
      sellingPrice: 150.00,
      barcodeNumber: 'TEST123456',
      barcodeImageBase64: sampleBarcodeBase64
    };

    return this.buildBarcodeLabelHtml(testLabel, is50 ? '50x30' : (isSingle ? '38x25-single' : '38x25-double'));
  }
}
