import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { SettingsOverviewComponent } from './settings-overview.component';
import { SettingsService } from '../../core/services/settings.service';
import { UserProfileDto, SystemHealthDto } from '../../core/models/settings.models';

describe('SettingsOverviewComponent', () => {
  let component: SettingsOverviewComponent;
  let fixture: ComponentFixture<SettingsOverviewComponent>;

  let mockSettingsService: {
    currentUser: ReturnType<typeof signal<UserProfileDto | null>>;
    systemHealth: ReturnType<typeof signal<SystemHealthDto | null>>;
    getCurrentUser: jasmine.Spy;
    getHealth: jasmine.Spy;
  };

  const sampleUser: UserProfileDto = {
    id: 1,
    username: 'System Cashier',
    role: 'Admin',
    isActive: true,
    createdAtUtc: '2026-11-05T01:00:00Z'
  };

  const sampleHealth: SystemHealthDto = {
    status: 'Healthy',
    framework: '.NET 10.0',
    timestamp: '2026-11-06T02:00:00Z',
    version: '1.0.0'
  };

  beforeEach(async () => {
    mockSettingsService = {
      currentUser: signal<UserProfileDto | null>(sampleUser),
      systemHealth: signal<SystemHealthDto | null>(null),
      getCurrentUser: jasmine.createSpy('getCurrentUser').and.returnValue(of(sampleUser)),
      getHealth: jasmine.createSpy('getHealth').and.returnValue(of(sampleHealth))
    };

    await TestBed.configureTestingModule({
      imports: [SettingsOverviewComponent],
      providers: [
        provideRouter([]),
        { provide: SettingsService, useValue: mockSettingsService }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(SettingsOverviewComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should initialize and fetch current operator profile', () => {
    expect(component).toBeTruthy();
    expect(mockSettingsService.getCurrentUser).toHaveBeenCalled();
    expect(component.currentUser()).toEqual(sampleUser);
  });

  it('should check system health and open health modal', () => {
    mockSettingsService.systemHealth.set(sampleHealth);
    component.checkHealth();

    expect(mockSettingsService.getHealth).toHaveBeenCalled();
    expect(component.isCheckingHealth()).toBeFalse();
    expect(component.healthModalOpen()).toBeTrue();
  });

  it('should handle health check failure gracefully', () => {
    mockSettingsService.getHealth.and.returnValue(throwError(() => new Error('Health check error')));
    component.checkHealth();

    expect(component.isCheckingHealth()).toBeFalse();
    expect(component.healthModalOpen()).toBeFalse();
  });
});
