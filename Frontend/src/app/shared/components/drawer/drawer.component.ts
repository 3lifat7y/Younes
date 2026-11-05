import { Component, input, output, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';

/**
 * Slide-Over Drawer Primitive
 * Used for Active Sales Drafts Drawer, quick cart review, and mobile navigation.
 * Reference: Implementation-Plans/Frontend/05-SHARED-LAYOUT-AND-NAVIGATION/SHARED-COMPONENTS-PLAN.md
 */
@Component({
  selector: 'app-drawer',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (isOpen()) {
      <div
        class="fixed inset-0 z-50 overflow-hidden bg-[#100B18]/70 backdrop-blur-sm"
        (click)="closeDrawer()"
      >
        <div class="fixed inset-y-0 right-0 flex max-w-full pl-10">
          <div
            [ngClass]="widthClass"
            class="w-screen bg-[#1C1426] border-l border-[#453157] text-[#F4EFF8] shadow-2xl flex flex-col justify-between"
            (click)="$event.stopPropagation()"
          >
            <!-- Header -->
            <div class="flex items-center justify-between px-6 py-4 border-b border-[#453157] bg-[#30213D]/40">
              <h2 class="text-base font-bold text-[#F4EFF8]">{{ title() }}</h2>
              <button
                type="button"
                (click)="closeDrawer()"
                class="text-[#B9AFC2] hover:text-[#F2BE45] p-1.5 rounded-lg hover:bg-[#30213D] transition-colors"
                title="إغلاق (Esc)"
              >
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <!-- Content Area -->
            <div class="flex-1 overflow-y-auto p-6">
              <ng-content></ng-content>
            </div>

            <!-- Optional Footer -->
            <div class="p-4 border-t border-[#453157] bg-[#30213D]/40">
              <ng-content select="[drawer-footer]"></ng-content>
            </div>
          </div>
        </div>
      </div>
    }
  `
})
export class DrawerComponent {
  readonly isOpen = input<boolean>(false);
  readonly title = input<string>('');
  readonly width = input<'sm' | 'md' | 'lg'>('md');

  readonly closed = output<void>();

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.isOpen()) {
      this.closeDrawer();
    }
  }

  get widthClass(): string {
    switch (this.width()) {
      case 'sm':
        return 'max-w-xs';
      case 'lg':
        return 'max-w-xl';
      case 'md':
      default:
        return 'max-w-md';
    }
  }

  closeDrawer(): void {
    this.closed.emit();
  }
}
