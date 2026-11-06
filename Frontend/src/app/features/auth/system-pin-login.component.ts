import { Component, inject, signal, OnInit, NgZone, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { LockService } from '../../core/services/lock.service';
import { SessionRestorationService } from '../../core/services/session-restoration.service';
import { ToastService } from '../../core/services/toast.service';
import { InactivityLockService } from '../../core/services/inactivity-lock.service';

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
      <!-- Ambient Background Lighting & Subtle Decorative Geometry -->
      <!-- Top-Right Ambient Golden Radial Glow -->
      <div class="absolute -top-24 -right-24 w-96 h-96 sm:w-[500px] sm:h-[500px] rounded-full bg-gradient-to-br from-[#F2BE45]/10 via-[#30213D]/20 to-transparent blur-3xl pointer-events-none -z-10"></div>

      <!-- Bottom-Left Ambient Purple Glow -->
      <div class="absolute -bottom-24 -left-24 w-96 h-96 sm:w-[500px] sm:h-[500px] rounded-full bg-gradient-to-tr from-[#30213D]/30 via-[#1C1426]/40 to-transparent blur-3xl pointer-events-none -z-10"></div>

      <!-- Center Ambient Glow -->
      <div class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-[#30213D]/15 blur-3xl pointer-events-none -z-10"></div>

      <!-- Subtle Fine Golden Decorative Background Ribbons -->
      <svg class="absolute top-0 right-0 w-80 h-80 md:w-[520px] md:h-[520px] pointer-events-none opacity-30 select-none -z-10" viewBox="0 0 500 500" fill="none">
        <path d="M520,-20 C380,80 320,240 380,380 C410,450 360,520 280,480" stroke="url(#goldStrokeRight)" stroke-width="1.5" stroke-dasharray="4 6" opacity="0.4" />
        <path d="M550,20 C400,110 350,270 410,410" stroke="#F2BE45" stroke-width="1.2" opacity="0.3" />
        <defs>
          <linearGradient id="goldStrokeRight" x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#F2BE45" stop-opacity="0.6" />
            <stop offset="100%" stop-color="#D99B32" stop-opacity="0.05" />
          </linearGradient>
        </defs>
      </svg>

      <svg class="absolute bottom-0 left-0 w-80 h-80 md:w-[480px] md:h-[480px] pointer-events-none opacity-25 select-none -z-10" viewBox="0 0 500 500" fill="none">
        <path d="M-20,520 C120,420 180,260 120,120 C90,50 140,-20 220,20" stroke="url(#goldStrokeLeft)" stroke-width="1.5" stroke-dasharray="4 6" opacity="0.35" />
        <defs>
          <linearGradient id="goldStrokeLeft" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="#F2BE45" stop-opacity="0.5" />
            <stop offset="100%" stop-color="#D99B32" stop-opacity="0.05" />
          </linearGradient>
        </defs>
      </svg>

      <!-- ========================================================================= -->
      <!-- RIGHT SECTION: PIN Login Form Card (order-2 on mobile, order-1 on desktop) -->
      <!-- In RTL: order-1 renders on the RIGHT!                                     -->
      <!-- ========================================================================= -->
      <section
        aria-label="نموذج تسجيل الدخول"
        class="order-2 lg:order-1 w-full lg:w-1/2 flex items-center justify-center px-4 py-8 sm:px-8 lg:py-16 relative z-10"
      >
        <div class="w-full max-w-md bg-[#1C1426]/95 border border-[#453157] shadow-[0_20px_50px_rgba(0,0,0,0.65)] rounded-3xl p-6 sm:p-8 md:p-10 backdrop-blur-md relative transition-all">
          <!-- Conditional Lock Status Banner (DEC-13) -->
          @if (isLocked() || lockParam) {
            <div class="mb-5 p-3.5 rounded-xl bg-[#78350F]/40 border border-[#D99B32] text-xs flex items-start gap-3 animate-fade-in">
              <span class="text-base text-[#F2BE45]">🔒</span>
              <div>
                <p class="font-bold text-[#FCD34D]">
                  {{ isAutoLock() ? 'تم قفل نقطة البيع تلقائياً لعدم النشاط' : 'تم قفل نقطة البيع يدوياً (Ctrl + L)' }}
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
            <h2 class="text-xl sm:text-2xl font-bold text-[#F4EFF8] tracking-wide font-sans">
              تسجيل الدخول إلى النظام
            </h2>
            <p class="text-xs sm:text-sm text-[#B9AFC2] mt-1.5 leading-relaxed font-sans">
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
              <label for="pinInput" class="block text-xs font-semibold text-[#F2BE45] mb-2 text-right font-sans">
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
                <p class="text-xs text-[#EF4444] mt-2 font-medium animate-fade-in flex items-center justify-center gap-1.5 text-center font-sans">
                  <span class="text-sm">⚠️</span>
                  <span>{{ errorMessage() }}</span>
                </p>
              } @else if (hasValidationError()) {
                <p class="text-xs text-[#EF4444] mt-2 font-medium animate-fade-in flex items-center justify-center gap-1.5 text-center font-sans">
                  <span class="text-sm">⚠️</span>
                  <span>يجب أن يتكون رمز PIN من 6 إلى 8 أرقام رقمية فقط.</span>
                </p>
              }

              <!-- Rate Limit Cooldown Notice (HTTP 429) -->
              @if (cooldownSeconds() > 0) {
                <p class="text-xs text-[#F59E0B] mt-2 font-medium flex items-center justify-center gap-1.5 text-center font-sans">
                  <span>⏳</span>
                  <span>تم تجاوز عدد المحاولات. يرجى الانتظار {{ cooldownSeconds() }} ثانية...</span>
                </p>
              }
            </div>

            <!-- Prominent Golden Submit Button -->
            <button
              type="submit"
              [disabled]="loginForm.invalid || isLoading() || cooldownSeconds() > 0"
              class="w-full mt-6 py-3.5 px-6 rounded-xl font-bold text-sm sm:text-base text-[#1C1426] bg-gradient-to-r from-[#F2BE45] via-[#EAB308] to-[#D99B32] hover:brightness-105 active:scale-[0.99] transition-all duration-150 shadow-lg shadow-[#F2BE45]/20 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none focus:outline-none focus:ring-2 focus:ring-[#F2BE45] font-sans"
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
      </section>

      <!-- ========================================================================= -->
      <!-- LEFT SECTION: Pure Arabic Brand Showcase (order-1 on mobile, order-2 on desktop) -->
      <!-- In RTL: order-2 renders on the LEFT!                                      -->
      <!-- No perfume image! Centerpiece: "يُونُس" with Tashkeel and elegant diacritics -->
      <!-- ========================================================================= -->
      <!-- ========================================================================= -->
      <!-- LEFT SECTION: Pure Arabic Brand Showcase (order-1 on mobile, order-2 on desktop) -->
      <!-- In RTL: order-2 renders on the LEFT!                                      -->
      <!-- Features: Official Unified Logo + Animated Concentric Golden Astronomical Rings -->
      <!-- ========================================================================= -->
      <section
        aria-label="الهوية البصرية لمتجر يونس"
        class="order-1 lg:order-2 w-full lg:w-1/2 flex flex-col justify-center items-center px-4 sm:px-8 py-10 sm:py-14 lg:py-20 relative z-10 text-center overflow-hidden"
      >
        <!-- Centerpiece Brand Identity Container (Strictly centered decorative rings around Younes brand name) -->
        <div class="relative brand-centerpiece flex flex-col items-center justify-center max-w-lg w-full">
          <!-- Official Younes Application Brand Logo (Preserving original proportions, transparent background) -->
          <div class="mb-3 sm:mb-4 flex items-center justify-center relative">
            <div class="relative flex items-center justify-center">
              <div class="absolute inset-0 w-28 h-28 sm:w-36 sm:h-36 -translate-x-1/2 -translate-y-1/2 top-1/2 left-1/2 rounded-full bg-[#F2BE45]/12 blur-2xl pointer-events-none"></div>
              <img
                src="assets/images/younes-logo.png"
                alt="شعار يونس لنقاط البيع"
                width="144"
                height="132"
                class="w-24 h-auto sm:w-28 md:w-32 lg:w-36 max-w-full object-contain pointer-events-none select-none drop-shadow-[0_8px_24px_rgba(0,0,0,0.55)] transition-transform duration-300 hover:scale-105"
              />
            </div>
          </div>

          <!-- Master Arabic Typography: "يُونُس" with Diacritics/Tashkeel and Concentric Halo Rings Centered Directly on It -->
          <h1 class="brand-heading relative flex items-center justify-center text-6xl sm:text-7xl md:text-8xl lg:text-9xl font-black font-sans text-transparent bg-clip-text bg-gradient-to-b from-[#FFF7DE] via-[#F2BE45] to-[#D99B32] select-none py-2 px-4 overflow-visible leading-tight drop-shadow-[0_4px_24px_rgba(242,190,69,0.35)]">
            <!-- Concentric Golden Halo Rings (Strictly and geometrically centered around Younes brand name) -->
            <div
              aria-hidden="true"
              class="brand-halo-center-container absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[340px] h-[340px] sm:w-[460px] sm:h-[460px] lg:w-[560px] lg:h-[560px] pointer-events-none -z-10 flex items-center justify-center select-none"
            >
              <!-- Ambient Golden/Plum Radial Glow -->
              <div class="absolute w-64 h-64 sm:w-80 sm:h-80 lg:w-96 lg:h-96 rounded-full bg-gradient-to-tr from-[#30213D]/40 via-[#F2BE45]/10 to-transparent blur-3xl pointer-events-none brand-ambient-glow"></div>

              <!-- Outer Ring: Smooth clockwise rotation with elegant pause between cycles -->
              <div class="absolute inset-0 rounded-full brand-halo-outer">
                <svg class="w-full h-full" viewBox="0 0 560 560" fill="none">
                  <!-- Outer segmented/dashed golden circle -->
                  <circle
                    cx="280"
                    cy="280"
                    r="270"
                    stroke="url(#goldRingGradOuter)"
                    stroke-width="1.5"
                    stroke-dasharray="14 18"
                    opacity="0.32"
                  />
                  <!-- 4 Cardinal Micro-Gem Accent Nodes -->
                  <circle cx="280" cy="10" r="3.5" fill="#F2BE45" opacity="0.75" />
                  <circle cx="550" cy="280" r="3.5" fill="#F2BE45" opacity="0.75" />
                  <circle cx="280" cy="550" r="3.5" fill="#F2BE45" opacity="0.75" />
                  <circle cx="10" cy="280" r="3.5" fill="#F2BE45" opacity="0.75" />
                  <defs>
                    <linearGradient id="goldRingGradOuter" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stop-color="#F2BE45" stop-opacity="0.8" />
                      <stop offset="50%" stop-color="#D99B32" stop-opacity="0.25" />
                      <stop offset="100%" stop-color="#F2BE45" stop-opacity="0.8" />
                    </linearGradient>
                  </defs>
                </svg>
              </div>

              <!-- Inner Ring: Counter-clockwise rotation with staggered pause -->
              <div class="absolute w-[75%] h-[75%] rounded-full brand-halo-inner">
                <svg class="w-full h-full" viewBox="0 0 420 420" fill="none">
                  <!-- Inner fine golden circle with delicate arc accents -->
                  <circle
                    cx="210"
                    cy="210"
                    r="204"
                    stroke="url(#goldRingGradInner)"
                    stroke-width="1.2"
                    stroke-dasharray="8 12"
                    opacity="0.35"
                  />
                  <!-- 4 Diamond Accent Markers -->
                  <polygon points="210,3 213,6 210,9 207,6" fill="#F2BE45" opacity="0.8" />
                  <polygon points="417,210 414,213 411,210 414,207" fill="#F2BE45" opacity="0.8" />
                  <polygon points="210,417 213,414 210,411 207,414" fill="#F2BE45" opacity="0.8" />
                  <polygon points="3,210 6,213 9,210 6,207" fill="#F2BE45" opacity="0.8" />
                  <defs>
                    <linearGradient id="goldRingGradInner" x1="100%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stop-color="#D99B32" stop-opacity="0.75" />
                      <stop offset="50%" stop-color="#F2BE45" stop-opacity="0.2" />
                      <stop offset="100%" stop-color="#D99B32" stop-opacity="0.75" />
                    </linearGradient>
                  </defs>
                </svg>
              </div>

              <!-- Innermost Fine Orbit Ring with gentle ambient pulse -->
              <div class="absolute w-[52%] h-[52%] rounded-full border border-[#F2BE45]/15 pointer-events-none brand-halo-core"></div>
            </div>

            <!-- Younes Brand Title Text -->
            <span class="relative z-10 pointer-events-none select-none">يُونُس</span>
          </h1>

          <!-- Arabic Subtitle: "للعطور ومستحضرات التجميل" with Golden Accent Lines -->
          <div class="flex items-center justify-center gap-2.5 sm:gap-4 mt-2 sm:mt-4 lg:mt-5 w-full max-w-sm sm:max-w-md">
            <span class="flex-1 h-px bg-gradient-to-r from-transparent to-[#F2BE45]/70"></span>
            <h2 class="text-sm sm:text-base md:text-lg lg:text-xl font-medium text-[#F4EFF8] tracking-widest font-sans select-none whitespace-nowrap">
              للعطور ومستحضرات التجميل
            </h2>
            <span class="flex-1 h-px bg-gradient-to-l from-transparent to-[#F2BE45]/70"></span>
          </div>

          <!-- Subtle Luxury Brand Hallmark -->
          <div class="mt-3 sm:mt-5 flex items-center justify-center gap-2 text-[10px] sm:text-xs text-[#D99B32]/70 font-medium tracking-wider">
            
            <span>نظام نقاط البيع المعتمد</span>
            
          </div>
        </div>
      </section>
    </div>
  `,
  styles: [`
    @keyframes brandFloatIn {
      0% {
        opacity: 0;
        transform: translateY(14px);
      }
      100% {
        opacity: 1;
        transform: translateY(0);
      }
    }

    @keyframes ambientGlowPulse {
      0%, 100% {
        filter: drop-shadow(0 4px 18px rgba(242, 190, 69, 0.3));
      }
      50% {
        filter: drop-shadow(0 6px 32px rgba(242, 190, 69, 0.55));
      }
    }

    /* Outer Ring: Slow, elegant clockwise rotation with a distinct pause between cycles */
    @keyframes haloRotateClockwiseWithPause {
      0% {
        transform: rotate(0deg);
      }
      65% {
        transform: rotate(360deg);
      }
      100% {
        transform: rotate(360deg); /* 35% elegant pause between rotation cycles */
      }
    }

    /* Inner Ring: Smooth counter-clockwise rotation with a staggered, graceful pause */
    @keyframes haloRotateCounterWithPause {
      0% {
        transform: rotate(0deg);
      }
      70% {
        transform: rotate(-360deg);
      }
      100% {
        transform: rotate(-360deg); /* 30% elegant pause between rotation cycles */
      }
    }

    /* Innermost Subtle Core Ring: Gentle ambient breathing pulse */
    @keyframes haloCorePulse {
      0%, 100% {
        opacity: 0.15;
        transform: scale(1);
      }
      50% {
        opacity: 0.28;
        transform: scale(1.025);
      }
    }

    .brand-centerpiece {
      animation: brandFloatIn 1.1s cubic-bezier(0.16, 1, 0.3, 1) both;
    }

    .brand-name-orbit-wrapper {
      position: relative;
    }

    .brand-heading {
      font-family: 'Cairo', sans-serif !important;
      line-height: 1.6 !important;
      animation: ambientGlowPulse 6s ease-in-out infinite;
    }

    .brand-halo-outer {
      animation: haloRotateClockwiseWithPause 24s cubic-bezier(0.4, 0, 0.2, 1) infinite;
      will-change: transform;
      transform-origin: center center;
      backface-visibility: hidden;
    }

    .brand-halo-inner {
      animation: haloRotateCounterWithPause 30s cubic-bezier(0.4, 0, 0.2, 1) infinite;
      will-change: transform;
      transform-origin: center center;
      backface-visibility: hidden;
    }

    .brand-halo-core {
      animation: haloCorePulse 8s ease-in-out infinite;
      will-change: opacity, transform;
      transform-origin: center center;
      backface-visibility: hidden;
    }

    @media (prefers-reduced-motion: reduce) {
      .brand-centerpiece,
      .brand-heading,
      .brand-halo-outer,
      .brand-halo-inner,
      .brand-halo-core,
      .brand-ambient-glow {
        animation: none !important;
        transform: none !important;
        transition: none !important;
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
  private readonly ngZone = inject(NgZone);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly inactivityLock = inject(InactivityLockService, { optional: true });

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
