import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { LockService } from '../../core/services/lock.service';
import { SessionRestorationService } from '../../core/services/session-restoration.service';
import { ToastService } from '../../core/services/toast.service';

/**
 * System PIN Login & Terminal Unlock Component
 * Premium split-screen layout matching Younes Perfumes & Cosmetics reference design.
 * Left: Brand identity ("يونس"), subtitle ("مستحضرات التجميل"), and floating luxury perfume flacon showcase.
 * Right: Balanced Dark Purple login card with Golden Lock badge, single PIN input, and Golden submit button.
 * Preserves all authentication logic, physical keyboard input, native mobile numeric keyboard, and session restoration.
 * Reference: Reference Design & Implementation-Plans/Frontend/03-SHARED-SYSTEM-PIN-AUTHENTICATION
 */
@Component({
  selector: 'app-system-pin-login',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule
  ],
  template: `
    <div class="min-h-screen w-full bg-[#100B18] text-[#F4EFF8] flex flex-col lg:flex-row relative overflow-y-auto lg:overflow-hidden touch-scroll hide-scrollbar select-none" dir="rtl">
      <!-- Background Decorative Sweeping Golden Ribbons (Reference Design) -->
      <!-- Top-Left Golden Ribbon -->
      <svg class="absolute top-0 left-0 w-72 h-72 md:w-[480px] md:h-[480px] pointer-events-none opacity-40 select-none z-0" viewBox="0 0 500 500" fill="none">
        <defs>
          <linearGradient id="goldRibbonTop" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#F2BE45" stop-opacity="0.75" />
            <stop offset="60%" stop-color="#D99B32" stop-opacity="0.3" />
            <stop offset="100%" stop-color="#100B18" stop-opacity="0" />
          </linearGradient>
        </defs>
        <path d="M-60,220 C80,240 180,140 160,-20 C140,-120 240,-60 280,0 C320,60 180,260 -60,320 Z" fill="url(#goldRibbonTop)" />
        <path d="M-30,170 C100,190 150,90 130,-10" stroke="#F2BE45" stroke-width="2" stroke-linecap="round" opacity="0.6" />
      </svg>

      <!-- Bottom-Right Golden Ribbon -->
      <svg class="absolute bottom-0 right-0 w-72 h-72 md:w-[450px] md:h-[450px] pointer-events-none opacity-30 select-none z-0" viewBox="0 0 500 500" fill="none">
        <defs>
          <linearGradient id="goldRibbonBottom" x1="100%" y1="100%" x2="0%" y2="0%">
            <stop offset="0%" stop-color="#F2BE45" stop-opacity="0.7" />
            <stop offset="50%" stop-color="#D99B32" stop-opacity="0.25" />
            <stop offset="100%" stop-color="#100B18" stop-opacity="0" />
          </linearGradient>
        </defs>
        <path d="M550,280 C400,260 310,360 330,520 C350,600 240,540 210,480 C180,420 300,240 550,180 Z" fill="url(#goldRibbonBottom)" />
        <path d="M520,320 C380,300 330,400 350,500" stroke="#F2BE45" stroke-width="2" stroke-linecap="round" opacity="0.5" />
      </svg>

      <!-- Ambient Purple & Gold Radial Glows -->
      <div class="absolute top-1/4 left-1/4 w-96 h-96 rounded-full bg-[#30213D]/40 blur-3xl pointer-events-none -z-10"></div>
      <div class="absolute bottom-1/4 right-1/4 w-96 h-96 rounded-full bg-[#78350F]/20 blur-3xl pointer-events-none -z-10"></div>

      <!-- ========================================================================= -->
      <!-- LEFT SECTION (50%): Brand Identity & Perfume Showcase                    -->
      <!-- ========================================================================= -->
      <div class="w-full lg:w-1/2 flex flex-col justify-center items-center px-4 sm:px-6 py-6 sm:py-10 lg:py-16 relative z-10 text-center">
        <!-- Top: Arabic Brand Name "يونس" & Subtitle -->
        <div class="mb-4 lg:mb-6">
          <!-- Minimalist Golden Perfume Sprayer Icon -->
          <div class="flex items-center justify-center mb-2">
            <div class="relative">
              <svg class="w-9 h-9 text-[#F2BE45] drop-shadow-[0_0_8px_rgba(242,190,69,0.5)]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
              </svg>
              <!-- Fine Perfume Mist Spray Dots -->
              <span class="absolute -top-1 -left-2 w-1.5 h-1.5 rounded-full bg-[#F2BE45] opacity-75 animate-ping"></span>
              <span class="absolute -top-2 left-1 w-1 h-1 rounded-full bg-[#FFF2CC] opacity-90"></span>
            </div>
          </div>

          <!-- Bold, Elegant Arabic Typography "يونس" with Golden Gradient -->
          <h1 class="text-5xl sm:text-6xl lg:text-7xl font-black tracking-wide bg-gradient-to-b from-[#FFF5D6] via-[#F2BE45] to-[#D99B32] bg-clip-text text-transparent drop-shadow-[0_4px_18px_rgba(242,190,69,0.35)] font-['Amiri','Cairo',serif] leading-tight select-none">
            يونس
          </h1>

          <!-- Subtitle: "مستحضرات التجميل" with Decorative Golden Lines -->
          <div class="flex items-center justify-center gap-3 mt-1.5 sm:mt-2">
            <span class="w-8 sm:w-14 h-px bg-gradient-to-r from-transparent to-[#F2BE45]/80"></span>
            <span class="text-sm sm:text-base font-semibold text-[#F4EFF8] tracking-widest font-['Cairo',sans-serif] select-none">
              مستحضرات التجميل
            </span>
            <span class="w-8 sm:w-14 h-px bg-gradient-to-l from-transparent to-[#F2BE45]/80"></span>
          </div>
        </div>

        <!-- Lower: Luxury Perfume Showcase on Pedestal with Floating Animation -->
        <div class="relative w-full max-w-[240px] sm:max-w-[340px] lg:max-w-[460px] flex items-center justify-center perfume-float-container">
          <!-- Subtle Glowing Golden & Purple Radial Light Aura Behind Flacon -->
          <div class="absolute w-64 h-64 sm:w-80 sm:h-80 rounded-full bg-gradient-to-tr from-[#78350F]/25 via-[#F2BE45]/15 to-[#453157]/30 blur-2xl pointer-events-none -z-10 shimmer-glow"></div>

          <!-- Perfume Flacon Image Asset -->
          <div class="relative w-full overflow-hidden rounded-2xl">
            <img
              src="assets/images/perfume-showcase.png"
              alt="عطر يونس الفاخر"
              class="w-full h-auto object-contain select-none pointer-events-none drop-shadow-[0_16px_32px_rgba(0,0,0,0.7)]"
            />
          </div>

          <!-- Subtle Twinkling Golden Sparkle Particles -->
          <div class="sparkle-particle sparkle-1" aria-hidden="true">✦</div>
          <div class="sparkle-particle sparkle-2" aria-hidden="true">✦</div>
          <div class="sparkle-particle sparkle-3" aria-hidden="true">✦</div>
          <div class="sparkle-particle sparkle-4" aria-hidden="true">✦</div>
        </div>
      </div>

      <!-- ========================================================================= -->
      <!-- RIGHT SECTION (50%): PIN Login Card                                       -->
      <!-- ========================================================================= -->
      <div class="w-full lg:w-1/2 flex items-center justify-center px-4 py-8 sm:px-8 lg:py-16 relative z-10">
        <div class="w-full max-w-md bg-[#1C1426]/90 border border-[#453157]/60 shadow-[0_20px_50px_rgba(0,0,0,0.65)] rounded-3xl p-6 sm:p-8 md:p-10 backdrop-blur-md relative">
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

          <!-- Golden Lock Icon in Rounded Square Badge -->
          <div class="w-14 h-14 mx-auto rounded-2xl bg-[#281A38] border border-[#F2BE45]/60 flex items-center justify-center shadow-[0_0_16px_rgba(242,190,69,0.25)] mb-4">
            <svg class="w-6 h-6 text-[#F2BE45]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          </div>

          <!-- Card Header Text -->
          <div class="text-center mb-6">
            <h2 class="text-xl sm:text-2xl font-bold text-[#F4EFF8] tracking-wide font-['Cairo',sans-serif]">
              تسجيل الدخول إلى النظام
            </h2>
            <p class="text-xs sm:text-sm text-[#B9AFC2] mt-1.5 leading-relaxed font-['Cairo',sans-serif]">
              أدخل رمز PIN المشترك (6 إلى 8 أرقام) للوصول إلى النظام
            </p>
          </div>

          <!-- PIN Login Form -->
          <form
            [formGroup]="loginForm"
            (ngSubmit)="onFormSubmit($event)"
            [class.animate-shake]="shakeError()"
            class="space-y-4"
          >
            <!-- Single PIN Input Field -->
            <div>
              <label for="pinInput" class="block text-xs font-semibold text-[#F2BE45] mb-2 text-right font-['Cairo',sans-serif]">
                رمز PIN المشترك <span class="text-[#EF4444]">*</span>
              </label>

              <div class="relative flex items-center">
                <!-- Single PIN Input: English numerals 0-9, centered, password/text toggle -->
                <input
                  id="pinInput"
                  formControlName="pin"
                  [type]="showPlainPin() ? 'text' : 'password'"
                  inputmode="numeric"
                  pattern="[0-9]*"
                  autocomplete="current-password"
                  maxlength="8"
                  (keydown)="onKeydown($event)"
                  placeholder="••••••"
                  dir="ltr"
                  class="w-full px-12 py-3.5 bg-[#120B1A] border rounded-xl text-[#F4EFF8] font-mono tracking-widest text-center text-xl placeholder-[#B9AFC2]/30 transition-all focus:outline-none"
                  [ngClass]="{
                    'border-[#EF4444] focus:border-[#EF4444] focus:ring-1 focus:ring-[#EF4444]': hasValidationError() || errorMessage(),
                    'border-[#453157] focus:border-[#F2BE45] focus:ring-1 focus:ring-[#F2BE45]': !hasValidationError() && !errorMessage()
                  }"
                />

                <!-- Right Side: Lock Icon Indicator -->
                <div class="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#D99B32] pointer-events-none">
                  <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>
                </div>

                <!-- Left Side: Show/Hide PIN Control -->
                <button
                  type="button"
                  (click)="toggleShowPin()"
                  class="absolute left-3 top-1/2 -translate-y-1/2 text-[#B9AFC2] hover:text-[#F2BE45] p-1.5 rounded-lg transition-colors focus:outline-none"
                  title="إظهار / إخفاء الرمز"
                  aria-label="إظهار أو إخفاء رمز PIN"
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

              <!-- Error Message: Validation or Authentication Feedback Directly Below Input -->
              @if (errorMessage()) {
                <p class="text-xs text-[#EF4444] mt-2 font-medium animate-fade-in flex items-center justify-center gap-1.5 text-center font-['Cairo',sans-serif]">
                  <span class="text-sm">⚠️</span>
                  <span>{{ errorMessage() }}</span>
                </p>
              } @else if (hasValidationError()) {
                <p class="text-xs text-[#EF4444] mt-2 font-medium animate-fade-in flex items-center justify-center gap-1.5 text-center font-['Cairo',sans-serif]">
                  <span class="text-sm">⚠️</span>
                  <span>يجب أن يتكون رمز PIN من 6 إلى 8 أرقام رقمية فقط.</span>
                </p>
              }

              <!-- Rate Limit Cooldown Notice (HTTP 429) -->
              @if (cooldownSeconds() > 0) {
                <p class="text-xs text-[#F59E0B] mt-2 font-medium flex items-center justify-center gap-1.5 text-center font-['Cairo',sans-serif]">
                  <span>⏳</span>
                  <span>تم تجاوز عدد المحاولات. يرجى الانتظار {{ cooldownSeconds() }} ثانية...</span>
                </p>
              }
            </div>

            <!-- Prominent Golden Submit Button -->
            <button
              type="submit"
              [disabled]="loginForm.invalid || isLoading() || cooldownSeconds() > 0"
              class="w-full mt-6 py-3.5 px-6 rounded-xl font-bold text-sm sm:text-base text-[#1C1426] bg-gradient-to-r from-[#F2BE45] via-[#EAB308] to-[#D99B32] hover:brightness-105 active:scale-[0.99] transition-all duration-150 shadow-lg shadow-[#F2BE45]/20 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none focus:outline-none focus:ring-2 focus:ring-[#F2BE45] font-['Cairo',sans-serif]"
            >
              @if (isLoading()) {
                <svg class="animate-spin w-5 h-5 text-[#1C1426]" fill="none" viewBox="0 0 24 24">
                  <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                  <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                <span>جاري التحقق...</span>
              } @else {
                <span>دخول النظام (Enter)</span>
              }
            </button>
          </form>
        </div>
      </div>
    </div>
  `,
  styles: [`
    @keyframes gentleFloat {
      0%, 100% {
        transform: translateY(0px) rotate(0deg);
      }
      50% {
        transform: translateY(-8px) rotate(0.3deg);
      }
    }

    @keyframes sparkleDrift {
      0%, 100% {
        opacity: 0.2;
        transform: scale(0.8) translate(0, 0);
      }
      50% {
        opacity: 0.95;
        transform: scale(1.25) translate(-3px, -5px);
      }
    }

    @keyframes lightShimmer {
      0%, 100% {
        opacity: 0.35;
        transform: scale(0.98);
      }
      50% {
        opacity: 0.7;
        transform: scale(1.02);
      }
    }

    .perfume-float-container {
      animation: gentleFloat 5.5s ease-in-out infinite;
    }

    .shimmer-glow {
      animation: lightShimmer 4s ease-in-out infinite;
    }

    .sparkle-particle {
      position: absolute;
      color: #F2BE45;
      pointer-events: none;
      user-select: none;
      animation: sparkleDrift 3.5s ease-in-out infinite;
      text-shadow: 0 0 8px rgba(242, 190, 69, 0.8);
    }

    .sparkle-1 {
      top: 15%;
      left: 18%;
      font-size: 14px;
      animation-delay: 0s;
    }

    .sparkle-2 {
      top: 35%;
      right: 15%;
      font-size: 10px;
      animation-delay: 1.2s;
    }

    .sparkle-3 {
      bottom: 25%;
      left: 20%;
      font-size: 12px;
      animation-delay: 2.1s;
    }

    .sparkle-4 {
      bottom: 40%;
      right: 22%;
      font-size: 16px;
      animation-delay: 0.7s;
    }

    @media (prefers-reduced-motion: reduce) {
      .perfume-float-container,
      .shimmer-glow,
      .sparkle-particle {
        animation: none !important;
      }
    }
  `]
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

  hasValidationError(): boolean {
    const control = this.loginForm.get('pin');
    return !!(control && control.invalid && (control.dirty || control.touched));
  }

  toggleShowPin(): void {
    this.showPlainPin.update(show => !show);
  }

  onKeydown(event: KeyboardEvent): void {
    this.clearError();

    // Allow navigation and editing control keys
    const allowedNavigationKeys = [
      'Backspace',
      'Delete',
      'ArrowLeft',
      'ArrowRight',
      'Tab',
      'Home',
      'End'
    ];

    if (allowedNavigationKeys.includes(event.key)) {
      return;
    }

    // Enter key submits form only if valid
    if (event.key === 'Enter') {
      if (this.loginForm.valid && !this.isLoading() && this.cooldownSeconds() === 0) {
        // Let form submission handle it
        return;
      }
      event.preventDefault();
      if (this.loginForm.invalid) {
        this.loginForm.markAllAsTouched();
        this.triggerErrorAnimation('يجب أن يتكون رمز PIN من 6 إلى 8 أرقام.');
      }
      return;
    }

    // Escape clears PIN
    if (event.key === 'Escape') {
      event.preventDefault();
      this.clearPin();
      return;
    }

    // Block non-numeric characters (desktop physical keyboard safeguard)
    if (!/^[0-9]$/.test(event.key)) {
      event.preventDefault();
    }
  }

  onFormSubmit(event: Event): void {
    event.preventDefault();

    if (this.loginForm.invalid || this.isLoading() || this.cooldownSeconds() > 0) {
      this.loginForm.markAllAsTouched();
      if (this.pinValue.length < 6) {
        this.triggerErrorAnimation('يجب أن يتكون رمز PIN من 6 إلى 8 أرقام.');
      }
      return;
    }

    this.submitPinLogin();
  }

  clearPin(): void {
    this.clearError();
    this.loginForm.get('pin')?.setValue('');
  }

  clearError(): void {
    this.errorMessage.set('');
    this.shakeError.set(false);
  }

  submitPinLogin(): void {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      this.triggerErrorAnimation('يجب أن يتكون رمز PIN من 6 إلى 8 أرقام.');
      return;
    }

    const pin = this.pinValue.trim();
    this.isLoading.set(true);
    this.clearError();

    this.authService.loginWithPin(pin).subscribe({
      next: () => {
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
      this.clearPin();
      this.triggerErrorAnimation('رمز PIN غير صحيح. يرجى إعادة المحاولة.');
    } else if (status === 429) {
      this.triggerErrorAnimation('تم تجاوز عدد المحاولات المسموح بها مؤقتاً.');
      this.startCooldown(30);
    } else if (status === 400) {
      const detail = error.parsedError?.detail || error.error?.detail || 'يجب أن يتكون رمز PIN من 6 إلى 8 أرقام رقمية فقط.';
      this.triggerErrorAnimation(detail);
    } else {
      const msg = error.parsedError?.detail || error.error?.detail || 'تعذر التحقق من رمز PIN. يرجى التأكد من اتصال السيرفر.';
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
    // Inspect SessionRestorationService snapshot
    const snapshot = this.restoration.getSnapshot();
    const queryReturnUrl = this.route.snapshot.queryParamMap.get('returnUrl');

    const destination = snapshot?.previousRoute || queryReturnUrl || '/dashboard';

    // Clear snapshot after consuming
    this.restoration.clearSnapshot();

    this.router.navigateByUrl(destination);
  }
}
