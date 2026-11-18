import { Injectable, inject } from '@angular/core';
import * as qz from 'qz-tray';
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
 * - Formats 80mm thermal receipts and thermal barcode label payloads.
 * - Dispatches print jobs directly to QZ Tray without triggering browser print preview.
 * - Supports production printing, isolated test fixtures, and virtual/mock devices.
 * - Strictly preserves DEC-07 (80mm / 72mm printable width, 9 approved receipt fields)
 *   and DEC-01 (MZ-Z5808 38x25mm and 50x30mm thermal adhesive barcode rolls).
 */
@Injectable({
  providedIn: 'root'
})
export class SilentPrintingService {
  private readonly qzTrayService = inject(QzTrayService);
  private readonly discoveryService = inject(PrinterDiscoveryService);
  private readonly configService = inject(PrintingConfigurationService, { optional: true });

  /**
   * Execute silent 80mm thermal receipt printing for an invoice.
   * Strictly outputs the 9 approved fields per DEC-07 without opening browser print preview.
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

    const isConnected = await this.qzTrayService.connect();
    if (!isConnected) {
      return {
        success: false,
        state: 'DISCONNECTED',
        printerName,
        messageAr: 'خدمة الطباعة غير متصلة. يرجى التأكد من تشغيل برنامج QZ Tray على هذا الجهاز'
      };
    }

    const copies = options?.copies || 1;
    const widthMm = this.configService?.receiptPaperWidthMm() || 80;
    const printableWidth = widthMm === 80 ? 72 : widthMm;
    const html = this.buildThermalReceiptHtml(receipt, printableWidth);

    try {
      const qz = this.qzTrayService.getQz();
      const config = qz.configs.create(printerName, {
        copies,
        size: { width: printableWidth },
        units: 'mm',
        margins: 0,
        scaleContent: false,
        jobName: `Receipt-${receipt.invoiceNumber || 'POS'}`
      });

      const data: qz.PrintData[] = [
        {
          type: 'pixel',
          format: 'html',
          flavor: 'plain',
          data: html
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
    }
  }

  /**
   * Execute silent thermal barcode label printing.
   * Dispatches direct print job formatted for adhesive sticker rolls (38x25mm / 50x30mm).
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

    try {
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
          format: 'html',
          flavor: 'plain',
          data: html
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

    const testHtml = this.generateTestReceiptHtml();
    const printableWidth = widthMm === 80 ? 72 : widthMm;

    try {
      const qz = this.qzTrayService.getQz();
      const config = qz.configs.create(printerName, {
        copies,
        size: { width: printableWidth },
        units: 'mm',
        margins: 0,
        scaleContent: false,
        jobName: 'Younes-POS-Test-Receipt'
      });

      const data: qz.PrintData[] = [
        {
          type: 'pixel',
          format: 'html',
          flavor: 'plain',
          data: testHtml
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
          format: 'html',
          flavor: 'plain',
          data: testHtml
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
   */
  buildThermalReceiptHtml(receipt: SimpleSalesReceiptDto, printableWidthMm: number): string {
    const itemsRows = (receipt.items || []).map(item => `
      <tr style="border-bottom: 1px dotted #ccc;">
        <td style="padding: 2.5px 0; font-weight: 600; text-align: right;">${item.productName}</td>
        <td style="padding: 2.5px 0; font-family: monospace; font-weight: bold; text-align: center;">${item.quantity}</td>
        <td style="padding: 2.5px 0; font-family: monospace; font-weight: bold; text-align: left;">${Number(item.unitSellingPrice).toFixed(2)}</td>
      </tr>
    `).join('');

    return `
      <div style="width: ${printableWidthMm}mm; max-width: ${printableWidthMm}mm; margin: 0 auto; padding: 2mm 2.5mm; font-family: 'IBM Plex Sans Arabic', 'Segoe UI', Tahoma, Arial, sans-serif; font-size: 11px; line-height: 1.3; color: #000; direction: rtl; text-align: right; box-sizing: border-box;">
        <div style="text-align: center; border-bottom: 2px solid #000; padding-bottom: 4px; margin-bottom: 6px;">
          <div style="font-size: 14px; font-weight: 900; margin-bottom: 2px;">${receipt.storeName || 'يونس للعطور ومستحضرات التجميل'}</div>
          <div style="font-size: 10px; font-weight: bold; background: #eee; display: inline-block; padding: 1px 6px; border-radius: 4px;">إيصال مبيعات معتمد</div>
        </div>

        <div style="border-bottom: 1px dashed #000; padding-bottom: 4px; margin-bottom: 6px; font-size: 10px;">
          <div style="display: flex; justify-content: space-between; margin-bottom: 2px;">
            <span style="color: #444;">رقم الفاتورة:</span>
            <strong style="font-family: monospace; font-size: 11px;">${receipt.invoiceNumber}</strong>
          </div>
          <div style="display: flex; justify-content: space-between;">
            <span style="color: #444;">التاريخ والوقت:</span>
            <span style="font-family: monospace;">${receipt.dateTimeLocal}</span>
          </div>
        </div>

        <table style="width: 100%; border-collapse: collapse; font-size: 10px; margin-bottom: 6px;">
          <thead>
            <tr style="border-bottom: 1.5px solid #000;">
              <th style="text-align: right; padding: 3px 0; font-weight: bold;">الصنف</th>
              <th style="text-align: center; padding: 3px 0; font-weight: bold; width: 45px;">الكمية</th>
              <th style="text-align: left; padding: 3px 0; font-weight: bold; width: 55px;">السعر</th>
            </tr>
          </thead>
          <tbody>
            ${itemsRows}
          </tbody>
        </table>

        <div style="border-top: 1.5px solid #000; padding-top: 4px; margin-top: 4px; font-size: 11px;">
          <div style="display: flex; justify-content: space-between; font-weight: 900; font-size: 13px; margin-bottom: 2px;">
            <span>إجمالي الفاتورة:</span>
            <span style="font-family: monospace;">${Number(receipt.totalAmount).toFixed(2)} ج.م</span>
          </div>
          <div style="display: flex; justify-content: space-between; font-weight: 600; margin-bottom: 2px;">
            <span>المدفوع:</span>
            <span style="font-family: monospace;">${Number(receipt.paidAmount).toFixed(2)} ج.م</span>
          </div>
          <div style="display: flex; justify-content: space-between; font-weight: 700; border-top: 1px dashed #888; padding-top: 2px; ${Number(receipt.remainingAmount) > 0 ? 'color: #DC2626;' : ''}">
            <span>المتبقي:</span>
            <span style="font-family: monospace;">${Number(receipt.remainingAmount).toFixed(2)} ج.م</span>
          </div>
        </div>

        <div style="text-align: center; font-size: 10px; font-weight: bold; margin-top: 8px; padding-top: 4px; border-top: 1px dashed #000;">
          شكراً لزيارتكم • نسعد بخدمتكم دائماً
        </div>
      </div>
    `;
  }

  /**
   * Build HTML for an authentic barcode adhesive label sticker per DEC-01.
   */
  buildBarcodeLabelHtml(label: BarcodeLabelDto, rollSize: string): string {
    const barcodeSrc = formatBarcodeImageSrc(label.barcodeImageBase64);
    const priceFormatted = Number(label.sellingPrice).toFixed(2);

    if (rollSize === '38x25-single') {
      return `
        <div style="width: 38mm; height: 25mm; box-sizing: border-box; padding: 1mm; font-family: monospace, sans-serif; text-align: center; direction: rtl; display: flex; flex-direction: column; justify-content: center; align-items: center; color: black; background: white;">
          <img src="${barcodeSrc}" alt="Barcode" style="height: 12mm; max-width: 95%; object-fit: contain; image-rendering: pixelated; margin-bottom: 1mm;" />
          <div style="font-size: 9pt; font-weight: bold; margin-bottom: 1mm;">${label.barcodeNumber}</div>
          <div style="font-size: 8pt; font-weight: bold;">السعر: ${priceFormatted} ج.م</div>
        </div>
      `;
    }

    if (rollSize === '50x30') {
      return `
        <div style="width: 50mm; height: 30mm; box-sizing: border-box; padding: 1.5mm; font-family: monospace, sans-serif; text-align: center; direction: rtl; display: flex; flex-direction: column; justify-content: center; align-items: center; color: black; background: white;">
          <img src="${barcodeSrc}" alt="Barcode" style="height: 15mm; max-width: 95%; object-fit: contain; image-rendering: pixelated; margin-bottom: 1mm;" />
          <div style="font-size: 10pt; font-weight: bold; margin-bottom: 1mm;">${label.barcodeNumber}</div>
          <div style="font-size: 9pt; font-weight: bold;">السعر: ${priceFormatted} ج.م</div>
        </div>
      `;
    }

    // Default: 38x25-double (two stacked 38x12.5mm sections per MZ-Z5808 standard)
    const renderHalf = () => `
      <div style="width: 38mm; height: 12mm; box-sizing: border-box; padding: 0.5mm; display: flex; flex-direction: column; justify-content: center; align-items: center; text-align: center;">
        <img src="${barcodeSrc}" alt="Barcode" style="height: 6mm; max-width: 95%; object-fit: contain; image-rendering: pixelated;" />
        <div style="font-size: 7pt; font-weight: bold; margin-top: 0.5mm;">${label.barcodeNumber}</div>
        <div style="font-size: 6.5pt; font-weight: bold;">السعر: ${priceFormatted} ج.م</div>
      </div>
    `;

    return `
      <div style="width: 38mm; height: 25mm; box-sizing: border-box; font-family: monospace, sans-serif; text-align: center; direction: rtl; display: flex; flex-direction: column; justify-content: space-between; align-items: center; color: black; background: white;">
        ${renderHalf()}
        <div style="width: 90%; height: 0; border-bottom: 0.5px dashed #aaa; margin: 0 auto;"></div>
        ${renderHalf()}
      </div>
    `;
  }

  private generateTestReceiptHtml(): string {
    return `
      <div style="width: 72mm; margin: 0 auto; padding: 2mm; font-family: monospace, sans-serif; font-size: 11px; line-height: 1.3; color: black; direction: rtl; text-align: right;">
        <div style="text-align: center; font-weight: bold; font-size: 13px; border-bottom: 1.5px dashed black; padding-bottom: 4px; margin-bottom: 6px;">
          يونس للعطور ومستحضرات التجميل
          <div style="font-size: 11px; margin-top: 2px;">إيصال اختبار الطباعة الصامتة (80مم)</div>
        </div>
        <div style="display: flex; justify-content: space-between; font-size: 10px; margin-bottom: 2px;">
          <span>رقم الفاتورة:</span>
          <strong>TEST-0001</strong>
        </div>
        <div style="display: flex; justify-content: space-between; font-size: 10px; margin-bottom: 4px; border-bottom: 1px dashed black; padding-bottom: 4px;">
          <span>التاريخ:</span>
          <span>${new Date().toLocaleDateString('ar-EG')}</span>
        </div>
        <table style="width: 100%; border-collapse: collapse; font-size: 10px; margin-bottom: 6px;">
          <thead>
            <tr style="border-bottom: 1px solid black;">
              <th style="text-align: right; padding-bottom: 2px;">الصنف</th>
              <th style="text-align: center; padding-bottom: 2px;">الكمية</th>
              <th style="text-align: left; padding-bottom: 2px;">السعر</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style="padding: 2px 0;">عطر يونس مسك الختام 100 مل</td>
              <td style="text-align: center;">1</td>
              <td style="text-align: left;">450.00</td>
            </tr>
            <tr>
              <td style="padding: 2px 0;">سيروم نضارة الوجه 30 مل</td>
              <td style="text-align: center;">2</td>
              <td style="text-align: left;">175.00</td>
            </tr>
          </tbody>
        </table>
        <div style="border-top: 1px dashed black; padding-top: 4px;">
          <div style="display: flex; justify-content: space-between; font-weight: bold; font-size: 11px;">
            <span>الإجمالي:</span>
            <span>800.00 ج.م</span>
          </div>
          <div style="display: flex; justify-content: space-between; font-size: 10px;">
            <span>المدفوع:</span>
            <span>800.00 ج.م</span>
          </div>
        </div>
        <div style="text-align: center; font-size: 9px; font-weight: bold; margin-top: 8px; padding-top: 4px; border-top: 1px dashed black;">
          اختبار برمجي ناجح • شكراً لزيارتكم
        </div>
      </div>
    `;
  }

  private generateTestBarcodeHtml(rollSize: string): string {
    const isSingle = rollSize === '38x25-single';
    if (isSingle) {
      return `
        <div style="width: 38mm; height: 25mm; box-sizing: border-box; padding: 1mm; font-family: monospace, sans-serif; text-align: center; direction: rtl; display: flex; flex-direction: column; justify-content: center; align-items: center; color: black; background: white;">
          <div style="font-size: 12pt; font-weight: bold; letter-spacing: 2px; margin-bottom: 1mm;">*TEST-123456*</div>
          <div style="font-size: 8pt; font-weight: bold; margin-bottom: 1mm;">TEST-123456</div>
          <div style="font-size: 7.5pt; font-weight: bold;">السعر: 450.00 ج.م</div>
        </div>
      `;
    }

    const renderHalf = () => `
      <div style="width: 38mm; height: 12mm; box-sizing: border-box; padding: 0.5mm; display: flex; flex-direction: column; justify-content: center; align-items: center; text-align: center;">
        <div style="font-size: 8.5pt; font-weight: bold; letter-spacing: 1px;">*TEST-123456*</div>
        <div style="font-size: 6pt; font-weight: bold;">TEST-123456</div>
        <div style="font-size: 5.5pt; font-weight: bold;">السعر: 450.00 ج.م</div>
      </div>
    `;

    return `
      <div style="width: 38mm; height: 25mm; box-sizing: border-box; font-family: monospace, sans-serif; text-align: center; direction: rtl; display: flex; flex-direction: column; justify-content: space-between; align-items: center; color: black; background: white;">
        ${renderHalf()}
        <div style="width: 90%; height: 0; border-bottom: 0.5px dashed #999; margin: 0 auto;"></div>
        ${renderHalf()}
      </div>
    `;
  }
}
