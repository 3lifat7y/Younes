import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap } from '@angular/router';
import { of, throwError } from 'rxjs';
import { SystemPinLoginComponent } from './system-pin-login.component';
import { AuthService } from '../../core/services/auth.service';
import { LockService } from '../../core/services/lock.service';
import { SessionRestorationService } from '../../core/services/session-restoration.service';
import { ToastService } from '../../core/services/toast.service';

describe('SystemPinLoginComponent', () => {
  let component: SystemPinLoginComponent;
  let fixture: ComponentFixture<SystemPinLoginComponent>;
  let authServiceSpy: jasmine.SpyObj<AuthService>;
  let lockServiceSpy: jasmine.SpyObj<LockService>;
  let restorationSpy: jasmine.SpyObj<SessionRestorationService>;
  let toastServiceSpy: jasmine.SpyObj<ToastService>;
  let routerSpy: jasmine.SpyObj<Router>;

  beforeEach(async () => {
    authServiceSpy = jasmine.createSpyObj('AuthService', ['isAuthenticated', 'loginWithPin']);
    lockServiceSpy = jasmine.createSpyObj('LockService', ['isLocked', 'lockReason', 'lockedAtCairo', 'unlockTerminal']);
    restorationSpy = jasmine.createSpyObj('SessionRestorationService', ['getSnapshot', 'clearSnapshot']);
    toastServiceSpy = jasmine.createSpyObj('ToastService', ['showSuccess', 'showError']);
    routerSpy = jasmine.createSpyObj('Router', ['navigateByUrl']);

    authServiceSpy.isAuthenticated.and.returnValue(false);
    lockServiceSpy.isLocked.and.returnValue(false);
    lockServiceSpy.lockReason.and.returnValue(null);
    lockServiceSpy.lockedAtCairo.and.returnValue(null);
    restorationSpy.getSnapshot.and.returnValue(null);

    await TestBed.configureTestingModule({
      imports: [SystemPinLoginComponent],
      providers: [
        { provide: AuthService, useValue: authServiceSpy },
        { provide: LockService, useValue: lockServiceSpy },
        { provide: SessionRestorationService, useValue: restorationSpy },
        { provide: ToastService, useValue: toastServiceSpy },
        { provide: Router, useValue: routerSpy },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              queryParamMap: convertToParamMap({})
            }
          }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(SystemPinLoginComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create the login component', () => {
    expect(component).toBeTruthy();
    expect(component.pinValue).toBe('');
    expect(component.pinSlots.length).toBe(6);
  });

  it('should append digits from touch keypad up to 8 digits', () => {
    component.handleKeypadInput('1');
    component.handleKeypadInput('2');
    component.handleKeypadInput('3');
    component.handleKeypadInput('4');
    component.handleKeypadInput('5');
    component.handleKeypadInput('6');

    expect(component.pinValue).toBe('123456');
    expect(component.isSlotFilled(5)).toBeTrue();
    expect(component.isSlotFilled(6)).toBeFalse();

    // 7th digit expands slots
    component.handleKeypadInput('7');
    expect(component.pinValue).toBe('1234567');
    expect(component.pinSlots.length).toBe(7);

    // 8th digit
    component.handleKeypadInput('8');
    expect(component.pinValue).toBe('12345678');
    expect(component.pinSlots.length).toBe(8);

    // 9th digit should be ignored (max 8)
    component.handleKeypadInput('9');
    expect(component.pinValue).toBe('12345678');
    expect(component.pinSlots.length).toBe(8);
  });

  it('should remove digit on BACKSPACE and clear on CLEAR', () => {
    component.appendDigit('1');
    component.appendDigit('2');
    component.appendDigit('3');
    expect(component.pinValue).toBe('123');

    component.handleKeypadInput('BACKSPACE');
    expect(component.pinValue).toBe('12');

    component.handleKeypadInput('CLEAR');
    expect(component.pinValue).toBe('');
    expect(component.pinSlots.length).toBe(6);
  });

  it('should toggle PIN visibility mask', () => {
    expect(component.showPlainPin()).toBeFalse();

    component.toggleShowPin();
    expect(component.showPlainPin()).toBeTrue();

    component.toggleShowPin();
    expect(component.showPlainPin()).toBeFalse();
  });

  it('should respond to physical keyboard digits, Backspace, Escape and Enter', () => {
    component.handlePhysicalKeyboard(new KeyboardEvent('keydown', { key: '5' }));
    component.handlePhysicalKeyboard(new KeyboardEvent('keydown', { key: '6' }));
    expect(component.pinValue).toBe('56');

    component.handlePhysicalKeyboard(new KeyboardEvent('keydown', { key: 'Backspace' }));
    expect(component.pinValue).toBe('5');

    component.handlePhysicalKeyboard(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(component.pinValue).toBe('');
  });

  it('should submit login and restore route on success', fakeAsync(() => {
    const mockAuthResponse = {
      token: 'jwt-pos-token',
      username: 'System',
      role: 'Admin',
      expiresAtUtc: '2026-11-05T20:00:00Z'
    };

    authServiceSpy.loginWithPin.and.returnValue(of(mockAuthResponse));
    restorationSpy.getSnapshot.and.returnValue({
      previousRoute: '/pos',
      queryParams: {},
      savedAtUtc: '2026-11-05T12:00:00Z'
    });

    ['1', '2', '3', '4', '5', '6'].forEach(d => component.appendDigit(d));

    component.submitPinLogin();
    tick();

    expect(authServiceSpy.loginWithPin).toHaveBeenCalledWith('123456');
    expect(lockServiceSpy.unlockTerminal).toHaveBeenCalled();
    expect(toastServiceSpy.showSuccess).toHaveBeenCalled();
    expect(restorationSpy.clearSnapshot).toHaveBeenCalled();
    expect(routerSpy.navigateByUrl).toHaveBeenCalledWith('/pos');
  }));

  it('should handle 401 Unauthorized by shaking and clearing PIN', fakeAsync(() => {
    authServiceSpy.loginWithPin.and.returnValue(throwError(() => ({ status: 401 })));

    ['1', '2', '3', '4', '5', '6'].forEach(d => component.appendDigit(d));

    component.submitPinLogin();
    expect(component.shakeError()).toBeTrue();
    expect(component.errorMessage()).toContain('رمز PIN غير صحيح');
    expect(component.pinValue).toBe('');

    tick(500);
    expect(component.shakeError()).toBeFalse();
  }));

  it('should handle 429 Rate Limit with cooldown countdown', fakeAsync(() => {
    authServiceSpy.loginWithPin.and.returnValue(throwError(() => ({ status: 429 })));

    ['1', '2', '3', '4', '5', '6'].forEach(d => component.appendDigit(d));

    component.submitPinLogin();
    expect(component.cooldownSeconds()).toBe(30);
    expect(component.errorMessage()).toContain('تم تجاوز عدد المحاولات');

    tick(1000);
    expect(component.cooldownSeconds()).toBe(29);

    tick(29000);
    expect(component.cooldownSeconds()).toBe(0);
  }));

  it('should redirect immediately in ngOnInit if already authenticated and unlocked', () => {
    authServiceSpy.isAuthenticated.and.returnValue(true);
    lockServiceSpy.isLocked.and.returnValue(false);
    restorationSpy.getSnapshot.and.returnValue({
      previousRoute: '/dashboard',
      queryParams: {},
      savedAtUtc: '2026-11-05T10:00:00Z'
    });

    component.ngOnInit();

    expect(routerSpy.navigateByUrl).toHaveBeenCalledWith('/dashboard');
  });
});
