import { Component, input } from '@angular/core';
import { CommonModule } from '@angular/common';

/**
 * Empty List State Placeholder
 */
@Component({
  selector: 'app-empty-state',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="flex flex-col items-center justify-center p-12 text-center rounded-xl bg-[#1C1426]/50 border border-dashed border-[#453157] my-4">
      <div class="w-16 h-16 rounded-full bg-[#30213D] border border-[#453157] flex items-center justify-center text-[#D99B32] mb-4 shadow-inner">
        <svg class="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
        </svg>
      </div>
      <h3 class="text-base font-semibold text-[#F4EFF8] mb-1">{{ title() }}</h3>
      @if (description()) {
        <p class="text-xs text-[#B9AFC2] max-w-sm mb-4">{{ description() }}</p>
      }
      <ng-content></ng-content>
    </div>
  `
})
export class EmptyStateComponent {
  readonly title = input<string>('لا توجد بيانات متاحة');
  readonly description = input<string>('');
}
