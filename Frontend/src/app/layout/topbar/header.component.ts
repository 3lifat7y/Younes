import { Component, inject, output, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CairoDateService } from '../../core/services/cairo-date.service';
import { InactivityLockService } from '../../core/services/inactivity-lock.service';
import { PwaService } from '../../core/services/pwa.service';
import { ThemeService } from '../../core/services/theme.service';

/**
 * Topbar / Header Component
 * Persistent operational header displaying Store Identity, centered live Cairo clock
 * with separate English date & time, PWA install trigger (Desktop & Mobile),
 * active drafts quick trigger, and manual terminal lock button.
 * Reference: Implementation-Plans/Frontend/05-SHARED-LAYOUT-AND-NAVIGATION/HEADER-AND-TOPBAR-PLAN.md
 */
@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule],
  template: `
    <header class="relative h-16 px-3 sm:px-4 md:px-6 bg-[#1C1426]/95 backdrop-blur-md border-b border-[#453157] flex items-center justify-between flex-shrink-0 z-20 text-[#F4EFF8] select-none">
      <!-- Right (in RTL): Mobile Menu Toggle & Store Identity -->
      <div class="flex items-center gap-2 sm:gap-3 md:gap-4 z-10 min-w-0">
        <!-- Mobile/Tablet Toggle Button (44px min touch target) -->
        <button
          type="button"
          (click)="menuToggle.emit()"
          class="lg:hidden min-w-[44px] min-h-[44px] flex items-center justify-center p-2 rounded-xl bg-[#30213D] border border-[#453157] text-[#B9AFC2] hover:text-[#F2BE45] hover:bg-[#453157] transition-all cursor-pointer flex-shrink-0"
          title="القائمة الجانبية"
          aria-label="القائمة الجانبية"
        >
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>

        <!-- Store Brand Identity (Arabic Only) -->
        <div class="min-w-0 truncate">
          <h2 class="text-xs sm:text-sm md:text-base font-bold text-[#F4EFF8] tracking-wide truncate max-w-[160px] min-[380px]:max-w-[220px] sm:max-w-none font-['Cairo',sans-serif]">
            يونس للعطور ومستحضرات التجميل
          </h2>
        </div>
      </div>

      <!-- EXACT HORIZONTAL CENTER: Live Cairo Operational Date & Time (English Numerals 0-9) -->
      <div class="hidden sm:flex absolute left-1/2 -translate-x-1/2 items-center gap-3 px-3.5 py-1.5 rounded-xl bg-[#30213D]/70 border border-[#453157] shadow-inner text-xs z-10 pointer-events-none sm:pointer-events-auto">
        <!-- Cairo Date (Localized Arabic with English Digits) -->
        <div class="flex items-center gap-1.5 text-[#E2D9EC]">
          <svg class="w-3.5 h-3.5 text-[#F2BE45]/90 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
          <span class="whitespace-nowrap font-medium text-[#F4EFF8]">
            {{ cairoDate.currentDateFormatted() }}
          </span>
        </div>

        <!-- Subtle Visual Separator -->
        <span class="w-1.5 h-1.5 rounded-full bg-[#F2BE45]/60 flex-shrink-0" aria-hidden="true"></span>

        <!-- Cairo Time (English Digits) -->
        <div class="flex items-center gap-1.5 text-[#F2BE45] font-mono">
          <svg class="w-3.5 h-3.5 text-[#F2BE45] flex-shrink-0 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span class="whitespace-nowrap font-semibold tracking-wider">
            {{ cairoDate.currentTimeOnlyFormatted() }}
          </span>
        </div>
      </div>

      <!-- Left (in RTL): PWA Install, Active Drafts Badge, Operator Status & Lock Button -->
      <div class="flex items-center gap-2 sm:gap-2.5 md:gap-4 z-10 flex-shrink-0">
        <!-- PWA Install Button (Windows, macOS, Android, iOS Safari) -->
        @if (pwa.canInstall() || (pwa.isIos() && !pwa.isStandalone())) {
          <button
            type="button"
            (click)="pwa.promptInstall()"
            class="min-h-[44px] flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gradient-to-r from-[#D99B32] to-[#F2BE45] text-[#1C1426] text-xs font-bold shadow-md hover:shadow-[0_0_12px_rgba(242,190,69,0.4)] transition-all cursor-pointer flex-shrink-0 animate-pulse"
            title="تثبيت التطبيق على جهازك (Desktop / Mobile)"
            aria-label="تثبيت التطبيق"
          >
            <svg class="w-4 h-4 text-[#1C1426] flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            <span class="hidden sm:inline">تثبيت التطبيق</span>
            <span class="sm:hidden font-bold">تثبيت</span>
          </button>
        }

        <!-- Theme Toggle Button (Light/Dark Mode) -->
        <button
          type="button"
          (click)="theme.toggleTheme()"
          class="min-h-[44px] min-w-[44px] flex items-center justify-center p-2 rounded-xl bg-[#30213D] border border-[#453157] text-[#F2BE45] hover:bg-[#453157] transition-all cursor-pointer flex-shrink-0"
          [attr.title]="theme.isDarkMode() ? 'التبديل إلى الوضع الفاتح' : 'التبديل إلى الوضع الداكن'"
          [attr.aria-label]="theme.isDarkMode() ? 'التبديل إلى الوضع الفاتح' : 'التبديل إلى الوضع الداكن'"
        >
          @if (theme.isDarkMode()) {
            <!-- Sun Icon for switching to Light Mode -->
            <svg class="w-5 h-5 text-[#F2BE45] transition-transform duration-300 hover:rotate-45" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
            </svg>
          } @else {
            <!-- Moon Icon for switching to Dark Mode -->
            <svg class="w-5 h-5 text-[#D99B32] transition-transform duration-300 hover:-rotate-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
            </svg>
          }
        </button>

        <!-- Active Drafts Counter Trigger (F7) -->
        <button
          type="button"
          (click)="draftsClick.emit()"
          class="min-h-[44px] min-w-[44px] flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl bg-[#78350F]/70 border border-[#F59E0B] text-[#FCD34D] hover:bg-[#78350F] transition-all text-xs font-semibold shadow-xs cursor-pointer"
          title="المسودات النشطة (F7)"
        >
          <svg class="w-4 h-4 text-[#F2BE45] flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
          </svg>
          <span class="hidden sm:inline">المسودات (F7)</span>
          <span class="sm:hidden font-mono text-[11px] font-bold">F7</span>
        </button>

        <!-- System Operator Claim Pill -->
        <div class="hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#30213D] border border-[#453157] text-xs">
          <span class="w-2 h-2 rounded-full bg-[#22C55E]"></span>
          <span class="text-[#B9AFC2]">مشغل:</span>
          <span class="font-bold text-[#F2BE45]">Admin</span>
        </div>

        <!-- Dedicated Manual Terminal Lock Button (Ctrl + L) -->
        <button
          type="button"
          (click)="executeManualLock()"
          class="min-h-[44px] min-w-[44px] flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl bg-[#7F1D1D]/60 border border-[#EF4444] text-[#FCA5A5] hover:bg-[#7F1D1D] hover:text-[#FEF2F2] transition-all text-xs font-semibold shadow-sm focus:outline-none focus:ring-2 focus:ring-[#EF4444] cursor-pointer"
          title="قفل الشاشة فوراً (Ctrl + L)"
        >
          <svg class="w-4 h-4 text-[#EF4444] flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
          </svg>
          <span class="hidden md:inline">قفل الطرفية</span>
        </button>
      </div>
    </header>
  `
})
export class HeaderComponent {
  readonly cairoDate = inject(CairoDateService);
  private readonly inactivityLock = inject(InactivityLockService);
  readonly pwa = inject(PwaService);
  readonly theme = inject(ThemeService);

  readonly menuToggle = output<void>();
  readonly draftsClick = output<void>();

  @HostListener('document:keydown', ['$event'])
  handleGlobalShortcuts(event: KeyboardEvent): void {
    // Ctrl + L or Cmd + L shortcut triggers immediate terminal manual lock (DEC-13)
    if ((event.ctrlKey || event.metaKey) && (event.key === 'l' || event.key === 'L')) {
      event.preventDefault();
      this.executeManualLock();
    }
  }

  executeManualLock(): void {
    this.inactivityLock.executeLock('Manual');
  }
}
