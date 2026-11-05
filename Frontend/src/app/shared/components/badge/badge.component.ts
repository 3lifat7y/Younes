import { Component, input } from '@angular/core';
import { CommonModule } from '@angular/common';

export type BadgeVariant = 'success' | 'warning' | 'danger' | 'info' | 'historical' | 'neutral';

/**
 * Luxury Semantic Status Badge Primitive
 * Reference: Implementation-Plans/Frontend/05-SHARED-LAYOUT-AND-NAVIGATION/SHARED-COMPONENTS-PLAN.md
 */
@Component({
  selector: 'app-badge',
  standalone: true,
  imports: [CommonModule],
  template: `
    <span
      [ngClass]="badgeClasses"
      class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border select-none transition-colors"
    >
      <span class="w-1.5 h-1.5 rounded-full" [ngClass]="dotClasses"></span>
      <ng-content></ng-content>
    </span>
  `
})
export class BadgeComponent {
  readonly variant = input<BadgeVariant>('neutral');

  get badgeClasses(): string {
    switch (this.variant()) {
      case 'success':
        return 'bg-[#14532D] text-[#4ADE80] border-[#22C55E]';
      case 'warning':
        return 'bg-[#78350F] text-[#FCD34D] border-[#F59E0B]';
      case 'danger':
        return 'bg-[#7F1D1D] text-[#FCA5A5] border-[#EF4444]';
      case 'historical':
        return 'bg-[#312E81] text-[#A5B4FC] border-[#6366F1]';
      case 'info':
        return 'bg-[#1E3A8A] text-[#93C5FD] border-[#3B82F6]';
      case 'neutral':
      default:
        return 'bg-[#30213D] text-[#F4EFF8] border-[#453157]';
    }
  }

  get dotClasses(): string {
    switch (this.variant()) {
      case 'success':
        return 'bg-[#22C55E]';
      case 'warning':
        return 'bg-[#F59E0B]';
      case 'danger':
        return 'bg-[#EF4444]';
      case 'historical':
        return 'bg-[#6366F1]';
      case 'info':
        return 'bg-[#3B82F6]';
      case 'neutral':
      default:
        return 'bg-[#B9AFC2]';
    }
  }
}
