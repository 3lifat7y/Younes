import { Component, inject, signal, OnInit, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { LockService } from '../../core/services/lock.service';
import { SessionRestorationService } from '../../core/services/session-restoration.service';
import { ToastService } from '../../core/services/toast.service';
import { TouchKeypadComponent } from '../../shared/components/touch-keypad/touch-keypad.component';
import { ButtonComponent } from '../../shared/components/button/button.component';

/**
 * System PIN Login & Terminal Unlock Component
 * Full-page authentication interface with luxury dark cosmetic branding (Deep Plum #100B18).
 * Strictly implements the single Shared System PIN model (DEC-12) and session restoration (DEC-13).
 * Reference: Implementation-Plans/Frontend/06-AUTHENTICATION/SCREENS/SYSTEM-PIN-LOGIN-SCREEN.md
 */
@Component({
  selector: 'app-system-pin-login',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    TouchKeypadComponent,
    ButtonComponent
  ],
  template: `
    <div class="min-h-screen w-full bg-[#100B18] flex items-center justify-center p-4 md:p-6 select-none relative overflow-hidden" dir="rtl">
      <!-- Ambient Luxury Glow -->
      <div class="absolute w-[500px] h-[500px] rounded-full bg-gradient-to-tr from-[#30213D]/40 to-[#F2BE45]/10 blur-3xl pointer-events-none"></div>

      <div class="relative w-full max-w-md rounded-2xl bg-[#30213D] border border-[#453157] text-[#F4EFF8] shadow-2xl p-6 md:p-8 z-10 backdrop-blur-md">
        <!-- Conditional Lock Status Banner (DEC-13) -->
        @if (isLocked() || lockParam) {
          <div class="mb-5 p-3.5 rounded-xl bg-[#78350F]/40 border border-[#D99B32] text-xs flex items-start gap-3 animate-fade-in">
            <span class="text-base text-[#F2BE45]">🔒</span>
            <div>
              <p class="font-bold text-[#FCD34D]">
                {{ isAutoLock() ? 'تم قفل نقطة البيع تلقائياً لعدم النشاط (10 دقائق)' : 'تم قفل نقطة البيع يدوياً (Ctrl + L)' }}
              </p>
              @if (lockedAtTime()) {
                <p class="text-[11px] text-[#B9AFC2] mt-0.5">
                  وقت القفل: {{ lockedAtTime() }} (بتوقيت القاهرة)
                </p>
              }
            </div>
          </div>
        }

        <!-- Store Brand Header -->
        <div class="text-center mb-6">
          <div class="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-[#F2BE45] to-[#D99B32] p-0.5 flex items-center justify-center shadow-[0_0_20px_rgba(242,190,69,0.3)] mb-3">
            <div class="w-full h-full bg-[#1C1426] rounded-[14px] flex items-center justify-center text-[#F2BE45]">
              <svg class="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
              </svg>
            </div>
          </div>
          <h1 class="text-lg md:text-xl font-bold text-[#F4EFF8] tracking-wide">
            يونس للعطور ومستحضرات التجميل
          </h1>
          <p class="text-xs text-[#D99B32] font-medium tracking-widest uppercase mt-0.5">
            تسجيل الدخول إلى نقطة البيع
          </p>
          <p class="text-xs text-[#B9AFC2] mt-1.5">
            أدخل رمز PIN المشترك (6 إلى 8 أرقام) لبدء العمل
          </p>
        </div>

        <!-- Masked PIN Indicators Container with Shake Animation -->
        <div
          [class.animate-shake]="shakeError()"
          class="flex flex-col items-center justify-center mb-6"
        >
          <div class="flex items-center gap-3 p-3 rounded-xl bg-[#1C1426] border border-[#453157] shadow-inner">
            <!-- 6 to 8 PIN Dots / Digits Display -->
            <div class="flex items-center gap-2.5 px-3">
              @for (slot of pinSlots; track $index) {
                @if (showPlainPin()) {
                  <span class="w-6 h-6 flex items-center justify-center font-mono font-bold text-sm text-[#F2BE45]">
                    {{ getDigitAt($index) || '—' }}
                  </span>
                } @else {
                  <div
                    [ngClass]="[
                      'w-4 h-4 rounded-full transition-all duration-150',
                      isSlotFilled($index)
                        ? 'bg-[#F2BE45] shadow-[0_0_10px_#F2BE45] scale-110'
                        : 'border border-[#453157] bg-[#30213D]/60'
                    ]"
                  ></div>
                }
              }
            </div>

            <!-- Show / Hide PIN Toggle Icon -->
            <button
              type="button"
              (click)="toggleShowPin()"
              class="text-[#B9AFC2] hover:text-[#F2BE45] p-1.5 rounded-lg transition-colors focus:outline-none"
              title="إظهار / إخفاء الرمز"
            >
              @if (showPlainPin()) {
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" />
                </svg>
              } @else {
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
              }
            </button>
          </div>

          <!-- Error Alert Banner -->
          @if (errorMessage()) {
            <p class="text-xs text-[#EF4444] mt-2.5 font-medium animate-fade-in flex items-center gap-1.5">
              <span>⚠️</span>
              <span>{{ errorMessage() }}</span>
            </p>
          }

          <!-- Rate Limit Cooldown Notice (HTTP 429) -->
          @if (cooldownSeconds() > 0) {
            <p class="text-xs text-[#F59E0B] mt-2 font-medium">
              يرجى الانتظار {{ cooldownSeconds() }} ثانية قبل المحاولة مجدداً...
            </p>
          }
        </div>

        <!-- Touch Numeric Keypad -->
        <div class="mb-5">
          <app-touch-keypad (keyPress)="handleKeypadInput($event)" />
        </div>

        <!-- Primary Action Submit Button -->
        <app-button
          variant="primary"
          size="lg"
          [disabled]="isLoading() || pinValue.length < 6 || cooldownSeconds() > 0"
          [loading]="isLoading()"
          (btnClick)="submitPinLogin()"
          class="w-full"
        >
          <span class="text-base font-bold">دخول النظام (Enter)</span>
        </app-button>

        <!-- Footer Security Invariant Note -->
        <div class="mt-4 text-center">
          <p class="text-[11px] text-[#B9AFC2]">
            نظام تشغيلي آمن • صلاحيات كاملة للإدارة (Admin)
          </p>
        </div>
      </div>
    </div>
  `
})
export class SystemPinLoginComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);
  private readonly lockService = inject(LockService);
  private readonly restoration = inject(SessionRestorationService);
  private readonly toastService = inject(ToastService);

  readonly loginForm: FormGroup = this.fb.group({
    pin: ['', [Validators.required, Validators.pattern(/^[0-9]{6,8}$/)]]
  });

  readonly pinSlots: number[] = [0, 1, 2, 3, 4, 5];
  readonly showPlainPin = signal<boolean>(false);
  readonly isLoading = signal<boolean>(false);
  readonly shakeError = signal<boolean>(false);
  readonly errorMessage = signal<string>('');
  readonly cooldownSeconds = signal<number>(0);

  lockParam: string | null = null;
  private cooldownTimer: number | null = null;

  ngOnInit(): void {
    // If already authenticated and not locked, redirect immediately to dashboard or returnUrl
    if (this.authService.isAuthenticated() && !this.lockService.isLocked()) {
      this.redirectAfterLogin();
      return;
    }

    this.lockParam = this.route.snapshot.queryParamMap.get('locked');
  }

  get pinValue(): string {
    return this.loginForm.get('pin')?.value || '';
  }

  isLocked(): boolean {
    return this.lockService.isLocked();
  }

  isAutoLock(): boolean {
    return this.lockService.lockReason() === 'AutoLock' || this.lockParam === 'auto';
  }

  lockedAtTime(): string | null {
    return this.lockService.lockedAtCairo();
  }

  isSlotFilled(index: number): boolean {
    return index < this.pinValue.length;
  }

  getDigitAt(index: number): string {
    return this.pinValue.charAt(index);
  }

  toggleShowPin(): void {
    this.showPlainPin.update(show => !show);
  }

  @HostListener('document:keydown', ['$event'])
  handlePhysicalKeyboard(event: KeyboardEvent): void {
    // Digits 0-9
    if (/^[0-9]$/.test(event.key)) {
      this.appendDigit(event.key);
    } else if (event.key === 'Backspace') {
      this.removeDigit();
    } else if (event.key === 'Escape') {
      this.clearPin();
    } else if (event.key === 'Enter') {
      if (this.pinValue.length >= 6 && !this.isLoading() && this.cooldownSeconds() === 0) {
        this.submitPinLogin();
      }
    }
  }

  handleKeypadInput(key: string): void {
    if (key === 'CLEAR') {
      this.clearPin();
    } else if (key === 'BACKSPACE') {
      this.removeDigit();
    } else if (/^[0-9]$/.test(key)) {
      this.appendDigit(key);
    }
  }

  appendDigit(digit: string): void {
    if (this.pinValue.length < 8 && this.cooldownSeconds() === 0) {
      this.clearError();
      const next = this.pinValue + digit;
      this.loginForm.get('pin')?.setValue(next);

      // Auto-expand dots if entered digits exceed default 6
      if (next.length > 6 && this.pinSlots.length < next.length) {
        this.pinSlots.push(next.length - 1);
      }
    }
  }

  removeDigit(): void {
    this.clearError();
    const current = this.pinValue;
    if (current.length > 0) {
      const next = current.slice(0, -1);
      this.loginForm.get('pin')?.setValue(next);
      if (next.length <= 6 && this.pinSlots.length > 6) {
        this.pinSlots.splice(6);
      }
    }
  }

  clearPin(): void {
    this.clearError();
    this.resetPinField();
  }

  resetPinField(): void {
    this.loginForm.get('pin')?.setValue('');
    this.pinSlots.splice(6);
  }

  clearError(): void {
    this.errorMessage.set('');
    this.shakeError.set(false);
  }

  submitPinLogin(): void {
    if (this.pinValue.length < 6) {
      this.triggerErrorAnimation('يجب أن يتكون رمز PIN من 6 إلى 8 أرقام.');
      return;
    }

    this.isLoading.set(true);
    this.clearError();

    this.authService.loginWithPin(this.pinValue).subscribe({
      next: (response) => {
        this.isLoading.set(false);
        this.lockService.unlockTerminal();
        this.toastService.showSuccess('تم تسجيل الدخول بنجاح — مرحباً بك في نقطة البيع');
        this.redirectAfterLogin();
      },
      error: (error) => {
        this.isLoading.set(false);
        this.handleLoginError(error);
      }
    });
  }

  private handleLoginError(error: any): void {
    const status = error.status;

    if (status === 401) {
      this.resetPinField();
      this.triggerErrorAnimation('رمز PIN غير صحيح. يرجى إعادة المحاولة.');
    } else if (status === 429) {
      this.triggerErrorAnimation('تم تجاوز عدد المحاولات المسموح بها مؤقتاً.');
      this.startCooldown(30);
    } else if (status === 400) {
      const detail = error.parsedError?.detail || 'يجب أن يتكون رمز PIN من 6 إلى 8 أرقام رقمية فقط.';
      this.triggerErrorAnimation(detail);
    } else {
      const msg = error.parsedError?.detail || 'تعذر التحقق من رمز PIN. يرجى التأكد من اتصال السيرفر.';
      this.triggerErrorAnimation(msg);
    }
  }

  private triggerErrorAnimation(msg: string): void {
    this.errorMessage.set(msg);
    this.shakeError.set(true);
    setTimeout(() => {
      this.shakeError.set(false);
    }, 450);
  }

  private startCooldown(seconds: number): void {
    this.cooldownSeconds.set(seconds);
    if (this.cooldownTimer !== null) {
      clearInterval(this.cooldownTimer);
    }
    this.cooldownTimer = window.setInterval(() => {
      const current = this.cooldownSeconds();
      if (current <= 1) {
        clearInterval(this.cooldownTimer!);
        this.cooldownTimer = null;
        this.cooldownSeconds.set(0);
      } else {
        this.cooldownSeconds.set(current - 1);
      }
    }, 1000);
  }

  private redirectAfterLogin(): void {
    // 1. Inspect SessionRestorationService snapshot
    const snapshot = this.restoration.getSnapshot();
    const queryReturnUrl = this.route.snapshot.queryParamMap.get('returnUrl');

    const destination = snapshot?.previousRoute || queryReturnUrl || '/dashboard';

    // Clear snapshot after consuming
    this.restoration.clearSnapshot();

    this.router.navigateByUrl(destination);
  }
}
