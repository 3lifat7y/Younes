import { Component, output } from '@angular/core';
import { CommonModule } from '@angular/common';

/**
 * On-Screen Touch Numeric Keypad
 * Tactile 3x4 grid for Cashier Terminal PIN entry and POS quick tender inputs.
 * Reference: Implementation-Plans/Frontend/05-SHARED-LAYOUT-AND-NAVIGATION/SHARED-COMPONENTS-PLAN.md
 */
@Component({
  selector: 'app-touch-keypad',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="grid grid-cols-3 gap-2.5 w-full max-w-xs mx-auto select-none">
      @for (key of keys; track key) {
        <button
          type="button"
          (click)="handleKey(key)"
          [ngClass]="[
            'h-14 md:h-16 rounded-xl font-bold text-xl md:text-2xl transition-all duration-100 flex items-center justify-center',
            'border shadow-md active:scale-95 focus:outline-none focus:ring-2 focus:ring-[#F2BE45]',
            isActionKey(key)
              ? 'bg-[#30213D] text-[#D99B32] border-[#453157] hover:bg-[#3C2B4D] hover:text-[#F2BE45]'
              : 'bg-[#1C1426] text-[#F4EFF8] border-[#453157] hover:bg-[#30213D] hover:border-[#F2BE45]'
          ]"
        >
          @if (key === 'BACKSPACE') {
            <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2M3 12l7-7h11a2 2 0 012 2v10a2 2 0 01-2 2H10l-7-7z" />
            </svg>
          } @else if (key === 'CLEAR') {
            <span>C</span>
          } @else {
            <span>{{ key }}</span>
          }
        </button>
      }
    </div>
  `
})
export class TouchKeypadComponent {
  readonly keyPress = output<string>();

  readonly keys: string[] = [
    '1', '2', '3',
    '4', '5', '6',
    '7', '8', '9',
    'CLEAR', '0', 'BACKSPACE'
  ];

  isActionKey(key: string): boolean {
    return key === 'CLEAR' || key === 'BACKSPACE';
  }

  handleKey(key: string): void {
    this.keyPress.emit(key);
  }
}
