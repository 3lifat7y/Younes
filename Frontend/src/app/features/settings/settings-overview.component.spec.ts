import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { SettingsOverviewComponent } from './settings-overview.component';
import { SettingsService } from '../../core/services/settings.service';
import { InactivityLockService } from '../../core/services/inactivity-lock.service';
import { ToastService } from '../../core/services/toast.service';
import { UserProfileDto, AutoLockSettingDto } from '../../core/models/settings.models';

describe('SettingsOverviewComponent', () => {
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

    await TestBed.configureTestingModule({
      imports: [SettingsOverviewComponent],
      providers: [
        provideRouter([]),
        { provide: SettingsService, useValue: mockSettingsService },
        { provide: InactivityLockService, useValue: mockInactivityLockService },
        { provide: ToastService, useValue: mockToastService }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(SettingsOverviewComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should initialize and fetch current operator profile and auto-lock setting', () => {
    expect(component).toBeTruthy();
    expect(mockSettingsService.getCurrentUser).toHaveBeenCalled();
    expect(mockSettingsService.getAutoLockSetting).toHaveBeenCalled();
    expect(mockInactivityLockService.updateDuration).toHaveBeenCalledWith(15, true);
    expect(component.selectedDuration()).toBe(15);
  });

  it('should allow selecting predefined durations', () => {
    component.selectPredefined(25);
    expect(component.selectedDuration()).toBe(25);
    expect(component.validationError()).toBeNull();

    component.selectPredefined(30);
    expect(component.selectedDuration()).toBe(30);
  });

  it('should validate custom duration within range (1 - 180)', () => {
    // Valid input
    component.onCustomInputChange({ target: { value: '45' } } as unknown as Event);
    expect(component.selectedDuration()).toBe(45);
    expect(component.validationError()).toBeNull();

    // Invalid < 1
    component.onCustomInputChange({ target: { value: '0' } } as unknown as Event);
    expect(component.validationError()).toBe('يجب أن تكون مدة القفل التلقائي بين 1 و 180 دقيقة');

    // Invalid > 180
    component.onCustomInputChange({ target: { value: '200' } } as unknown as Event);
    expect(component.validationError()).toBe('يجب أن تكون مدة القفل التلقائي بين 1 و 180 دقيقة');

    // Invalid non-number
    component.onCustomInputChange({ target: { value: 'abc' } } as unknown as Event);
    expect(component.validationError()).toBe('يرجى إدخال مدة صحيحة بالدقائق');
  });

  it('should save auto lock duration successfully', () => {
    component.selectPredefined(20);
    mockSettingsService.updateAutoLockSetting.and.returnValue(of({ autoLockTimeoutMinutes: 20 }));

    component.saveAutoLockDuration();

    expect(mockSettingsService.updateAutoLockSetting).toHaveBeenCalledWith(20);
    expect(mockInactivityLockService.updateDuration).toHaveBeenCalledWith(20, true);
    expect(mockToastService.showSuccess).toHaveBeenCalledWith('تم حفظ وتفعيل مدة القفل التلقائي (20 دقيقة) بنجاح');
    expect(component.isSaving()).toBeFalse();
  });

  it('should handle save error gracefully with error toast', () => {
    component.selectPredefined(20);
    mockSettingsService.updateAutoLockSetting.and.returnValue(throwError(() => new Error('Server error')));

    component.saveAutoLockDuration();

    expect(mockSettingsService.updateAutoLockSetting).toHaveBeenCalledWith(20);
    expect(mockToastService.showError).toHaveBeenCalledWith('تعذر حفظ إعداد القفل التلقائي في الخادم. يرجى المحاولة مرة أخرى.');
    expect(component.isSaving()).toBeFalse();
  });
});
