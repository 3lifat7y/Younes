import {
  Component,
  inject,
  OnInit,
  signal
} from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { SettingsService } from '../../core/services/settings.service';
import { SystemHealthDto, UserProfileDto } from '../../core/models/settings.models';

/**
 * Settings Overview Screen Component
 * Central navigation hub for system security and operational parameters.
 * Displays active system operator status (Admin), navigates to Shared System PIN mutation,
 * and provides live .NET 10 LTS backend health diagnostics.
 * Reference: Implementation-Plans/Frontend/16-SETTINGS/SCREENS/SETTINGS-OVERVIEW-SCREEN.md
 */
@Component({
  selector: 'app-settings-overview',
  standalone: true,
  imports: [CommonModule, DatePipe, RouterLink],
  template: `
    <div class="p-4 md:p-8 max-w-5xl mx-auto space-y-6" dir="rtl">
      <!-- Screen Header -->
      <div class="border-b border-[#453157] pb-4">
        <h1 class="text-xl md:text-2xl font-bold text-[#F4EFF8] flex items-center gap-2.5">
          <span class="text-[#F2BE45]">⚙️</span>
          <span>إعدادات النظام والأمان</span>
        </h1>
        <p class="text-xs md:text-sm text-[#B9AFC2] mt-1">
          إدارة رمز PIN المشترك للنظام وفحص تفاصيل الخادم التشغيلي (يونس للعطور ومستحضرات التجميل)
        </p>
      </div>

      <!-- System Operator Status Card -->
      <div class="p-5 md:p-6 rounded-2xl bg-[#1C1426] border border-[#453157] shadow-xl space-y-4 text-xs">
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[#453157]/60 pb-3">
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 rounded-xl bg-[#F2BE45] text-[#1C1426] flex items-center justify-center font-bold text-lg shadow-md">
              👑
            </div>
            <div>
              <span class="text-[#B9AFC2] text-[11px]">جلسة العمل الحالية:</span>
              <p class="text-base font-bold text-[#F4EFF8]">
                {{ currentUser()?.username || 'مشغل النظام (System Operator)' }}
              </p>
            </div>
          </div>

          <div class="flex items-center gap-2">
            <span class="px-3 py-1 rounded-full bg-[#14532D] text-[#4ADE80] font-bold border border-[#22C55E]/40 flex items-center gap-1.5">
              <span class="w-2 h-2 rounded-full bg-[#4ADE80] animate-pulse"></span>
              <span>متصل بالخادم (Online)</span>
            </span>
            <span class="px-3 py-1 rounded-full bg-[#78350F] text-[#FCD34D] font-bold border border-[#F59E0B]/40">
              صلاحية موحدة: {{ currentUser()?.role || 'Admin' }}
            </span>
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[#B9AFC2]">
          <div class="space-y-1">
            <span class="font-medium text-[#F4EFF8]">طريقة الدخول المعتمدة:</span>
            <p class="text-[11px] leading-relaxed">
              رمز PIN المشترك للنظام (Shared System PIN - DEC-13). تسجيل الدخول بنمط المحطة الموحدة.
            </p>
          </div>
          <div class="space-y-1">
            <span class="font-medium text-[#F4EFF8]">نطاق الصلاحيات:</span>
            <p class="text-[11px] leading-relaxed">
              مشرف عام (Admin Role) - صلاحيات تشغيلية كاملة لنقاط البيع، المخزون، المشتريات، وسجل العملاء.
            </p>
          </div>
        </div>
      </div>

      <!-- Settings Navigation Cards Grid -->
      <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
        <!-- Card 1: Shared System PIN Mutation (DEC-13) -->
        <div class="p-6 rounded-2xl bg-[#1C1426] border border-[#453157] hover:border-[#F2BE45]/70 transition-all shadow-lg flex flex-col justify-between space-y-4">
          <div class="space-y-3">
            <div class="flex items-center gap-3">
              <span class="text-3xl p-2 rounded-xl bg-[#30213D] text-[#F2BE45]">🔒</span>
              <div>
                <h2 class="text-base font-bold text-[#F4EFF8]">الرمز السري المشترك (System PIN)</h2>
                <span class="text-[11px] text-[#D99B32] font-semibold">حماية الدخول التشغيلي</span>
              </div>
            </div>
            <p class="text-xs text-[#B9AFC2] leading-relaxed">
              تحديث وتعديل رمز PIN المشترك (6 إلى 8 أرقام) لجميع موظفي نقطة البيع. يسري الرمز الجديد فوراً على الجلسات اللاحقة.
            </p>
          </div>

          <div class="pt-2">
            <a
              routerLink="/settings/pin"
              class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#F2BE45] hover:bg-[#D99B32] text-[#1C1426] text-xs font-black transition-colors shadow-md cursor-pointer"
            >
              <span>إدارة رمز PIN المشترك</span>
              <span>←</span>
            </a>
          </div>
        </div>

        <!-- Card 2: Server Info & System Health -->
        <div class="p-6 rounded-2xl bg-[#1C1426] border border-[#453157] hover:border-[#60A5FA]/70 transition-all shadow-lg flex flex-col justify-between space-y-4">
          <div class="space-y-3">
            <div class="flex items-center gap-3">
              <span class="text-3xl p-2 rounded-xl bg-[#30213D] text-[#60A5FA]">ℹ️</span>
              <div>
                <h2 class="text-base font-bold text-[#F4EFF8]">معلومات الخادم والنظام</h2>
                <span class="text-[11px] text-[#60A5FA] font-semibold">فحص البيئة التشغيلية</span>
              </div>
            </div>
            <p class="text-xs text-[#B9AFC2] leading-relaxed">
              فحص صحة اتصال السيرفر (.NET 10 LTS)، وإصدار بيئة التشغيل، وتوقيت الخادم المعتمد (UTC / Cairo).
            </p>
          </div>

          <div class="pt-2">
            <button
              type="button"
              (click)="checkHealth()"
              class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#30213D] hover:bg-[#453157] text-[#60A5FA] hover:text-white border border-[#453157] text-xs font-bold transition-colors shadow-sm cursor-pointer"
            >
              @if (isCheckingHealth()) {
                <span class="inline-block w-3.5 h-3.5 border-2 border-[#60A5FA] border-t-transparent rounded-full animate-spin"></span>
              }
              <span>فحص حالة الاتصال والخادم</span>
              <span>🔍</span>
            </button>
          </div>
        </div>
      </div>

      <!-- Health Diagnostics Modal / Drawer Panel -->
      @if (healthModalOpen() && systemHealth()) {
        <div class="p-5 rounded-2xl bg-[#30213D] border border-[#60A5FA]/50 shadow-2xl animate-fade-in space-y-4 text-xs">
          <div class="flex items-center justify-between border-b border-[#453157] pb-2">
            <h3 class="font-bold text-[#F4EFF8] text-sm flex items-center gap-2">
              <span class="text-[#60A5FA]">🩺</span>
              <span>تقرير صحة الخادم والبيئة التشغيلية</span>
            </h3>
            <button
              type="button"
              (click)="healthModalOpen.set(false)"
              class="text-[#B9AFC2] hover:text-white font-bold cursor-pointer"
            >
              ✕
            </button>
          </div>

          <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
            <div class="p-3 rounded-lg bg-[#1C1426] border border-[#453157]">
              <span class="text-[#B9AFC2]">حالة السيرفر:</span>
              <p class="text-sm font-black text-[#4ADE80] mt-1">{{ systemHealth()?.status }}</p>
            </div>
            <div class="p-3 rounded-lg bg-[#1C1426] border border-[#453157]">
              <span class="text-[#B9AFC2]">إطار العمل:</span>
              <p class="text-sm font-black text-[#F4EFF8] font-mono mt-1">{{ systemHealth()?.framework }}</p>
            </div>
            <div class="p-3 rounded-lg bg-[#1C1426] border border-[#453157]">
              <span class="text-[#B9AFC2]">إصدار النظام:</span>
              <p class="text-sm font-black text-[#F2BE45] font-mono mt-1">v{{ systemHealth()?.version }}</p>
            </div>
            <div class="p-3 rounded-lg bg-[#1C1426] border border-[#453157]">
              <span class="text-[#B9AFC2]">توقيت الخادم:</span>
              <p class="text-xs font-mono text-[#B9AFC2] mt-1">
                {{ systemHealth()?.timestamp | date:'hh:mm a, dd/MM' }}
              </p>
            </div>
          </div>
        </div>
      }
    </div>
  `
})
export class SettingsOverviewComponent implements OnInit {
  private readonly settingsService = inject(SettingsService);

  readonly currentUser = this.settingsService.currentUser;
  readonly systemHealth = this.settingsService.systemHealth;
  readonly isCheckingHealth = signal<boolean>(false);
  readonly healthModalOpen = signal<boolean>(false);

  ngOnInit(): void {
    this.settingsService.getCurrentUser().subscribe();
  }

  checkHealth(): void {
    this.isCheckingHealth.set(true);
    this.settingsService.getHealth().subscribe({
      next: () => {
        this.isCheckingHealth.set(false);
        this.healthModalOpen.set(true);
      },
      error: () => {
        this.isCheckingHealth.set(false);
      }
    });
  }
}
