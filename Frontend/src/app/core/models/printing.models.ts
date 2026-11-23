/**
 * Printing and Hardware Peripherals Data Transfer Models
 * Younes Perfumes & Cosmetics POS System
 * Native Browser Printing Architecture
 */

export type PrinterRole = 'receipt' | 'barcode';

export const CURRENT_PRINTER_CONFIG_SCHEMA_VERSION = 1;

export interface PrinterSettings {
  schemaVersion: number;
  receiptPaperWidthMm: number; // default: 80mm
  receiptCopies: number; // default: 1
  barcodeRollSize: string; // default: '38x25-double'
  barcodeCopies: number; // default: 1
  configuredAt: string | null;
  lastSavedAt?: string;
}

export const DEFAULT_PRINTER_SETTINGS: PrinterSettings = {
  schemaVersion: CURRENT_PRINTER_CONFIG_SCHEMA_VERSION,
  receiptPaperWidthMm: 80,
  receiptCopies: 1,
  barcodeRollSize: '38x25-double',
  barcodeCopies: 1,
  configuredAt: null
};

export type PrintExecutionState =
  | 'IDLE'
  | 'READY'
  | 'PRINTING'
  | 'SUBMITTED'
  | 'CANCELLED'
  | 'FAILED';

export interface PrintJobResult {
  success: boolean;
  state?: PrintExecutionState;
  messageAr: string;
  error?: string;
}
