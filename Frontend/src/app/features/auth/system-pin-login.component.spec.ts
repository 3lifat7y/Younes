import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap } from '@angular/router';
import { By } from '@angular/platform-browser';
import { of, throwError } from 'rxjs';
import { SystemPinLoginComponent } from './system-pin-login.component';
import { AuthService } from '../../core/services/auth.service';
import { LockService } from '../../core/services/lock.service';
import { SessionRestorationService } from '../../core/services/session-restoration.service';
import { ToastService } from '../../core/services/toast.service';
import { signal } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { InactivityLockService } from '../../core/services/inactivity-lock.service';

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
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: InactivityLockService, useValue: { timeoutMinutes: signal(10) } },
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

  it('should create the redesigned PIN login component', () => {
    expect(component).toBeTruthy();
    expect(component.pinValue).toBe('');
    expect(component.loginForm.valid).toBeFalse();
  });

  it('should render EXACTLY ONE PIN input and NO on-screen numeric keypad', () => {
    const compiled = fixture.nativeElement as HTMLElement;

    // Must have exactly one PIN input
    const pinInputs = compiled.querySelectorAll('input#pinInput');
    expect(pinInputs.length).toBe(1);

    // Must NOT contain username or password inputs
    const usernameInputs = compiled.querySelectorAll('input[type="text"]:not(#pinInput), input[name="username"], input#username');
    expect(usernameInputs.length).toBe(0);

    // Must NOT contain any on-screen numeric keypad component or touch keypad buttons
    const keypad = compiled.querySelector('app-touch-keypad');
    expect(keypad).toBeNull();

    const keypadButtons = compiled.querySelectorAll('button.keypad-btn, [data-keypad]');
    expect(keypadButtons.length).toBe(0);

    // Verify input attributes for mobile native numeric keyboard
    const inputEl = pinInputs[0] as HTMLInputElement;
    expect(inputEl.getAttribute('inputmode')).toBe('numeric');
    expect(inputEl.getAttribute('maxlength')).toBe('8');
    expect(inputEl.getAttribute('pattern')).toBe('[0-9]*');
    expect(inputEl.disabled).toBeFalse();
    expect(inputEl.readOnly).toBeFalse();
  });

  it('should validate PIN strictly between 6 and 8 numeric digits', () => {
    const pinControl = component.loginForm.get('pin');

    // Empty
    pinControl?.setValue('');
    expect(pinControl?.valid).toBeFalse();

    // 5 digits (too short)
    pinControl?.setValue('12345');
    expect(pinControl?.valid).toBeFalse();

    // 6 digits (valid min)
    pinControl?.setValue('123456');
    expect(pinControl?.valid).toBeTrue();

    // 7 digits (valid)
    pinControl?.setValue('1234567');
    expect(pinControl?.valid).toBeTrue();

    // 8 digits (valid max)
    pinControl?.setValue('12345678');
    expect(pinControl?.valid).toBeTrue();

    // 9 digits (too long)
    pinControl?.setValue('123456789');
    expect(pinControl?.valid).toBeFalse();

    // Non-numeric
    pinControl?.setValue('abcdef');
    expect(pinControl?.valid).toBeFalse();

    // Contains spaces
    pinControl?.setValue('123 456');
    expect(pinControl?.valid).toBeFalse();
  });

  it('should preserve leading zeros in PIN string without numeric truncation', () => {
    const pinControl = component.loginForm.get('pin');
    pinControl?.setValue('012345');
    expect(component.pinValue).toBe('012345');
    expect(component.pinValue.startsWith('0')).toBeTrue();
    expect(pinControl?.valid).toBeTrue();
  });

  it('should filter non-numeric keystrokes on physical keyboard and allow navigation keys', () => {
    const preventDefaultSpy = jasmine.createSpy('preventDefault');

    // Non-numeric key 'a' must be prevented
    component.onKeydown({
      key: 'a',
      preventDefault: preventDefaultSpy
    } as unknown as KeyboardEvent);
    expect(preventDefaultSpy).toHaveBeenCalled();

    // Space must be prevented
    preventDefaultSpy.calls.reset();
    component.onKeydown({
      key: ' ',
      preventDefault: preventDefaultSpy
    } as unknown as KeyboardEvent);
    expect(preventDefaultSpy).toHaveBeenCalled();

    // Numeric key '7' must NOT be prevented
    preventDefaultSpy.calls.reset();
    component.onKeydown({
      key: '7',
      preventDefault: preventDefaultSpy
    } as unknown as KeyboardEvent);
    expect(preventDefaultSpy).not.toHaveBeenCalled();

    // Navigation key 'Backspace' must NOT be prevented
    preventDefaultSpy.calls.reset();
    component.onKeydown({
      key: 'Backspace',
      preventDefault: preventDefaultSpy
    } as unknown as KeyboardEvent);
    expect(preventDefaultSpy).not.toHaveBeenCalled();

    // Escape clears PIN
    component.loginForm.get('pin')?.setValue('123456');
    expect(component.pinValue).toBe('123456');
    component.onKeydown({
      key: 'Escape',
      preventDefault: preventDefaultSpy
    } as unknown as KeyboardEvent);
    expect(component.pinValue).toBe('');
  });

  it('should toggle PIN visibility mask between password and text', () => {
    const inputEl = fixture.debugElement.query(By.css('input#pinInput')).nativeElement as HTMLInputElement;
    expect(inputEl.type).toBe('password');
    expect(component.showPlainPin()).toBeFalse();

    component.toggleShowPin();
    fixture.detectChanges();

    expect(component.showPlainPin()).toBeTrue();
    expect(inputEl.type).toBe('text');

    component.toggleShowPin();
    fixture.detectChanges();

    expect(component.showPlainPin()).toBeFalse();
    expect(inputEl.type).toBe('password');
  });

  it('should submit login and restore route upon valid PIN entry', fakeAsync(() => {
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

    component.loginForm.get('pin')?.setValue('123456');
    fixture.detectChanges();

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

    component.loginForm.get('pin')?.setValue('123456');
    component.submitPinLogin();

    expect(component.shakeError()).toBeTrue();
    expect(component.errorMessage()).toContain('رمز PIN غير صحيح');
    expect(component.pinValue).toBe('');

    tick(500);
    expect(component.shakeError()).toBeFalse();
  }));

  it('should handle 429 Rate Limit with cooldown countdown', fakeAsync(() => {
    authServiceSpy.loginWithPin.and.returnValue(throwError(() => ({ status: 429 })));

    component.loginForm.get('pin')?.setValue('123456');
    component.submitPinLogin();

    expect(component.cooldownSeconds()).toBe(30);
    expect(component.errorMessage()).toContain('تم تجاوز عدد المحاولات');

    tick(1000);
    expect(component.cooldownSeconds()).toBe(29);

    tick(29000);
    expect(component.cooldownSeconds()).toBe(0);
  }));

  it('should display AutoLock banner when locked via inactivity', () => {
    lockServiceSpy.isLocked.and.returnValue(true);
    lockServiceSpy.lockReason.and.returnValue('AutoLock');
    lockServiceSpy.lockedAtCairo.and.returnValue('04:30:00 م');
    fixture.detectChanges();

    const banner = (fixture.nativeElement as HTMLElement).textContent;
    expect(banner).toContain('تم قفل نقطة البيع تلقائياً لعدم النشاط');
    expect(banner).toContain('04:30:00 م');
  });

  it('should display Manual lock banner when locked manually', () => {
    lockServiceSpy.isLocked.and.returnValue(true);
    lockServiceSpy.lockReason.and.returnValue('Manual');
    fixture.detectChanges();

    const banner = (fixture.nativeElement as HTMLElement).textContent;
    expect(banner).toContain('تم قفل نقطة البيع يدوياً');
  });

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

  it('should render reversed split-screen layout with Younes branding and login form on the right', () => {
    const compiled = fixture.nativeElement as HTMLElement;

    // Brand heading "يُونُس" with diacritics / tashkeel
    const brandHeading = compiled.querySelector('h1');
    expect(brandHeading?.textContent?.trim()).toBe('يُونُس');

    // Subtitle "للعطور ومستحضرات التجميل"
    expect(compiled.textContent).toContain('للعطور ومستحضرات التجميل');

    // Large perfume image must be completely removed from login page
    const perfumeImg = compiled.querySelector('img[alt*="عطر"]');
    expect(perfumeImg).toBeNull();

    // Right login card section (order-2 on mobile, order-1 on desktop)
    const loginSection = compiled.querySelector('section[aria-label="نموذج تسجيل الدخول"]');
    expect(loginSection).toBeTruthy();
    expect(loginSection?.classList.contains('lg:order-1')).toBeTrue();

    // Left brand identity section (order-1 on mobile, order-2 on desktop)
    const brandSection = compiled.querySelector('section[aria-label="الهوية البصرية لمتجر يونس"]');
    expect(brandSection).toBeTruthy();
    expect(brandSection?.classList.contains('lg:order-2')).toBeTrue();

    // Golden lock badge on login card
    const lockBadge = compiled.querySelector('div.w-14.h-14 svg');
    expect(lockBadge).toBeTruthy();

    // Login heading on card
    const loginHeading = compiled.querySelector('h2');
    expect(loginHeading?.textContent?.trim()).toContain('تسجيل الدخول إلى النظام');
  });
});
