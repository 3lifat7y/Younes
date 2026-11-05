import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ToastService, ToastMessage } from '../../../core/services/toast.service';

/**
 * Toast Container Host
 * Floats in top-left (RTL) or top-right to render reactive toast notifications.
 */
@Component({
  selector: 'app-toast-container',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="fixed top-4 left-4 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none select-none">
      @for (toast of toastService.toasts(); track toast.id) {
        <div
          [ngClass]="getToastClasses(toast.type)"
          class="pointer-events-auto flex items-center justify-between p-3.5 rounded-xl border shadow-2xl backdrop-blur-md transition-all duration-300 animate-slide-in"
        >
          <div class="flex items-center gap-2.5">
            <span class="w-2 h-2 rounded-full" [ngClass]="getDotClasses(toast.type)"></span>
            <p class="text-xs font-medium text-[#F4EFF8]">{{ toast.message }}</p>
          </div>
          <button
            type="button"
            (click)="toastService.remove(toast.id)"
            class="text-[#B9AFC2] hover:text-[#F4EFF8] p-1 rounded-md transition-colors"
          >
            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      }
    </div>
  `
})
export class ToastContainerComponent {
  readonly toastService = inject(ToastService);

  getToastClasses(type: ToastMessage['type']): string {
    switch (type) {
      case 'success':
        return 'bg-[#14532D]/90 border-[#22C55E] text-[#4ADE80]';
      case 'warning':
        return 'bg-[#78350F]/90 border-[#F59E0B] text-[#FCD34D]';
      case 'error':
        return 'bg-[#7F1D1D]/90 border-[#EF4444] text-[#FCA5A5]';
      case 'info':
      default:
        return 'bg-[#1E1B4B]/90 border-[#6366F1] text-[#A5B4FC]';
    }
  }

  getDotClasses(type: ToastMessage['type']): string {
    switch (type) {
      case 'success':
        return 'bg-[#22C55E]';
      case 'warning':
        return 'bg-[#F59E0B]';
      case 'error':
        return 'bg-[#EF4444]';
      case 'info':
      default:
        return 'bg-[#6366F1]';
    }
  }
}
