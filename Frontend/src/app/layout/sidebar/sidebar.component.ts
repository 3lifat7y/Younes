import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { PerfumeShowcaseComponent } from './perfume-showcase.component';

export interface NavItem {
  label: string;
  sublabel: string;
  route: string;
  iconSvg: string;
  badge?: string;
  badgeVariant?: 'warning' | 'danger' | 'info';
}

/**
 * Global Navigation Sidebar Component
 * Implements persistent navigation in Dark Purple (#1C1426) with Golden Yellow (#F2BE45)
 * active indicators and integrated lower Perfume Showcase component.
 * Reference: Implementation-Plans/Frontend/05-SHARED-LAYOUT-AND-NAVIGATION/SIDEBAR-PLAN.md
 */
@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, PerfumeShowcaseComponent],
  template: `
    <aside
      [ngClass]="[
        'h-screen flex flex-col justify-between bg-[#1C1426] border-l border-[#453157] text-[#F4EFF8] select-none transition-all duration-300 z-30',
        collapsed() ? 'w-20' : 'w-64 xl:w-72'
      ]"
    >
      <!-- Top Brand Identity Header -->
      <div class="px-5 py-4 border-b border-[#453157] flex items-center gap-3 bg-[#171020]/60 flex-shrink-0">
        <div class="w-10 h-10 rounded-xl bg-gradient-to-br from-[#F2BE45] to-[#D99B32] p-0.5 flex items-center justify-center shadow-[0_0_12px_rgba(242,190,69,0.35)] flex-shrink-0">
          <div class="w-full h-full bg-[#1C1426] rounded-[10px] flex items-center justify-center text-[#F2BE45]">
            <!-- Perfume Bottle Vector Icon -->
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
            </svg>
          </div>
        </div>

        @if (!collapsed()) {
          <div class="overflow-hidden">
            <h1 class="text-sm font-bold text-[#F4EFF8] leading-tight truncate">يونس للعطور</h1>
            <p class="text-[10px] font-medium tracking-widest text-[#D99B32] uppercase truncate">YOUNES PERFUMES POS</p>
          </div>
        }
      </div>

      <!-- Scrollable Navigation Links -->
      <nav class="flex-1 overflow-y-auto px-3 py-3 space-y-1.5 focus:outline-none">
        @for (item of navItems; track item.route) {
          <a
            [routerLink]="item.route"
            routerLinkActive="active-nav-item"
            [routerLinkActiveOptions]="{ exact: item.route === '/dashboard' || item.route === '/pos' }"
            [title]="collapsed() ? item.label : ''"
            class="group flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium text-[#B9AFC2] hover:bg-[#30213D] hover:text-[#F4EFF8] transition-all duration-150"
          >
            <!-- Nav Icon -->
            <span
              class="w-6 h-6 flex items-center justify-center flex-shrink-0 text-[#B9AFC2] group-hover:text-[#D99B32] transition-colors"
              [innerHTML]="item.iconSvg"
            ></span>

            @if (!collapsed()) {
              <div class="flex-1 flex items-center justify-between overflow-hidden">
                <span class="truncate">{{ item.label }}</span>
                @if (item.badge) {
                  <span
                    [ngClass]="getBadgeClass(item.badgeVariant)"
                    class="text-[10px] px-2 py-0.5 rounded-full font-bold shadow-xs truncate"
                  >
                    {{ item.badge }}
                  </span>
                }
              </div>
            }
          </a>
        }
      </nav>

      <!-- Lower Perfume Showcase & User Bar -->
      <div class="p-3 border-t border-[#453157] space-y-3 flex-shrink-0 bg-[#171020]/40">
        @if (!collapsed()) {
          <app-perfume-showcase />
        }

        <!-- Authenticated Session Quick Info -->
        <div class="flex items-center justify-between p-2 rounded-lg bg-[#30213D]/50 border border-[#453157]/40 text-xs">
          <div class="flex items-center gap-2 overflow-hidden">
            <div class="w-7 h-7 rounded-full bg-[#F2BE45] text-[#1C1426] flex items-center justify-center font-bold text-xs flex-shrink-0 shadow-sm">
              👑
            </div>
            @if (!collapsed()) {
              <div class="overflow-hidden">
                <p class="font-semibold text-[#F4EFF8] truncate">مشغل النظام</p>
                <p class="text-[10px] text-[#D99B32] font-mono">Role: Admin</p>
              </div>
            }
          </div>
        </div>
      </div>
    </aside>
  `,
  styles: [`
    .active-nav-item {
      background-color: #F2BE45 !important;
      color: #1C1426 !important;
      font-weight: 600 !important;
      box-shadow: 0 2px 10px rgba(242, 190, 69, 0.3) !important;
    }
    .active-nav-item span {
      color: #1C1426 !important;
    }
    .active-nav-item svg {
      stroke: #1C1426 !important;
    }
  `]
})
export class SidebarComponent {
  readonly collapsed = input<boolean>(false);
  readonly toggleCollapse = output<void>();

  readonly navItems: NavItem[] = [
    {
      label: 'الرئيسية',
      sublabel: 'Dashboard',
      route: '/dashboard',
      iconSvg: '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/></svg>'
    },
    {
      label: 'نقطة البيع (الكاشير)',
      sublabel: 'POS Register',
      route: '/pos',
      iconSvg: '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"/></svg>'
    },
    {
      label: 'سجل المبيعات',
      sublabel: 'Sales History',
      route: '/sales',
      iconSvg: '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01"/></svg>'
    },
    {
      label: 'آجل المبيعات',
      sublabel: 'Sales Credit',
      route: '/sales/credit',
      iconSvg: '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"/></svg>'
    },
    {
      label: 'دليل المنتجات',
      sublabel: 'Products',
      route: '/products',
      iconSvg: '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"/></svg>'
    },
    {
      label: 'مراقبة المخزون',
      sublabel: 'Inventory',
      route: '/inventory',
      iconSvg: '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 17V7m0 10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h2a2 2 0 012 2m0 10a2 2 0 002 2h2a2 2 0 002-2V7a2 2 0 00-2-2h-2a2 2 0 00-2 2m0 10V7m6 10a2 2 0 002 2h2a2 2 0 002-2V7a2 2 0 00-2-2h-2a2 2 0 00-2 2"/></svg>'
    },
    {
      label: 'المشتريات والتوريد',
      sublabel: 'Purchases',
      route: '/purchases',
      iconSvg: '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 4H6a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-2m-4-1v8m0 0l3-3m-3 3L9 8m-5 5h2.586a1 1 0 01.707.293l2.414 2.414a1 1 0 00.707.293h3.172a1 1 0 00.707-.293l2.414-2.414A1 1 0 0116.586 13H19"/></svg>'
    },
    {
      label: 'سجل العملاء',
      sublabel: 'Customers',
      route: '/customers',
      iconSvg: '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"/></svg>'
    },
    {
      label: 'التصنيفات',
      sublabel: 'Categories',
      route: '/categories',
      iconSvg: '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"/></svg>'
    },
    {
      label: 'الموردين',
      sublabel: 'Suppliers',
      route: '/suppliers',
      iconSvg: '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"/></svg>'
    },
    {
      label: 'المرتجعات',
      sublabel: 'Returns',
      route: '/returns',
      iconSvg: '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6"/></svg>',
      badge: 'معلق',
      badgeVariant: 'warning'
    },
    {
      label: 'إعدادات النظام',
      sublabel: 'Settings',
      route: '/settings',
      iconSvg: '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/></svg>'
    }
  ];

  getBadgeClass(variant?: 'warning' | 'danger' | 'info'): string {
    switch (variant) {
      case 'warning':
        return 'bg-[#78350F] text-[#FCD34D] border border-[#F59E0B]';
      case 'danger':
        return 'bg-[#7F1D1D] text-[#FCA5A5] border border-[#EF4444]';
      case 'info':
      default:
        return 'bg-[#30213D] text-[#F2BE45] border border-[#D99B32]';
    }
  }
}
