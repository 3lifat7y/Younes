import { Component, input, output, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';

/**
 * Luxury Accessible Modal Dialog Primitive
 * Fully mobile responsive with edge-to-edge mobile fitting, 44px close target, and hidden scrollbars.
 * Reference: Implementation-Plans/Frontend/05-SHARED-LAYOUT-AND-NAVIGATION/SHARED-COMPONENTS-PLAN.md
 */
@Component({
  selector: 'app-modal',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (isOpen()) {
      <div
        class="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 overflow-y-auto bg-[#100B18]/80 backdrop-blur-sm animate-fade-in"
        (click)="handleBackdropClick($event)"
        role="dialog"
        aria-modal="true"
      >
        <div
          [ngClass]="sizeClasses"
          class="relative w-full rounded-2xl bg-[#30213D] border border-[#453157] text-[#F4EFF8] shadow-2xl overflow-hidden my-auto sm:my-8"
          (click)="$event.stopPropagation()"
        >
          <!-- Header -->
          <div class="flex items-center justify-between px-4 sm:px-6 py-3.5 sm:py-4 border-b border-[#453157] bg-[#1C1426]/50">
            <h2 class="text-base sm:text-lg font-bold text-[#F4EFF8] tracking-wide truncate">{{ title() }}</h2>
            <button
              type="button"
              (click)="closeModal()"
              class="min-w-[44px] min-h-[44px] flex items-center justify-center text-[#B9AFC2] hover:text-[#F2BE45] p-2 rounded-xl hover:bg-[#30213D] transition-colors focus:outline-none focus:ring-2 focus:ring-[#F2BE45] cursor-pointer"
              title="إغلاق (Esc)"
              aria-label="إغلاق"
            >
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <!-- Body -->
          <div class="px-4 sm:px-6 py-4 sm:py-5 max-h-[calc(100vh-140px)] overflow-y-auto touch-scroll hide-scrollbar">
            <ng-content></ng-content>
          </div>

          <!-- Footer (Optional) -->
          @if (hasFooter()) {
            <div class="flex flex-wrap items-center justify-end gap-2.5 sm:gap-3 px-4 sm:px-6 py-3 sm:py-4 border-t border-[#453157] bg-[#1C1426]/50">
              <ng-content select="[modal-footer]"></ng-content>
            </div>
          }
        </div>
      </div>
    }
  `
})
export class ModalComponent {
  readonly isOpen = input<boolean>(false);
  readonly title = input<string>('');
  readonly size = input<'sm' | 'md' | 'lg' | 'xl'>('md');
  readonly hasFooter = input<boolean>(true);
  readonly closeOnBackdrop = input<boolean>(true);

  readonly closed = output<void>();

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.isOpen()) {
      this.closeModal();
    }
  }

  get sizeClasses(): string {
    switch (this.size()) {
      case 'sm':
        return 'max-w-md';
      case 'lg':
        return 'max-w-3xl';
      case 'xl':
        return 'max-w-5xl';
      case 'md':
      default:
        return 'max-w-xl';
    }
  }

  closeModal(): void {
    this.closed.emit();
  }

  handleBackdropClick(event: MouseEvent): void {
    if (this.closeOnBackdrop()) {
      this.closeModal();
    }
  }
}
