import { Component, input } from '@angular/core';
import { CommonModule } from '@angular/common';

/**
 * High-Density POS Data Table Primitive
 * Fully mobile-responsive with horizontal touch scroll, protected column minimum width,
 * and hidden scrollbars.
 * Adapts between Dark Purple in Dark Mode and Warm Cream Card in Light Mode.
 * Reference: Implementation-Plans/Frontend/05-SHARED-LAYOUT-AND-NAVIGATION/SHARED-COMPONENTS-PLAN.md
 */
@Component({
  selector: 'app-data-table',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="w-full overflow-hidden rounded-xl bg-[#1C1426] border border-[#453157] shadow-lg data-table-wrapper">
      <div class="overflow-x-auto touch-scroll hide-scrollbar">
        <table class="w-full text-right text-xs sm:text-sm min-w-[580px]">
          <thead class="bg-[#30213D] text-[#B9AFC2] text-xs font-bold uppercase tracking-wider border-b border-[#453157] data-table-head">
            <ng-content select="[table-header]"></ng-content>
          </thead>
          <tbody class="divide-y divide-[#453157]/60 text-[#F4EFF8] data-table-body">
            <ng-content select="[table-body]"></ng-content>
          </tbody>
        </table>
      </div>

      @if (hasPagination()) {
        <div class="px-3 sm:px-4 py-2.5 sm:py-3 border-t border-[#453157] bg-[#30213D]/40 flex flex-wrap items-center justify-between gap-2 text-xs data-table-pagination">
          <ng-content select="[table-pagination]"></ng-content>
        </div>
      }
    </div>
  `,
  styles: [`
    :host-context([data-theme="light"]) {
      .data-table-wrapper {
        background-color: var(--surface-card, #FFFFFF) !important;
        border-color: var(--border-default, #E7E3DA) !important;
        box-shadow: var(--card-shadow, 0 3px 14px rgba(41, 34, 27, 0.06)) !important;
      }
      .data-table-head {
        background-color: var(--surface-secondary, #F5F3EE) !important;
        color: var(--text-primary, #29221B) !important;
        border-color: var(--border-default, #E7E3DA) !important;
      }
      .data-table-body {
        color: var(--text-primary, #29221B) !important;
      }
      .data-table-pagination {
        background-color: var(--surface-secondary, #F5F3EE) !important;
        border-color: var(--border-default, #E7E3DA) !important;
        color: var(--text-secondary, #625B52) !important;
      }
    }
  `]
})
export class DataTableComponent {
  readonly hasPagination = input<boolean>(false);
}
