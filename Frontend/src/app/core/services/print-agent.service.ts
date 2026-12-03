import { Injectable, signal } from '@angular/core';
import {
  PrintAgentHealthDto,
  PrintAgentPrinterDto,
  PrintAgentResponseDto
} from '../models/printing.models';
import { SimpleSalesReceiptDto } from '../models/pos.models';
import { DailySalesSummaryDto, TodaySalesInvoiceSummaryDto } from '../models/dashboard.models';
import { ReturnReceiptDto } from '../models/returns.models';

/**
 * Local Windows Print Agent Client Service
 * Communicates directly with Younes.PrintAgent (http://127.0.0.1:18500)
 * for silent, zero-dialog, printer-isolated thermal & barcode printing.
 * Uses native fetch() to avoid attaching auth JWTs or triggering global HTTP error interceptors.
 */
export interface AgentPrinterConfigDto {
  receiptPrinterName: string | null;
  barcodePrinterName: string | null;
  receiptCopies: number;
  barcodeRollSize: string;
  barcodeCopies: number;
  updatedAtUtc?: string | null;
}

@Injectable({
  providedIn: 'root'
})
export class PrintAgentService {
  private static readonly BASE_URL = 'http://127.0.0.1:18500';

  readonly isAvailable = signal<boolean>(false);
  readonly isChecking = signal<boolean>(false);
  readonly printers = signal<PrintAgentPrinterDto[]>([]);
  readonly healthInfo = signal<PrintAgentHealthDto | null>(null);

  async checkHealth(timeoutMs = 1500): Promise<boolean> {
    if (typeof fetch === 'undefined') {
      return false;
    }

    this.isChecking.set(true);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const res = await fetch(`${PrintAgentService.BASE_URL}/health`, {
        method: 'GET',
        signal: controller.signal
      });
      if (!res.ok) {
        this.isAvailable.set(false);
        return false;
      }
      const data = (await res.json()) as PrintAgentHealthDto;
      this.healthInfo.set(data);
      this.isAvailable.set(true);
      return true;
    } catch {
      this.isAvailable.set(false);
      this.healthInfo.set(null);
      return false;
    } finally {
      clearTimeout(timer);
      this.isChecking.set(false);
    }
  }

  async loadPrinters(timeoutMs = 2500): Promise<PrintAgentPrinterDto[]> {
    if (typeof fetch === 'undefined') {
      return [];
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const res = await fetch(`${PrintAgentService.BASE_URL}/printers`, {
        method: 'GET',
        signal: controller.signal
      });
      if (!res.ok) {
        return [];
      }
      const list = (await res.json()) as PrintAgentPrinterDto[];
      this.printers.set(list);
      this.isAvailable.set(true);
      return list;
    } catch {
      this.isAvailable.set(false);
      return [];
    } finally {
      clearTimeout(timer);
    }
  }

  async getConfig(timeoutMs = 2000): Promise<AgentPrinterConfigDto | null> {
    if (typeof fetch === 'undefined') {
      return null;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const res = await fetch(`${PrintAgentService.BASE_URL}/config`, {
        method: 'GET',
        signal: controller.signal
      });
      if (!res.ok) {
        return null;
      }
      return (await res.json()) as AgentPrinterConfigDto;
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  async saveConfig(config: AgentPrinterConfigDto, timeoutMs = 3000): Promise<AgentPrinterConfigDto | null> {
    if (typeof fetch === 'undefined') {
      return null;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const res = await fetch(`${PrintAgentService.BASE_URL}/config`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config),
        signal: controller.signal
      });
      if (!res.ok) {
        return null;
      }
      return (await res.json()) as AgentPrinterConfigDto;
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  async printReceipt(
    printerName: string | null | undefined,
    copies: number,
    receipt: SimpleSalesReceiptDto
  ): Promise<PrintAgentResponseDto | null> {
    return this.postJson('/print/receipt', {
      printerName: printerName || '',
      copies,
      receipt
    });
  }

  async printDailyReport(
    printerName: string | null | undefined,
    copies: number,
    summary: DailySalesSummaryDto | null,
    invoices: TodaySalesInvoiceSummaryDto[]
  ): Promise<PrintAgentResponseDto | null> {
    return this.postJson('/print/daily-report', {
      printerName: printerName || '',
      copies,
      summary,
      invoices
    });
  }

  async printReturnsReceipt(
    printerName: string | null | undefined,
    copies: number,
    receipt: ReturnReceiptDto
  ): Promise<PrintAgentResponseDto | null> {
    return this.postJson('/print/returns-receipt', {
      printerName: printerName || '',
      copies,
      receipt
    });
  }

  async printBarcode(
    printerName: string | null | undefined,
    rollSize: string,
    copies: number,
    barcodeNumber: string,
    sellingPrice: number,
    barcodeImageBase64?: string | null,
    productName?: string | null,
    storeName: string = 'يونس للعطور ومستحضرات التجميل'
  ): Promise<PrintAgentResponseDto | null> {
    return this.postJson('/print/barcode', {
      printerName: printerName || '',
      rollSize,
      copies,
      barcodeNumber,
      sellingPrice,
      barcodeImageBase64: barcodeImageBase64 || null,
      productName: productName || null,
      storeName
    });
  }

  private async postJson(path: string, body: unknown, timeoutMs = 10000): Promise<PrintAgentResponseDto | null> {
    if (typeof fetch === 'undefined') {
      return null;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const res = await fetch(`${PrintAgentService.BASE_URL}${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: controller.signal
      });
      const data = (await res.json()) as PrintAgentResponseDto;
      return data;
    } catch {
      // Network/connection error means agent is not reachable on this workstation
      this.isAvailable.set(false);
      return null;
    } finally {
      clearTimeout(timer);
    }
  }
}
