import { Component, signal, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet } from '@angular/router';
import { SidebarComponent } from '../sidebar/sidebar.component';
import { HeaderComponent } from '../topbar/header.component';
import { ToastContainerComponent } from '../../shared/components/toast/toast-container.component';
import { DrawerComponent } from '../../shared/components/drawer/drawer.component';

/**
 * Application Shell Component
 * Master authenticated layout shell housing the Sidebar, Header,
 * isolated scrollable Main Viewport (Deep Plum #100B18), and Toast container.
 * Seamlessly adapts layout width when the desktop sidebar collapses/expands.
 * Reference: Implementation-Plans/Frontend/05-SHARED-LAYOUT-AND-NAVIGATION/APPLICATION-SHELL-PLAN.md
 */
@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [
    CommonModule,
    RouterOutlet,
    SidebarComponent,
    HeaderComponent,
    ToastContainerComponent,
    DrawerComponent
  ],
  template: `
    <div class="h-screen w-full bg-[#100B18] text-[#F4EFF8] flex overflow-hidden select-none" dir="rtl">
      <!-- Toast Notifications Host -->
      <app-toast-container />

      <!-- Persistent Desktop Sidebar with Smooth Width Transition -->
      <div class="hidden lg:flex flex-shrink-0 transition-all duration-300">
        <app-sidebar [collapsed]="sidebarCollapsed()" (toggleCollapse)="toggleSidebar()" />
      </div>

      <!-- Mobile / Tablet Slide-out Drawer Sidebar -->
      @if (mobileMenuOpen()) {
        <div
          class="fixed inset-0 z-50 lg:hidden bg-[#100B18]/80 backdrop-blur-sm animate-fade-in"
          (click)="closeMobileMenu()"
        >
          <div
            class="fixed inset-y-0 right-0 w-72 max-w-full bg-[#1C1426] border-l border-[#453157] z-50 shadow-2xl flex flex-col justify-between"
            (click)="$event.stopPropagation()"
          >
            <app-sidebar [collapsed]="false" (toggleCollapse)="closeMobileMenu()" />
          </div>
        </div>
      }

      <!-- Main Operational Area (Header + Main Viewport Canvas - Adjusts automatically to sidebar width) -->
      <div class="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        <!-- Persistent Topbar Header with Centered Date/Time -->
        <app-header
          (menuToggle)="toggleMobileMenu()"
          (draftsClick)="openDraftsDrawer()"
        />

        <!-- Main Viewport Canvas (Deep Plum #100B18) -->
        <main class="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8 bg-[#100B18] focus:outline-none">
          <router-outlet />
        </main>
      </div>

      <!-- Active Drafts Drawer Shell (F7) -->
      <app-drawer
        [isOpen]="draftsDrawerOpen()"
        title="المسودات النشطة المعلقة (F7)"
        width="md"
        (closed)="closeDraftsDrawer()"
      >
        <div class="space-y-4">
          <p class="text-xs text-[#B9AFC2]">
            المسودات المحفوظة سيرفرياً دون التأثير على المخزون (DEC-04). يمكنك استئناف أي مسودة أو إلغاؤها.
          </p>
          <div class="p-4 rounded-xl bg-[#30213D] border border-[#453157] text-center text-xs text-[#B9AFC2]">
            جاهزة للربط مع متجر نقطة البيع في Phase 08.
          </div>
        </div>
      </app-drawer>
    </div>
  `
})
export class AppShellComponent {
  readonly sidebarCollapsed = signal<boolean>(false);
  readonly mobileMenuOpen = signal<boolean>(false);
  readonly draftsDrawerOpen = signal<boolean>(false);

  toggleSidebar(): void {
    this.sidebarCollapsed.update(prev => !prev);
  }

  toggleMobileMenu(): void {
    this.mobileMenuOpen.update(prev => !prev);
  }

  closeMobileMenu(): void {
    this.mobileMenuOpen.set(false);
  }

  openDraftsDrawer(): void {
    this.draftsDrawerOpen.set(true);
  }

  closeDraftsDrawer(): void {
    this.draftsDrawerOpen.set(false);
  }

  @HostListener('document:keydown', ['$event'])
  handleKeyboardShortcuts(event: KeyboardEvent): void {
    // F7 shortcut toggles active drafts drawer
    if (event.key === 'F7') {
      event.preventDefault();
      this.draftsDrawerOpen.update(open => !open);
    }
  }
}
