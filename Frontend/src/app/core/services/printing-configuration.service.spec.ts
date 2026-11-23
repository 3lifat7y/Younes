import { TestBed } from '@angular/core/testing';
import { PrintingConfigurationService } from './printing-configuration.service';
import { DEFAULT_PRINTER_SETTINGS, CURRENT_PRINTER_CONFIG_SCHEMA_VERSION } from '../models/printing.models';

describe('PrintingConfigurationService', () => {
  let service: PrintingConfigurationService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [PrintingConfigurationService]
    });
    service = TestBed.inject(PrintingConfigurationService);
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('should initialize with default printer preferences when localStorage is empty', () => {
    expect(service.settings()).toEqual(DEFAULT_PRINTER_SETTINGS);
    expect(service.receiptPaperWidthMm()).toBe(80);
    expect(service.barcodeRollSize()).toBe('38x25-double');
  });

  it('should save and reload valid preferences to localStorage', () => {
    const success = service.saveSettings({
      barcodeRollSize: '50x30',
      barcodeCopies: 5,
      receiptCopies: 2
    });

    expect(success).toBeTrue();
    expect(service.barcodeRollSize()).toBe('50x30');
    expect(service.barcodeCopies()).toBe(5);
    expect(service.receiptCopies()).toBe(2);

    const reloaded = service.loadSettings();
    expect(reloaded.barcodeRollSize).toBe('50x30');
    expect(reloaded.barcodeCopies).toBe(5);
    expect(reloaded.receiptCopies).toBe(2);
  });

  it('should handle corrupted localStorage gracefully', () => {
    localStorage.setItem('unes_pos_printer_config', 'INVALID_JSON{{{');
    const settings = service.loadSettings();
    expect(settings).toEqual(DEFAULT_PRINTER_SETTINGS);
  });
});
