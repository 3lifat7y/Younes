import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';

export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'outline' | 'ghost' | 'keypad';
export type ButtonSize = 'sm' | 'md' | 'lg' | 'keypad';

/**
 * Luxury Standalone Button Primitive
 * Reference: Implementation-Plans/Frontend/05-SHARED-LAYOUT-AND-NAVIGATION/SHARED-COMPONENTS-PLAN.md
 */
@Component({
  selector: 'app-button',
  standalone: true,
  imports: [CommonModule],
  template: `
    <button
      [type]="type()"
      [disabled]="disabled() || loading()"
      [ngClass]="buttonClasses"
      (click)="handleClick($event)"
      class="inline-flex items-center justify-center font-medium rounded-lg transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-[#F2BE45] focus:ring-offset-2 focus:ring-offset-[#100B18] disabled:opacity-50 disabled:cursor-not-allowed select-none"
    >
      @if (loading()) {
        <svg class="animate-spin -ml-1 mr-2 h-4 w-4" fill="none" viewBox="0 0 24 24">
          <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
          <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path>
        </svg>
      }
      <ng-content></ng-content>
    </button>
  `
})
export class ButtonComponent {
  readonly variant = input<ButtonVariant>('primary');
  readonly size = input<ButtonSize>('md');
  readonly disabled = input<boolean>(false);
  readonly loading = input<boolean>(false);
  readonly type = input<'button' | 'submit' | 'reset'>('button');

  readonly btnClick = output<MouseEvent>();

  get buttonClasses(): string {
    const variantStyles: Record<ButtonVariant, string> = {
      primary: 'bg-[#F2BE45] text-[#1C1426] hover:bg-[#D99B32] active:bg-[#C68923] shadow-[0_2px_10px_rgba(242,190,69,0.25)] font-semibold',
      secondary: 'bg-[#30213D] text-[#F4EFF8] border border-[#453157] hover:bg-[#3C2B4D] active:bg-[#251A30]',
      danger: 'bg-[#7F1D1D] text-[#FEF2F2] border border-[#EF4444] hover:bg-[#991B1B] active:bg-[#601414]',
      outline: 'bg-transparent text-[#D99B32] border border-[#D99B32] hover:bg-[#30213D] hover:text-[#F2BE45]',
      ghost: 'bg-transparent text-[#B9AFC2] hover:bg-[#30213D] hover:text-[#F4EFF8]',
      keypad: 'bg-[#1C1426] text-[#F4EFF8] border border-[#453157] hover:bg-[#30213D] hover:border-[#F2BE45] active:scale-95 text-xl font-bold shadow-md'
    };

    const sizeStyles: Record<ButtonSize, string> = {
      sm: 'px-3 py-1.5 text-xs h-8',
      md: 'px-4 py-2 text-sm h-10',
      lg: 'px-6 py-3 text-base h-12',
      keypad: 'w-full h-16 text-xl'
    };

    return `${variantStyles[this.variant()]} ${sizeStyles[this.size()]}`;
  }

  handleClick(event: MouseEvent): void {
    if (!this.disabled() && !this.loading()) {
      this.btnClick.emit(event);
    }
  }
}
