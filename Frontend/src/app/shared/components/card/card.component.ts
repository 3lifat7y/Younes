import { Component, input } from '@angular/core';
import { CommonModule } from '@angular/common';

/**
 * Luxury Card Container Primitive
 * Muted Purple surface (#30213D) with Purple Border (#453157)
 */
@Component({
  selector: 'app-card',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div
      [ngClass]="[
        'rounded-xl bg-[#30213D] border border-[#453157] text-[#F4EFF8] shadow-lg transition-all',
        hoverEffect() ? 'hover:border-[#D99B32] hover:shadow-[0_4px_20px_rgba(28,20,38,0.8)]' : '',
        paddingClass
      ]"
    >
      @if (title()) {
        <div class="border-b border-[#453157] pb-3 mb-4 flex items-center justify-between">
          <h3 class="text-base font-semibold text-[#F4EFF8]">{{ title() }}</h3>
          @if (subtitle()) {
            <span class="text-xs text-[#B9AFC2]">{{ subtitle() }}</span>
          }
        </div>
      }
      <ng-content></ng-content>
    </div>
  `
})
export class CardComponent {
  readonly title = input<string>('');
  readonly subtitle = input<string>('');
  readonly hoverEffect = input<boolean>(false);
  readonly padding = input<'sm' | 'md' | 'lg' | 'none'>('md');

  get paddingClass(): string {
    switch (this.padding()) {
      case 'none':
        return 'p-0';
      case 'sm':
        return 'p-3';
      case 'lg':
        return 'p-6';
      case 'md':
      default:
        return 'p-4 md:p-5';
    }
  }
}
