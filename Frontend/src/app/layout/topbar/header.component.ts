import { Component, inject, input, output, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { CairoDateService } from '../../core/services/cairo-date.service';
import { TokenStorageService } from '../../core/services/token-storage.service';
import { ToastService } from '../../core/services/toast.service';

/**
 * Topbar / Header Component
 * Persistent operational header displaying Store Identity, live Cairo clock,
 * active drafts quick trigger, system admin status, and manual terminal lock button.
 * Reference: Implementation-Plans/Frontend/05-SHARED-LAYOUT-AND-NAVIGATION/HEADER-AND-TOPBAR-PLAN.md
 */
@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule],
  template: `
    <header class="h-16 px-4 md:px-6 bg-[#1C1426]/95 backdrop-blur-md border-b border-[#453157] flex items-center justify-between flex-shrink-0 z-20 text-[#F4EFF8] select-none">
      <!-- Left: Mobile Menu Toggle & Store Identity -->
      <div class="flex items-center gap-3 md:gap-4">
        <!-- Mobile/Tablet Toggle Button -->
        <button
          type="button"
          (click)="menuToggle.emit()"
          class="lg:hidden p-2 rounded-lg bg-[#30213D] border border-[#453157] text-[#B9AFC2] hover:text-[#F2BE45] transition-colors"
          title="القائمة الجانبية"
        >
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>

        <!-- Store Brand Identity -->
        <div>
          <h2 class="text-sm md:text-base font-bold text-[#F4EFF8] tracking-wide">
            يونس للعطور ومستحضرات التجميل
          </h2>
          <p class="text-[10px] md:text-xs text-[#D99B32] font-semibold tracking-wider uppercase">
            YOUNES PERFUMES & COSMETICS
          </p>
        </div>
      </div>

      <!-- Right: Live Cairo Clock, Active Drafts Badge, Operator Status & Lock Button -->
      <div class="flex items-center gap-2.5 md:gap-4">
        <!-- Live Cairo Operational Clock -->
        <div class="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#30213D]/60 border border-[#453157] text-xs">
          <svg class="w-4 h-4 text-[#F2BE45] flex-shrink-0 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span class="text-[#F4EFF8] font-mono font-medium whitespace-nowrap">
            {{ cairoDate.currentTimeFormatted() }}
          </span>
        </div>

        <!-- Active Drafts Counter Trigger (F7) -->
        <button
          type="button"
          (click)="draftsClick.emit()"
          class="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#78350F]/70 border border-[#F59E0B] text-[#FCD34D] hover:bg-[#78350F] transition-all text-xs font-semibold shadow-xs"
          title="المسودات النشطة (F7)"
        >
          <svg class="w-3.5 h-3.5 text-[#F2BE45]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
          </svg>
          <span>المسودات (F7)</span>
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
          class="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#7F1D1D]/60 border border-[#EF4444] text-[#FCA5A5] hover:bg-[#7F1D1D] hover:text-[#FEF2F2] transition-all text-xs font-semibold shadow-sm focus:outline-none focus:ring-2 focus:ring-[#EF4444]"
          title="قفل الشاشة فوراً (Ctrl + L)"
        >
          <svg class="w-3.5 h-3.5 text-[#EF4444]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
  readonly tokenStorage = inject(TokenStorageService);
  readonly toastService = inject(ToastService);
  readonly router = inject(Router);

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
    const returnUrl = this.router.url;
    // Invalidate and purge token
    this.tokenStorage.clearToken();
    this.toastService.showWarning('تم قفل نقطة البيع يدوياً لحماية النظام');
    // Navigate immediately to public full-page /login
    this.router.navigate(['/login'], {
      queryParams: { returnUrl, locked: 'manual' }
    });
  }
}
