import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { SettingsOverviewComponent } from './settings-overview.component';
import { SettingsService } from '../../core/services/settings.service';
import { InactivityLockService } from '../../core/services/inactivity-lock.service';
import { ToastService } from '../../core/services/toast.service';
import { AuthService } from '../../core/services/auth.service';
import { UserProfileDto, AutoLockSettingDto } from '../../core/models/settings.models';
import { PrintingConfigurationService } from '../../core/services/printing-configuration.service';
import { PrintManagerService } from '../../core/services/print-manager.service';
import { PrinterSettings } from '../../core/models/printing.models';

describe('SettingsOverviewComponent (Native Browser Printing & Workstation Preferences)', () => {
  let component: SettingsOverviewComponent;
  let fixture: ComponentFixture<SettingsOverviewComponent>;

  let mockSettingsService: {
    currentUser: ReturnType<typeof signal<UserProfileDto | null>>;
    getCurrentUser: jasmine.Spy;
    getAutoLockSetting: jasmine.Spy;
    updateAutoLockSetting: jasmine.Spy;
  };

  let mockInactivityLockService: {
    timeoutMinutes: ReturnType<typeof signal<number>>;
    updateDuration: jasmine.Spy;
  };

  let mockToastService: {
    showSuccess: jasmine.Spy;
    showError: jasmine.Spy;
    showWarning: jasmine.Spy;
  };

  let mockAuthService: {
    isAdmin: ReturnType<typeof signal<boolean>>;
  };

  let mockPrintingConfigService: {
    settings: ReturnType<typeof signal<PrinterSettings>>;
    saveSettings: jasmine.Spy;
  };

  let mockPrintManagerService: {
    printThermalReceipt: jasmine.Spy;
    printBarcodeLabels: jasmine.Spy;
  };

  const sampleUser: UserProfileDto = {
    id: 1,
    username: 'System Cashier',
    role: 'Admin',
    isActive: true,
    createdAtUtc: '2026-11-05T01:00:00Z'
  };

  const sampleAutoLock: AutoLockSettingDto = {
    autoLockTimeoutMinutes: 15
  };

  const sampleSettings: PrinterSettings = {
    schemaVersion: 1,
    receiptPaperWidthMm: 80,
    receiptCopies: 2,
    barcodeRollSize: '38x25-double',
    barcodeCopies: 5,
    receiptPrinterName: null,
    barcodePrinterName: null,
    useDirectPrintAgent: true,
    configuredAt: '2026-11-17T00:00:00Z',
    lastSavedAt: '2026-11-17T00:00:00Z'
  };

  beforeEach(async () => {
    mockSettingsService = {
      currentUser: signal<UserProfileDto | null>(sampleUser),
      getCurrentUser: jasmine.createSpy('getCurrentUser').and.returnValue(of(sampleUser)),
      getAutoLockSetting: jasmine.createSpy('getAutoLockSetting').and.returnValue(of(sampleAutoLock)),
      updateAutoLockSetting: jasmine.createSpy('updateAutoLockSetting').and.returnValue(of(sampleAutoLock))
    };

    mockInactivityLockService = {
      timeoutMinutes: signal<number>(10),
      updateDuration: jasmine.createSpy('updateDuration')
    };

    mockToastService = {
      showSuccess: jasmine.createSpy('showSuccess'),
      showError: jasmine.createSpy('showError'),
      showWarning: jasmine.createSpy('showWarning')
    };

    mockAuthService = {
      isAdmin: signal<boolean>(true)
    };

    mockPrintingConfigService = {
      settings: signal<PrinterSettings>(sampleSettings),
      saveSettings: jasmine.createSpy('saveSettings').and.returnValue(true)
    };

    mockPrintManagerService = {
      printThermalReceipt: jasmine.createSpy('printThermalReceipt'),
      printBarcodeLabels: jasmine.createSpy('printBarcodeLabels')
    };

    await TestBed.configureTestingModule({
      imports: [SettingsOverviewComponent],
      providers: [
        provideRouter([]),
        { provide: SettingsService, useValue: mockSettingsService },
        { provide: InactivityLockService, useValue: mockInactivityLockService },
        { provide: ToastService, useValue: mockToastService },
        { provide: AuthService, useValue: mockAuthService },
        { provide: PrintingConfigurationService, useValue: mockPrintingConfigService },
        { provide: PrintManagerService, useValue: mockPrintManagerService }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(SettingsOverviewComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should initialize operator profile, auto-lock setting, and printer preferences', () => {
    expect(component).toBeTruthy();
    expect(mockSettingsService.getCurrentUser).toHaveBeenCalled();
    expect(mockSettingsService.getAutoLockSetting).toHaveBeenCalled();

    expect(component.selectedReceiptCopies()).toBe(2);
    expect(component.selectedBarcodeCopies()).toBe(5);
    expect(component.selectedBarcodeRollSize()).toBe('38x25-double');
  });

  it('should display active print status banner', () => {
    const banner = fixture.nativeElement.textContent;
    expect(banner).toContain('إعدادات وتفضيلات الطباعة');
    expect(banner).toContain('فواتير المبيعات (Thermal Receipt 80mm)');
    expect(banner).toContain('ملصقات الباركود (Thermal Barcode Label)');
  });

  it('should update barcode roll size and copy counts', () => {
    const rollEvent = { target: { value: '50x30' } } as unknown as Event;
    component.onBarcodeRollSizeChange(rollEvent);
    expect(component.selectedBarcodeRollSize()).toBe('50x30');

    const copyEvent = { target: { value: '15' } } as unknown as Event;
    component.onBarcodeCopiesChange(copyEvent);
    expect(component.selectedBarcodeCopies()).toBe(15);

    const receiptCopyEvent = { target: { value: '3' } } as unknown as Event;
    component.onReceiptCopiesChange(receiptCopyEvent);
    expect(component.selectedReceiptCopies()).toBe(3);
  });

  it('should save printer configuration preferences to workstation storage', async () => {
    component.selectedReceiptCopies.set(2);
    component.selectedBarcodeCopies.set(10);
    component.selectedBarcodeRollSize.set('38x25-single');

    await component.savePrinterSettings();

    expect(mockPrintingConfigService.saveSettings).toHaveBeenCalledWith({
      receiptCopies: 2,
      barcodeRollSize: '38x25-single',
      barcodeCopies: 10,
      receiptPrinterName: null,
      barcodePrinterName: null
    });
    expect(mockToastService.showSuccess).toHaveBeenCalledWith('تم حفظ تفضيلات الطباعة بنجاح على هذه المحطة');
    expect(component.lastSavedTime()).toBeTruthy();
  });

  it('should trigger test receipt print via PrintManagerService', () => {
    component.testReceiptPrint();
    expect(mockToastService.showSuccess).toHaveBeenCalledWith(jasmine.stringMatching(/جاري فتح نافذة الطباعة/));
    expect(mockPrintManagerService.printThermalReceipt).toHaveBeenCalledWith('thermal-receipt-isolated-container');
  });

  it('should trigger test barcode print via PrintManagerService', () => {
    component.selectedBarcodeRollSize.set('38x25-double');
    component.testBarcodePrint();
    expect(mockToastService.showSuccess).toHaveBeenCalledWith(jasmine.stringMatching(/جاري فتح نافذة الطباعة/));
    expect(mockPrintManagerService.printBarcodeLabels).toHaveBeenCalledWith('38x25-double');
  });

  it('should allow selecting predefined durations for auto-lock', () => {
    component.selectPredefined(25);
    expect(component.selectedDuration()).toBe(25);
    expect(component.validationError()).toBeNull();
  });

  it('should validate and save custom auto-lock duration', () => {
    component.selectedDuration.set(45);
    component.saveAutoLockDuration();
    expect(mockSettingsService.updateAutoLockSetting).toHaveBeenCalledWith(45);
    expect(mockInactivityLockService.updateDuration).toHaveBeenCalledWith(15, true);
  });
});
