import { Injectable, inject, signal, computed } from '@angular/core';
import {
  PrinterSettings,
  DEFAULT_PRINTER_SETTINGS
} from '../models/printing.models';
import { PrinterDiscoveryService } from './printer-discovery.service';

/**
 * Cashier Workstation Printer Configuration & Local Persistence Service
 * Younes Perfumes & Cosmetics POS System
 *
 * Architecture Invariants:
 * - Printer assignments are device-scoped: saved in browser localStorage (unes_pos_printer_config).
 * - Multi-terminal support: Each physical Windows cashier computer stores its own USB printer bindings.
 * - Non-sensitive preferences: Strictly stores printer device names and roll dimensions. Never stores private keys.
 * - Auto-Discovery fallback: On initial configuration, smartly maps discovered thermal printers to default roles.
 */
@Injectable({
  providedIn: 'root'
})
export class PrintingConfigurationService {
  private static readonly STORAGE_KEY = 'unes_pos_printer_config';
  private readonly discoveryService = inject(PrinterDiscoveryService);

  readonly settings = signal<PrinterSettings>(DEFAULT_PRINTER_SETTINGS);
  readonly isInitialized = signal<boolean>(false);
  readonly isDirty = signal<boolean>(false);

  readonly receiptPrinterName = computed(() => this.settings().receiptPrinterName);
  readonly barcodePrinterName = computed(() => this.settings().barcodePrinterName);
  readonly receiptPaperWidthMm = computed(() => this.settings().receiptPaperWidthMm);
  readonly barcodeRollSize = computed(() => this.settings().barcodeRollSize);
  readonly silentPrintingEnabled = computed(() => this.settings().silentPrintingEnabled);

  readonly isReceiptPrinterConfigured = computed(() => !!this.receiptPrinterName());
  readonly isBarcodePrinterConfigured = computed(() => !!this.barcodePrinterName());

  constructor() {
    this.loadSettings();
  }

  /**
   * Load saved printer settings from workstation localStorage.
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

      const parsed = JSON.parse(raw) as Partial<PrinterSettings>;
      const merged: PrinterSettings = {
        ...DEFAULT_PRINTER_SETTINGS,
        ...parsed,
        // Enforce safe boundaries
        receiptPaperWidthMm: parsed.receiptPaperWidthMm === 80 ? 80 : 80,
        receiptCopies: Math.max(1, Math.min(10, parsed.receiptCopies || 1)),
        barcodeCopies: Math.max(1, Math.min(100, parsed.barcodeCopies || 1)),
        barcodeRollSize: parsed.barcodeRollSize || '38x25-double'
      };

      this.settings.set(merged);
      this.isDirty.set(false);
      this.isInitialized.set(true);
      return merged;
    } catch (e) {
      console.warn('Failed to parse saved printer settings from localStorage:', e);
      this.settings.set(DEFAULT_PRINTER_SETTINGS);
      this.isInitialized.set(true);
      return DEFAULT_PRINTER_SETTINGS;
    }
  }

  /**
   * Save printer settings to workstation localStorage.
   */
  saveSettings(partialSettings?: Partial<PrinterSettings>): boolean {
    if (typeof window === 'undefined' || !window.localStorage) {
      return false;
    }

    try {
      const current = this.settings();
      const updated: PrinterSettings = {
        ...current,
        ...(partialSettings || {}),
        lastSavedAt: new Date().toISOString()
      };

      localStorage.setItem(PrintingConfigurationService.STORAGE_KEY, JSON.stringify(updated));
      this.settings.set(updated);
      this.isDirty.set(false);
      return true;
    } catch (err) {
      console.error('Failed to save printer configuration to localStorage:', err);
      return false;
    }
  }

  /**
   * Update selected receipt printer name.
   */
  setReceiptPrinter(name: string | null): void {
    this.settings.update(s => ({ ...s, receiptPrinterName: name }));
    this.isDirty.set(true);
  }

  /**
   * Update selected barcode label printer name.
   */
  setBarcodePrinter(name: string | null): void {
    this.settings.update(s => ({ ...s, barcodePrinterName: name }));
    this.isDirty.set(true);
  }

  /**
   * Update receipt printer options (paper width, copies).
   */
  setReceiptOptions(paperWidthMm: number, copies: number): void {
    this.settings.update(s => ({
      ...s,
      receiptPaperWidthMm: paperWidthMm,
      receiptCopies: Math.max(1, Math.min(10, copies))
    }));
    this.isDirty.set(true);
  }

  /**
   * Update barcode printer options (roll size layout, copies).
   */
  setBarcodeOptions(rollSize: string, copies: number): void {
    this.settings.update(s => ({
      ...s,
      barcodeRollSize: rollSize,
      barcodeCopies: Math.max(1, Math.min(100, copies))
    }));
    this.isDirty.set(true);
  }

  /**
   * Toggle silent printing mode.
   */
  setSilentPrintingEnabled(enabled: boolean): void {
    this.settings.update(s => ({ ...s, silentPrintingEnabled: enabled }));
    this.isDirty.set(true);
  }

  /**
   * Reset configuration to factory defaults.
   */
  resetToDefaults(): void {
    if (typeof window !== 'undefined' && window.localStorage) {
      localStorage.removeItem(PrintingConfigurationService.STORAGE_KEY);
    }
    this.settings.set(DEFAULT_PRINTER_SETTINGS);
    this.isDirty.set(false);
  }

  /**
   * Smart auto-assignment on initial terminal setup:
   * Maps discovered printers to matching roles if not yet assigned.
   */
  autoAssignDiscoveredPrinters(): boolean {
    const current = this.settings();
    let changed = false;
    let newReceipt = current.receiptPrinterName;
    let newBarcode = current.barcodePrinterName;

    const printers = this.discoveryService.printers();

    // Auto-map receipt printer if unset
    if (!newReceipt) {
      const receiptCandidate = printers.find(p => p.suggestedRole === 'receipt');
      if (receiptCandidate) {
        newReceipt = receiptCandidate.name;
        changed = true;
      } else {
        const virtualCandidate = printers.find(p => p.isVirtual);
        if (virtualCandidate) {
          newReceipt = virtualCandidate.name;
          changed = true;
        }
      }
    }

    // Auto-map barcode printer if unset
    if (!newBarcode) {
      const barcodeCandidate = printers.find(p => p.suggestedRole === 'barcode');
      if (barcodeCandidate) {
        newBarcode = barcodeCandidate.name;
        changed = true;
      } else {
        const virtualCandidate = printers.find(p => p.isVirtual);
        if (virtualCandidate) {
          newBarcode = virtualCandidate.name;
          changed = true;
        }
      }
    }

    if (changed) {
      this.settings.update(s => ({
        ...s,
        receiptPrinterName: newReceipt,
        barcodePrinterName: newBarcode
      }));
      this.isDirty.set(true);
    }

    return changed;
  }

  /**
   * Proactively ensures printers are discovered and auto-assigned if currently unconfigured.
   * If either receipt or barcode printer is not configured:
   * 1. Discovers printers via discoveryService if printer list is empty.
   * 2. Auto-assigns discovered printers to unconfigured roles.
   * 3. Saves settings to localStorage if auto-assignment changed the configuration.
   * Returns true if both are configured (or at least one was assigned), false otherwise.
   */
  async ensurePrintersConfigured(): Promise<boolean> {
    if (this.isReceiptPrinterConfigured() && this.isBarcodePrinterConfigured()) {
      return true;
    }

    try {
      if (this.discoveryService.printers().length === 0) {
        await this.discoveryService.discoverPrinters();
      }

      const assigned = this.autoAssignDiscoveredPrinters();
      if (assigned) {
        this.saveSettings();
      }
    } catch (e) {
      console.warn('Auto-printer configuration discovery failed:', e);
    }

    return this.isReceiptPrinterConfigured() || this.isBarcodePrinterConfigured();
  }
}
