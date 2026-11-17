import { TestBed } from '@angular/core/testing';
import { PrintingConfigurationService } from './printing-configuration.service';
import { PrinterDiscoveryService } from './printer-discovery.service';
import { DEFAULT_PRINTER_SETTINGS, DiscoveredPrinter } from '../models/printing.models';
import { signal } from '@angular/core';

describe('PrintingConfigurationService (Phase 03 Persistence)', () => {
  let service: PrintingConfigurationService;
  let mockDiscoveryService: Partial<PrinterDiscoveryService>;
  const mockPrintersSignal = signal<DiscoveredPrinter[]>([]);

  beforeEach(() => {
    localStorage.clear();
    mockPrintersSignal.set([]);

    mockDiscoveryService = {
      printers: mockPrintersSignal,
      discoverPrinters: jasmine.createSpy('discoverPrinters').and.callFake(() => {
        mockPrintersSignal.set([
          { name: 'الفاتوره', suggestedRole: 'receipt', isVirtual: false },
          { name: 'Barcode', suggestedRole: 'barcode', isVirtual: false }
        ]);
        return Promise.resolve(mockPrintersSignal());
      })
    };

    TestBed.configureTestingModule({
      providers: [
        PrintingConfigurationService,
        { provide: PrinterDiscoveryService, useValue: mockDiscoveryService }
      ]
    });

    service = TestBed.inject(PrintingConfigurationService);
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('should initialize with default printer settings when localStorage is empty', () => {
    expect(service.settings()).toEqual(DEFAULT_PRINTER_SETTINGS);
    expect(service.isReceiptPrinterConfigured()).toBeFalse();
    expect(service.isBarcodePrinterConfigured()).toBeFalse();
    expect(service.receiptPaperWidthMm()).toBe(80);
    expect(service.barcodeRollSize()).toBe('38x25-double');
    expect(service.silentPrintingEnabled()).toBeTrue();
  });

  it('should save and persist receipt and barcode printer selections to localStorage', () => {
    service.setReceiptPrinter('الفاتوره');
    service.setBarcodePrinter('Barcode');
    service.setReceiptOptions(80, 2);
    service.setBarcodeOptions('38x25-single', 3);

    expect(service.isDirty()).toBeTrue();

    const saved = service.saveSettings();
    expect(saved).toBeTrue();
    expect(service.isDirty()).toBeFalse();

    // Verify localStorage has persisted JSON
    const storedRaw = localStorage.getItem('unes_pos_printer_config');
    expect(storedRaw).toBeTruthy();
    const stored = JSON.parse(storedRaw!);
    expect(stored.receiptPrinterName).toBe('الفاتوره');
    expect(stored.barcodePrinterName).toBe('Barcode');
    expect(stored.receiptCopies).toBe(2);
    expect(stored.barcodeRollSize).toBe('38x25-single');
    expect(stored.barcodeCopies).toBe(3);
  });

  it('should restore saved configuration when application reloads', () => {
    // Stage existing saved configuration in localStorage
    const savedConfig = {
      receiptPrinterName: 'الفاتوره',
      receiptPaperWidthMm: 80,
      receiptCopies: 1,
      barcodePrinterName: 'Barcode',
      barcodeRollSize: '50x30',
      barcodeCopies: 5,
      silentPrintingEnabled: true
    };
    localStorage.setItem('unes_pos_printer_config', JSON.stringify(savedConfig));

    // Create fresh instance in injection context simulating browser reload
    const reloadedService = TestBed.runInInjectionContext(() => new PrintingConfigurationService());
    const loaded = reloadedService.loadSettings();

    expect(loaded.receiptPrinterName).toBe('الفاتوره');
    expect(loaded.barcodePrinterName).toBe('Barcode');
    expect(loaded.barcodeRollSize).toBe('50x30');
    expect(loaded.barcodeCopies).toBe(5);
    expect(reloadedService.isReceiptPrinterConfigured()).toBeTrue();
    expect(reloadedService.isBarcodePrinterConfigured()).toBeTrue();
  });

  it('should handle corrupted JSON in localStorage gracefully without crashing', () => {
    localStorage.setItem('unes_pos_printer_config', 'INVALID_MALFORMED_JSON{{{');

    const loaded = service.loadSettings();
    expect(loaded).toEqual(DEFAULT_PRINTER_SETTINGS);
    expect(service.isReceiptPrinterConfigured()).toBeFalse();
  });

  it('should reset configuration to factory defaults when requested', () => {
    service.setReceiptPrinter('الفاتوره');
    service.saveSettings();
    expect(localStorage.getItem('unes_pos_printer_config')).toBeTruthy();

    service.resetToDefaults();
    expect(service.settings()).toEqual(DEFAULT_PRINTER_SETTINGS);
    expect(localStorage.getItem('unes_pos_printer_config')).toBeNull();
  });

  it('should auto-assign discovered printers based on thermal and barcode signatures', () => {
    mockPrintersSignal.set([
      { name: 'الفاتوره', suggestedRole: 'receipt', isVirtual: false },
      { name: 'Barcode', suggestedRole: 'barcode', isVirtual: false },
      { name: 'Microsoft Print to PDF', suggestedRole: 'virtual', isVirtual: true }
    ]);

    const changed = service.autoAssignDiscoveredPrinters();
    expect(changed).toBeTrue();
    expect(service.receiptPrinterName()).toBe('الفاتوره');
    expect(service.barcodePrinterName()).toBe('Barcode');
    expect(service.isDirty()).toBeTrue();
  });

  it('should auto-assign virtual printer when no physical thermal printers are available', () => {
    mockPrintersSignal.set([
      { name: 'Microsoft Print to PDF', suggestedRole: 'virtual', isVirtual: true }
    ]);

    const changed = service.autoAssignDiscoveredPrinters();
    expect(changed).toBeTrue();
    expect(service.receiptPrinterName()).toBe('Microsoft Print to PDF');
    expect(service.barcodePrinterName()).toBe('Microsoft Print to PDF');
  });

  it('should auto-discover and auto-assign printers via ensurePrintersConfigured', async () => {
    expect(service.isReceiptPrinterConfigured()).toBeFalse();
    expect(service.isBarcodePrinterConfigured()).toBeFalse();

    const configured = await service.ensurePrintersConfigured();

    expect(configured).toBeTrue();
    expect(mockDiscoveryService.discoverPrinters).toHaveBeenCalled();
    expect(service.receiptPrinterName()).toBe('الفاتوره');
    expect(service.barcodePrinterName()).toBe('Barcode');
    expect(service.isReceiptPrinterConfigured()).toBeTrue();
    expect(service.isBarcodePrinterConfigured()).toBeTrue();

    // Verify persisted to localStorage automatically
    const stored = JSON.parse(localStorage.getItem('unes_pos_printer_config')!);
    expect(stored.receiptPrinterName).toBe('الفاتوره');
    expect(stored.barcodePrinterName).toBe('Barcode');
  });
});
