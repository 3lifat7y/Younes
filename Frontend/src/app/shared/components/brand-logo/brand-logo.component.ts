import { ChangeDetectionStrategy, Component, input } from '@angular/core';

let nextLogoInstanceId = 0;

/**
 * Theme-aware scalable vector brand emblem for Younes POS.
 * Automatically switches colors for high contrast across Dark Mode and Light Mode.
 */
@Component({
  selector: 'app-brand-logo',
  standalone: true,
  template: `
    <div
      class="brand-logo-root flex flex-col items-center justify-center select-none pointer-events-none"
      [class.brand-logo-mark-only]="variant() === 'mark'"
    >
      <!-- POS Monitor + Receipt + Shopping Cart Vector Emblem -->
      <svg
        [attr.viewBox]="variant() === 'mark' ? '6 4 88 76' : '0 0 100 84'"
        [class]="iconClass()"
        class="brand-logo-svg overflow-visible"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        [attr.aria-label]="variant() === 'mark' ? 'شعار يونس' : 'شعار يونس لنقاط البيع'"
      >
        <defs>
          <linearGradient [id]="goldGradId" x1="12" y1="8" x2="88" y2="76" gradientUnits="userSpaceOnUse">
            <stop offset="0%" class="stop-gold-start" />
            <stop offset="55%" class="stop-gold-mid" />
            <stop offset="100%" class="stop-gold-end" />
          </linearGradient>
        </defs>

        <!-- Tilted Receipt Issuing from Top Slot -->
        <g transform="translate(56, 7) rotate(12)">
          <rect
            x="0"
            y="0"
            width="22"
            height="22"
            rx="3.5"
            class="logo-receipt-paper"
            stroke-width="2.2"
          />
          <line x1="4.5" y1="6.5" x2="17.5" y2="6.5" class="logo-receipt-line" stroke-width="2" stroke-linecap="round" />
          <line x1="4.5" y1="11.5" x2="15" y2="11.5" class="logo-receipt-line" stroke-width="2" stroke-linecap="round" />
          <line x1="4.5" y1="16.5" x2="12.5" y2="16.5" class="logo-receipt-line" stroke-width="2" stroke-linecap="round" />
        </g>

        <!-- Outer POS Monitor Frame -->
        <rect
          x="18"
          y="19"
          width="64"
          height="42"
          rx="8"
          class="logo-monitor-outer"
          [attr.stroke]="'url(#' + goldGradId + ')'"
          stroke-width="3.6"
        />

        <!-- Inner Screen Bevel -->
        <rect
          x="23.5"
          y="24.5"
          width="53"
          height="31"
          rx="4.5"
          class="logo-monitor-screen"
          stroke-width="1.5"
        />

        <!-- Shopping Cart Inside Screen -->
        <g class="logo-cart" stroke-linecap="round" stroke-linejoin="round">
          <path
            d="M36 33H40.5L44.2 46.5H58.5L62 36.5H42.5"
            stroke-width="2.7"
          />
          <circle cx="46" cy="50.5" r="2.2" class="logo-cart-wheel" />
          <circle cx="57" cy="50.5" r="2.2" class="logo-cart-wheel" />
        </g>

        <!-- Monitor Neck & Base Stand -->
        <path
          d="M44 61.5H56L58 69.5H42L44 61.5Z"
          class="logo-stand-neck"
        />
        <rect
          x="33"
          y="69"
          width="34"
          height="4.2"
          rx="2.1"
          [attr.fill]="'url(#' + goldGradId + ')'"
        />

        @if (variant() === 'full') {
          <!-- Luxury Curved Brand Swoosh -->
          <path
            d="M14 76.5C34 83.5 66 83.5 86 76.5"
            [attr.stroke]="'url(#' + goldGradId + ')'"
            stroke-width="2.4"
            stroke-linecap="round"
            opacity="0.92"
          />
        }
      </svg>

      @if (variant() === 'full') {
        <!-- Crisp Theme-Aware Small Brand Wordmark -->
        <div class="brand-logo-text-group mt-1 sm:mt-1.5 flex flex-col items-center">
          <span
            class="brand-logo-wordmark text-base sm:text-xl md:text-2xl lg:text-[26px] font-black leading-tight tracking-wide"
            dir="rtl"
          >
            يونس
          </span>
          <div class="mt-0.5 flex items-center justify-center gap-1.5" dir="ltr">
            <span class="brand-logo-divider w-3 sm:w-4 h-[1.5px] rounded-full"></span>
            <span class="brand-logo-subtext text-[9px] sm:text-[10px] lg:text-[11px] font-bold tracking-[0.14em] uppercase">
              Younes POS
            </span>
            <span class="brand-logo-divider w-3 sm:w-4 h-[1.5px] rounded-full"></span>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    :host {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      /* Dark Mode Palette (Default) */
      --logo-gold-start: #FDE68A;
      --logo-gold-mid: #F2BE45;
      --logo-gold-end: #D99B32;
      --logo-monitor-bg: #1C1426;
      --logo-screen-bg: #140D1D;
      --logo-screen-border: rgba(242, 190, 69, 0.35);
      --logo-receipt-bg: #FFFBEB;
      --logo-receipt-border: #F2BE45;
      --logo-receipt-line: #B45309;
      --logo-cart-stroke: #F2BE45;
      --logo-stand-fill: #D99B32;
      --logo-wordmark-color: #F8F4FC;
      --logo-wordmark-shadow: 0 2px 10px rgba(0, 0, 0, 0.75);
      --logo-subtext-color: #F2BE45;
      --logo-divider-color: rgba(242, 190, 69, 0.75);
      --logo-svg-shadow: drop-shadow(0 4px 14px rgba(0, 0, 0, 0.55));
    }

    :host-context([data-theme="light"]) {
      /* Light Mode High-Contrast Royal Plum & Deep Amber Palette */
      --logo-gold-start: #B45309;
      --logo-gold-mid: #D97706;
      --logo-gold-end: #92400E;
      --logo-monitor-bg: #3B1F54;
      --logo-screen-bg: #241136;
      --logo-screen-border: rgba(242, 190, 69, 0.5);
      --logo-receipt-bg: #FFFFFF;
      --logo-receipt-border: #B45309;
      --logo-receipt-line: #3B1F54;
      --logo-cart-stroke: #FCD34D;
      --logo-stand-fill: #3B1F54;
      --logo-wordmark-color: #1C1028;
      --logo-wordmark-shadow: 0 1px 2px rgba(255, 255, 255, 0.9);
      --logo-subtext-color: #92400E;
      --logo-divider-color: rgba(180, 83, 9, 0.7);
      --logo-svg-shadow: drop-shadow(0 4px 10px rgba(45, 15, 78, 0.18));
    }

    .brand-logo-svg {
      filter: var(--logo-svg-shadow);
    }

    .stop-gold-start {
      stop-color: var(--logo-gold-start);
    }

    .stop-gold-mid {
      stop-color: var(--logo-gold-mid);
    }

    .stop-gold-end {
      stop-color: var(--logo-gold-end);
    }

    .logo-monitor-outer {
      fill: var(--logo-monitor-bg);
    }

    .logo-monitor-screen {
      fill: var(--logo-screen-bg);
      stroke: var(--logo-screen-border);
    }

    .logo-receipt-paper {
      fill: var(--logo-receipt-bg);
      stroke: var(--logo-receipt-border);
    }

    .logo-receipt-line {
      stroke: var(--logo-receipt-line);
    }

    .logo-cart {
      stroke: var(--logo-cart-stroke);
    }

    .logo-cart-wheel {
      fill: var(--logo-cart-stroke);
    }

    .logo-stand-neck {
      fill: var(--logo-stand-fill);
    }

    .brand-logo-wordmark {
      font-family: 'Cairo', 'Tajawal', sans-serif;
      color: var(--logo-wordmark-color);
      text-shadow: var(--logo-wordmark-shadow);
    }

    .brand-logo-subtext {
      font-family: 'Cairo', 'Tajawal', sans-serif;
      color: var(--logo-subtext-color);
    }

    .brand-logo-divider {
      background-color: var(--logo-divider-color);
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class BrandLogoComponent {
  readonly variant = input<'full' | 'mark'>('full');
  readonly iconClass = input<string>('w-14 h-12 sm:w-20 sm:h-16 md:w-24 md:h-20 lg:w-28 lg:h-24');

  readonly uid = ++nextLogoInstanceId;
  readonly goldGradId = `younesLogoGoldGrad-${this.uid}`;
}
