/**
 * Printing and Hardware Peripherals Data Transfer Models
 * Younes Perfumes & Cosmetics POS System
 */

export type QzConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'error';

export interface QzConnectionState {
  status: QzConnectionStatus;
  messageAr: string;
  errorMessage?: string;
  version?: string;
  connectedAt?: Date;
}

export type PrinterRole = 'receipt' | 'barcode';

export interface DiscoveredPrinter {
  name: string;
  isDefault?: boolean;
  isVirtual?: boolean;
  suggestedRole?: 'receipt' | 'barcode' | 'virtual' | 'other';
  driverName?: string;
}

export interface PrinterValidationResult {
  valid: boolean;
  messageAr?: string;
  isVirtual?: boolean;
}

export interface PrinterSettings {
  receiptPrinterName: string | null;
  receiptPaperWidthMm: number; // default: 80mm
  receiptCopies: number; // default: 1
  barcodePrinterName: string | null;
  barcodeRollSize: string; // default: '38x25-double'
  barcodeCopies: number; // default: 1
  silentPrintingEnabled: boolean; // default: true
  lastSavedAt?: string;
}

export const DEFAULT_PRINTER_SETTINGS: PrinterSettings = {
  receiptPrinterName: null,
  receiptPaperWidthMm: 80,
  receiptCopies: 1,
  barcodePrinterName: null,
  barcodeRollSize: '38x25-double',
  barcodeCopies: 1,
  silentPrintingEnabled: true
};

export interface PrintJobResult {
  success: boolean;
  jobId?: string;
  printerName: string;
  messageAr: string;
  error?: string;
}
