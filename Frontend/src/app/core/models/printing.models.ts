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
  receiptPrinterName: string | null;
  barcodePrinterName: string | null;
  useDirectPrintAgent: boolean;
  configuredAt: string | null;
  lastSavedAt?: string;
}

export const DEFAULT_PRINTER_SETTINGS: PrinterSettings = {
  schemaVersion: CURRENT_PRINTER_CONFIG_SCHEMA_VERSION,
  receiptPaperWidthMm: 80,
  receiptCopies: 1,
  barcodeRollSize: '38x25-double',
  barcodeCopies: 1,
  receiptPrinterName: null,
  barcodePrinterName: null,
  useDirectPrintAgent: true,
  configuredAt: null
};

export interface PrintAgentPrinterDto {
  name: string;
  isDefault: boolean;
  isValid: boolean;
  isOffline: boolean;
  portName: string;
  queuedJobs: number;
  statusText: string;
}

export interface PrintAgentHealthDto {
  status: string;
  service: string;
  version: string;
  machineName: string;
  timestampUtc: string;
}

export interface PrintAgentResponseDto {
  success: boolean;
  messageAr: string;
  printerName?: string;
  errorCode?: string;
}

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
