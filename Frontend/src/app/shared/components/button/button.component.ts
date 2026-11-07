import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';

export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'outline' | 'ghost' | 'keypad';
export type ButtonSize = 'sm' | 'md' | 'lg' | 'keypad';

/**
 * Luxury Standalone Button Primitive
 * Theme-adaptive with WCAG AAA contrast, prominent typography,
 * distinguishable disabled states, and comfortable hover/active micro-interactions.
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
      [ngClass]="[buttonClasses, 'app-btn-' + variant()]"
      (click)="handleClick($event)"
      class="inline-flex items-center justify-center font-bold rounded-lg transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-[#D99B32] focus:ring-offset-2 disabled:opacity-55 disabled:cursor-not-allowed select-none cursor-pointer"
    >
      @if (loading()) {
        <svg class="animate-spin -ml-1 mr-2 h-4 w-4" fill="none" viewBox="0 0 24 24">
          <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
          <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path>
        </svg>
      }
      <ng-content></ng-content>
    </button>
  `,
  styles: [`
    :host {
      display: inline-block;
    }
    :host(.w-full) {
      display: block;
      width: 100%;
    }
    :host(.w-full) button {
      width: 100%;
    }
    :host(.flex-1) {
      flex: 1 1 0%;
      display: flex;
    }
    :host(.flex-1) button {
      width: 100%;
    }

    :host-context([data-theme="light"]) {
      .app-btn-primary {
        background-color: var(--accent-gold, #D99B32) !important;
        color: var(--btn-text, #251B10) !important;
        box-shadow: 0 2px 10px rgba(217, 155, 50, 0.3) !important;
      }
      .app-btn-primary:hover:not(:disabled) {
        background-color: var(--accent-gold-hover, #A66A16) !important;
        color: #FFFFFF !important;
      }

      .app-btn-secondary {
        background-color: var(--surface-secondary, #F5F3EE) !important;
        color: var(--text-primary, #29221B) !important;
        border-color: var(--border-default, #E7E3DA) !important;
      }
      .app-btn-secondary:hover:not(:disabled) {
        background-color: var(--surface-hover, #EFECE5) !important;
        border-color: var(--border-strong, #D8D2C6) !important;
        color: var(--text-primary, #29221B) !important;
      }

      .app-btn-danger {
        background-color: var(--status-danger-bg, #FDF2F2) !important;
        color: var(--status-danger-text, #7F1D1D) !important;
        border-color: var(--status-danger-border, #FCA5A5) !important;
      }
      .app-btn-danger:hover:not(:disabled) {
        background-color: #FEE2E2 !important;
        border-color: #EF4444 !important;
        color: #7F1D1D !important;
      }

      .app-btn-outline {
        background-color: transparent !important;
        color: var(--accent-gold-hover, #A66A16) !important;
        border-color: var(--accent-gold-hover, #A66A16) !important;
      }
      .app-btn-outline:hover:not(:disabled) {
        background-color: var(--surface-secondary, #F5F3EE) !important;
        color: var(--btn-text, #251B10) !important;
      }

      .app-btn-ghost {
        background-color: transparent !important;
        color: var(--text-secondary, #625B52) !important;
      }
      .app-btn-ghost:hover:not(:disabled) {
        background-color: var(--surface-secondary, #F5F3EE) !important;
        color: var(--text-primary, #29221B) !important;
      }

      .app-btn-keypad {
        background-color: var(--surface-card, #FFFFFF) !important;
        color: var(--text-primary, #29221B) !important;
        border-color: var(--border-default, #E7E3DA) !important;
      }
      .app-btn-keypad:hover:not(:disabled) {
        background-color: var(--surface-secondary, #F5F3EE) !important;
        border-color: var(--accent-gold, #D99B32) !important;
      }
    }
  `]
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
      primary: 'bg-[#F2BE45] text-[#1C1426] hover:bg-[#D99B32] active:bg-[#C68923] shadow-[0_2px_10px_rgba(242,190,69,0.25)]',
      secondary: 'bg-[#30213D] text-[#F4EFF8] border border-[#453157] hover:bg-[#3C2B4D] active:bg-[#251A30]',
      danger: 'bg-[#7F1D1D] text-[#FEF2F2] border border-[#EF4444] hover:bg-[#991B1B] active:bg-[#601414]',
      outline: 'bg-transparent text-[#D99B32] border border-[#D99B32] hover:bg-[#30213D] hover:text-[#F2BE45]',
      ghost: 'bg-transparent text-[#B9AFC2] hover:bg-[#30213D] hover:text-[#F4EFF8]',
      keypad: 'bg-[#1C1426] text-[#F4EFF8] border border-[#453157] hover:bg-[#30213D] hover:border-[#F2BE45] active:scale-95 text-xl shadow-md'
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
