import { Injectable, signal, computed } from '@angular/core';
import {
  PrinterSettings,
  DEFAULT_PRINTER_SETTINGS,
  CURRENT_PRINTER_CONFIG_SCHEMA_VERSION
} from '../models/printing.models';

/**
 * Cashier Workstation Printer Configuration & Local Preferences Service
 * Younes Perfumes & Cosmetics POS System
 *
 * Responsibilities:
 * - Workstation-scoped printing preferences saved in browser localStorage (unes_pos_printer_config).
 * - Manages default paper width (80mm) and default barcode label roll size (38x25mm / 50x30mm).
 * - Completely decoupled from external print daemons; uses standard browser printing preferences.
 */
@Injectable({
  providedIn: 'root'
})
export class PrintingConfigurationService {
  private static readonly STORAGE_KEY = 'unes_pos_printer_config';

  readonly settings = signal<PrinterSettings>(DEFAULT_PRINTER_SETTINGS);
  readonly isInitialized = signal<boolean>(false);
  readonly isDirty = signal<boolean>(false);

  readonly receiptPaperWidthMm = computed(() => this.settings().receiptPaperWidthMm);
  readonly barcodeRollSize = computed(() => this.settings().barcodeRollSize);
  readonly receiptCopies = computed(() => this.settings().receiptCopies);
  readonly barcodeCopies = computed(() => this.settings().barcodeCopies);
  readonly receiptPrinterName = computed(() => this.settings().receiptPrinterName);
  readonly barcodePrinterName = computed(() => this.settings().barcodePrinterName);
  readonly useDirectPrintAgent = computed(() => this.settings().useDirectPrintAgent);

  constructor() {
    this.loadSettings();
  }

  /**
   * Load saved printer preferences from workstation localStorage.
   */
  loadSettings(): PrinterSettings {
    if (typeof window === 'undefined' || !window.localStorage) {
      this.settings.set(DEFAULT_PRINTER_SETTINGS);
      this.isInitialized.set(true);
      return DEFAULT_PRINTER_SETTINGS;
    }

    try {
      const raw = localStorage.getItem(PrintingConfigurationService.STORAGE_KEY);
      if (!raw) {
        this.settings.set(DEFAULT_PRINTER_SETTINGS);
        this.isInitialized.set(true);
        return DEFAULT_PRINTER_SETTINGS;
      }

      const parsed = JSON.parse(raw);
      if (
        !parsed ||
        typeof parsed !== 'object' ||
        parsed.schemaVersion !== CURRENT_PRINTER_CONFIG_SCHEMA_VERSION
      ) {
        this.settings.set(DEFAULT_PRINTER_SETTINGS);
        this.isInitialized.set(true);
        return DEFAULT_PRINTER_SETTINGS;
      }

      const merged: PrinterSettings = {
        ...DEFAULT_PRINTER_SETTINGS,
        ...parsed,
        schemaVersion: CURRENT_PRINTER_CONFIG_SCHEMA_VERSION,
        receiptPaperWidthMm: 80,
        receiptCopies: Math.max(1, Math.min(10, parsed.receiptCopies || 1)),
        barcodeCopies: Math.max(1, Math.min(100, parsed.barcodeCopies || 1)),
        barcodeRollSize: parsed.barcodeRollSize || '38x25-double',
        receiptPrinterName: typeof parsed.receiptPrinterName === 'string' && parsed.receiptPrinterName.trim() ? parsed.receiptPrinterName.trim() : null,
        barcodePrinterName: typeof parsed.barcodePrinterName === 'string' && parsed.barcodePrinterName.trim() ? parsed.barcodePrinterName.trim() : null,
        useDirectPrintAgent: typeof parsed.useDirectPrintAgent === 'boolean' ? parsed.useDirectPrintAgent : true
      };

      this.settings.set(merged);
      this.isDirty.set(false);
      this.isInitialized.set(true);
      return merged;
    } catch (e) {
      console.warn('Failed to parse saved printer preferences from localStorage:', e);
      this.settings.set(DEFAULT_PRINTER_SETTINGS);
      this.isInitialized.set(true);
      return DEFAULT_PRINTER_SETTINGS;
    }
  }

  /**
   * Save printer preferences to workstation localStorage.
   */
  saveSettings(partialSettings?: Partial<PrinterSettings>): boolean {
    if (typeof window === 'undefined' || !window.localStorage) {
      return false;
    }

    try {
      const current = this.settings();
      const updated: PrinterSettings = {
        ...current,
        ...partialSettings,
        schemaVersion: CURRENT_PRINTER_CONFIG_SCHEMA_VERSION,
        receiptPaperWidthMm: 80,
        receiptCopies: Math.max(1, Math.min(10, partialSettings?.receiptCopies ?? current.receiptCopies ?? 1)),
        barcodeRollSize: partialSettings?.barcodeRollSize ?? current.barcodeRollSize ?? '38x25-double',
        barcodeCopies: Math.max(1, Math.min(100, partialSettings?.barcodeCopies ?? current.barcodeCopies ?? 1)),
        receiptPrinterName: partialSettings?.receiptPrinterName !== undefined ? partialSettings.receiptPrinterName : current.receiptPrinterName,
        barcodePrinterName: partialSettings?.barcodePrinterName !== undefined ? partialSettings.barcodePrinterName : current.barcodePrinterName,
        useDirectPrintAgent: partialSettings?.useDirectPrintAgent ?? current.useDirectPrintAgent ?? true,
        configuredAt: current.configuredAt || new Date().toISOString(),
        lastSavedAt: new Date().toISOString()
      };

      localStorage.setItem(PrintingConfigurationService.STORAGE_KEY, JSON.stringify(updated));
      this.settings.set(updated);
      this.isDirty.set(false);
      return true;
    } catch (err) {
      console.error('Failed to save printer preferences to localStorage:', err);
      return false;
    }
  }
}
