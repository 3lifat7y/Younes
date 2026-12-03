import {
  Component,
  inject,
  OnInit,
  signal,
  computed
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { SettingsService } from '../../core/services/settings.service';
import { InactivityLockService } from '../../core/services/inactivity-lock.service';
import { ToastService } from '../../core/services/toast.service';
import { AuthService } from '../../core/services/auth.service';
import { PrintingConfigurationService } from '../../core/services/printing-configuration.service';
import { PrintManagerService } from '../../core/services/print-manager.service';
import { PrintAgentService } from '../../core/services/print-agent.service';

/**
 * Settings Overview Screen Component
 * Central navigation hub for system security, operational parameters, and printer management.
 * Displays active system operator status (Admin), navigates to Shared System PIN mutation,
 * manages inactivity auto-lock duration, and configures native browser printing.
 * Reference: Implementation-Plans/Frontend/16-SETTINGS/SCREENS/SETTINGS-OVERVIEW-SCREEN.md
 */
@Component({
  selector: 'app-settings-overview',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="p-4 md:p-8 max-w-5xl mx-auto space-y-6" dir="rtl">
      <!-- Screen Header -->
      <div class="border-b border-[#453157] pb-4">
        <h1 class="text-xl md:text-2xl font-bold text-[#F4EFF8] flex items-center gap-2.5">
          <svg class="w-6 h-6 text-[#F2BE45]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
          <span>إعدادات النظام والأمان</span>
        </h1>
        <p class="text-xs md:text-sm text-[#B9AFC2] mt-1">
          إدارة إعدادات الأمان، إعدادات الطباعة المباشرة عبر المتصفح، وضبط مدة القفل التلقائي (يونس للعطور ومستحضرات التجميل)
        </p>
      </div>

      <!-- System Operator Status Card -->
      <div class="p-5 md:p-6 rounded-2xl bg-[#1C1426] border border-[#453157] shadow-xl space-y-4 text-xs">
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[#453157]/60 pb-3">
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 rounded-xl bg-[#F2BE45] text-[#1C1426] flex items-center justify-center font-bold text-lg shadow-md">
              <svg class="w-5 h-5 text-[#1C1426]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/></svg>
            </div>
            <div>
              <span class="text-[#B9AFC2] text-[11px]">جلسة العمل الحالية:</span>
              <div class="flex items-center gap-2 mt-0.5">
                <p class="text-base font-bold text-[#F4EFF8]">
                  {{ currentUser()?.fullName || currentUser()?.username || 'مشغل النظام (System Operator)' }}
                </p>
                <a
                  routerLink="/settings/profile"
                  class="min-h-[32px] px-3 py-1 rounded-lg bg-[#F2BE45]/15 text-[#F2BE45] hover:bg-[#F2BE45]/25 border border-[#F2BE45]/30 text-xs font-semibold transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                  title="تعديل الاسم والبيانات الشخصية"
                >
                  <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"/></svg>
                  <span>تعديل الاسم والبيانات</span>
                </a>
              </div>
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
              رقم الهاتف المحمول وكلمة المرور الشخصية للمشغل الحالي.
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

      <!-- Settings Cards Grid -->
      <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
        <!-- Card 1: Super Admin / General Manager Profile (Admin Only) -->
        @if (isAdmin()) {
          <div class="p-6 rounded-2xl bg-[#1C1426] border border-[#453157] hover:border-[#F2BE45]/70 transition-all shadow-lg flex flex-col justify-between space-y-4">
            <div class="space-y-3">
              <div class="flex items-center gap-3">
                <div class="w-10 h-10 rounded-xl bg-[#30213D] text-[#F2BE45] flex items-center justify-center shrink-0">
                  <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/></svg>
                </div>
                <div>
                  <h2 class="text-base font-bold text-[#F4EFF8]">بيانات المدير العام</h2>
                  <span class="text-[11px] text-[#D99B32] font-semibold">تعديل الاسم المعروض والحساب</span>
                </div>
              </div>
              <p class="text-xs text-[#B9AFC2] leading-relaxed">
                تعديل الاسم المعروض للمدير العام (Super Admin) ورقم هاتف الدخول وكلمة المرور من خلال صفحة إدارة مخصصة ومحمية.
              </p>
            </div>

            <div class="pt-2">
              <a
                [routerLink]="['/settings/users', currentUser()?.id || 1, 'edit']"
                class="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-xl bg-[#F2BE45] hover:bg-[#D99B32] text-[#1C1426] text-xs sm:text-sm font-bold transition-colors shadow-md cursor-pointer"
              >
                <span>تعديل بيانات المدير العام</span>
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14 5l7 7m0 0l-7 7m7-7H3"/></svg>
              </a>
            </div>
          </div>
        }

        <!-- Card 2: Configurable Auto Lock Duration -->
        <div class="p-6 rounded-2xl bg-[#1C1426] border border-[#453157] hover:border-[#F2BE45]/70 transition-all shadow-lg flex flex-col justify-between space-y-4 auto-lock-card">
          <div class="space-y-4">
            <!-- Header -->
            <div class="flex items-center justify-between gap-3 flex-wrap">
              <div class="flex items-center gap-3">
                <div class="w-10 h-10 rounded-xl bg-[#30213D] text-[#F2BE45] flex items-center justify-center shrink-0">
                  <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                </div>
                <div>
                  <h2 class="text-base font-bold text-[#F4EFF8]">مدة القفل التلقائي بعد عدم النشاط</h2>
                  <span class="text-[11px] text-[#D99B32] font-semibold">حماية محطة نقطة البيع</span>
                </div>
              </div>
              <span class="active-duration-badge px-2.5 py-1 rounded-full bg-[#F2BE45]/15 text-[#F2BE45] text-xs font-bold border border-[#F2BE45]/30">
                المدة النشطة: {{ activeDuration() }} دقيقة
              </span>
            </div>

            <p class="text-xs text-[#B9AFC2] leading-relaxed">
              تحديد مدة عدم النشاط المطلوبة لقفل المحطة تلقائياً. يتم إعادة تشغيل المؤقت فوراً وتطبيقه على جميع الشاشات.
            </p>

            <!-- Predefined Duration Pills -->
            <div class="space-y-2">
              <label class="block text-[11px] font-semibold text-[#B9AFC2]">
                اختر مدة جاهزة (بالدقائق):
              </label>
              <div class="grid grid-cols-3 sm:grid-cols-6 gap-2">
                @for (d of predefinedDurations; track d) {
                  <button
                    type="button"
                    (click)="selectPredefined(d)"
                    [class.bg-[#F2BE45]]="selectedDuration() === d"
                    [class.text-[#1C1426]]="selectedDuration() === d"
                    [class.font-black]="selectedDuration() === d"
                    [class.border-[#F2BE45]]="selectedDuration() === d"
                    [class.shadow-md]="selectedDuration() === d"
                    [class.bg-[#30213D]]="selectedDuration() !== d"
                    [class.text-[#F4EFF8]]="selectedDuration() !== d"
                    [class.border-[#453157]]="selectedDuration() !== d"
                    class="py-2 px-2.5 rounded-xl border text-xs font-bold transition-all text-center hover:border-[#F2BE45]/60 cursor-pointer duration-pill"
                    [attr.data-duration]="d"
                  >
                    {{ d }} د
                  </button>
                }
              </div>
            </div>

            <!-- Custom Duration Input -->
            <div class="space-y-1.5">
              <label for="customLockDuration" class="block text-[11px] font-semibold text-[#B9AFC2]">
                أو أدخل مدة مخصصة (1 إلى 180 دقيقة):
              </label>
              <div class="relative flex items-center">
                <input
                  id="customLockDuration"
                  type="number"
                  min="1"
                  max="180"
                  [value]="selectedDuration()"
                  (input)="onCustomInputChange($event)"
                  placeholder="مثال: 45"
                  class="w-full px-3.5 py-2.5 rounded-xl bg-[#100B18] border border-[#453157] text-[#F4EFF8] text-xs font-bold focus:border-[#F2BE45] focus:outline-none transition-colors"
                />
                <span class="absolute left-3 text-xs text-[#B9AFC2] pointer-events-none">دقيقة</span>
              </div>
              @if (validationError()) {
                <p class="validation-error-msg text-[11px] text-[#EF4444] font-medium flex items-center gap-1.5">
                  <svg class="w-3.5 h-3.5 text-[#EF4444] shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg>
                  <span>{{ validationError() }}</span>
                </p>
              }
            </div>
          </div>

          <!-- Save Button -->
          <div class="pt-2">
            <button
              type="button"
              (click)="saveAutoLockDuration()"
              [disabled]="isSaving() || !!validationError()"
              class="btn-save-duration w-full sm:w-auto min-h-[40px] inline-flex items-center justify-center gap-2 px-5 py-2 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-xs sm:text-sm font-bold transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer shadow-sm"
            >
              @if (isSaving()) {
                <span class="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                <span>جاري الحفظ...</span>
              } @else {
                <span>حفظ وتفعيل المدة</span>
              }
            </button>
          </div>
        </div>

        <!-- Card 2.5: Database Backup (Admin Only) -->
        @if (isAdmin()) {
          <div class="p-6 rounded-2xl bg-[#1C1426] border border-[#453157] hover:border-[#F2BE45]/70 transition-all shadow-lg flex flex-col justify-between space-y-4 md:col-span-2">
            <div class="flex flex-wrap items-center justify-between gap-4">
              <div class="flex items-center gap-3">
                <div class="w-10 h-10 rounded-xl bg-[#30213D] text-[#F2BE45] flex items-center justify-center shrink-0">
                  <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4m0 5c0 2.21-3.582 4-8 4s-8-1.79-8-4" />
                  </svg>
                </div>
                <div>
                  <h2 class="text-base font-bold text-[#F4EFF8]">النسخ الاحتياطي لقاعدة البيانات</h2>
                  <p class="text-xs text-[#B9AFC2] mt-0.5">
                    حفظ وتنزيل نسخة احتياطية كاملة ومضغوطة (ZIP) من جميع بيانات النظام (المنتجات، المخزون، الفواتير، العملاء، المشتريات، والحسابات) على جهازك مباشرة.
                  </p>
                </div>
              </div>

              <button
                type="button"
                id="btn-download-db-backup"
                (click)="downloadDatabaseBackup()"
                [disabled]="isBackingUp()"
                class="min-h-[42px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#F2BE45] hover:bg-[#D99B32] disabled:opacity-50 text-[#1C1426] text-xs sm:text-sm font-bold transition-all shadow-md cursor-pointer shrink-0"
              >
                @if (isBackingUp()) {
                  <span class="inline-block w-4 h-4 border-2 border-[#1C1426] border-t-transparent rounded-full animate-spin"></span>
                  <span>جاري تجهيز النسخة...</span>
                } @else {
                  <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  <span>تحميل نسخة من الداتابيز</span>
                }
              </button>
            </div>
          </div>
        }

        <!-- Card 3: Dedicated Native Browser Printing Configuration Section (إعدادات الطباعة المباشرة) -->
        <div class="p-6 rounded-2xl bg-[#1C1426] border border-[#453157] hover:border-[#F2BE45]/70 transition-all shadow-lg space-y-6 text-xs md:col-span-2">
          <!-- Section Header -->
          <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[#453157]/60 pb-4">
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 rounded-xl bg-[#30213D] text-[#F2BE45] flex items-center justify-center shrink-0">
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4H7v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"/></svg>
              </div>
              <div>
                <h2 class="text-base font-bold text-[#F4EFF8]">إعدادات وتفضيلات الطباعة (الطباعة المباشرة عبر المتصفح)</h2>
                <span class="text-[11px] text-[#4ADE80] font-semibold">نظام الطباعة القياسي Native Browser Printing - خفيف، مباشر، وبدون برامج وسيطة</span>
              </div>
            </div>

            <!-- Architecture Badge & Print Agent Live Status -->
            <div class="flex items-center gap-2 flex-wrap">
              @if (printAgent.isAvailable()) {
                <span class="px-3 py-1.5 rounded-full bg-[#14532D] text-[#4ADE80] font-bold border border-[#22C55E]/40 flex items-center gap-1.5">
                  <span class="w-2 h-2 rounded-full bg-[#4ADE80] animate-pulse"></span>
                  <span>وكيل الطباعة الصامتة متصل (Younes.PrintAgent)</span>
                </span>
              } @else {
                <span class="px-3 py-1.5 rounded-full bg-[#78350F]/60 text-[#FCD34D] font-bold border border-[#F59E0B]/40 flex items-center gap-1.5">
                  <span class="w-2 h-2 rounded-full bg-[#F59E0B]"></span>
                  <span>الطباعة عبر المتصفح (وكيل الطباعة غير متصل)</span>
                </span>
              }
              <button
                type="button"
                (click)="refreshPrintAgent()"
                [disabled]="printAgent.isChecking()"
                class="px-3 py-1.5 rounded-full bg-[#30213D] hover:bg-[#453157] text-[#F4EFF8] border border-[#453157] font-semibold cursor-pointer disabled:opacity-50"
                title="إعادة فحص اتصال وكيل الطباعة المحلي"
              >
                {{ printAgent.isChecking() ? 'جاري الفحص...' : 'تحديث الطابعات' }}
              </button>
            </div>
          </div>

          <!-- Architecture Information Box -->
          <div class="p-3.5 rounded-xl bg-[#30213D]/60 border border-[#453157] text-[#B9AFC2] leading-relaxed space-y-1.5 text-xs">
            <div class="flex items-center gap-2 text-[#F2BE45] font-bold">
              <svg class="w-4 h-4 text-[#F2BE45]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
              <span>معمارية الطباعة المعتمدة في النظام:</span>
            </div>
            <p>
              يستخدم النظام نافذة الطباعة القياسية للمتصفح (<code class="text-[#F2BE45] font-mono">window.print()</code>) مع تنسيق تلقائي لعزل المحتوى عبر أنماط <code class="text-[#F2BE45] font-mono">&#64;media print</code> و <code class="text-[#F2BE45] font-mono">&#64;page</code>:
            </p>
            <ul class="list-disc list-inside space-y-1 pr-2 text-[11px] text-[#F4EFF8]">
              <li><strong>فواتير المبيعات:</strong> طباعة رول حراري مستمر 80 مم (عرض طباعة 72 مم) مع حساب تلقائي لارتفاع الفاتورة وإخفاء قوائم النظام تماماً.</li>
              <li><strong>ملصقات الباركود:</strong> طباعة ملصقات حرارية لاصقة (38×25 مم ملصقان مدمجان أو فردي، و50×30 مم للعلب) مع قراءة ضوئية فائقة الدقة.</li>
              <li><strong>تقارير المبيعات:</strong> طباعة تقارير المبيعات الشاملة بمقاس A4 بدقة ونقاء عالي.</li>
            </ul>
          </div>

          <!-- Grid: Receipt Printing & Barcode Printing Preferences -->
          <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
            <!-- Receipt Printer Options -->
            <div class="p-4 rounded-xl bg-[#100B18] border border-[#453157] space-y-4">
              <div class="flex items-center justify-between border-b border-[#453157]/40 pb-2">
                <div class="flex items-center gap-2">
                  <svg class="w-4 h-4 text-[#F2BE45]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>
                  <h3 class="font-bold text-[#F4EFF8] text-sm">فواتير المبيعات (Thermal Receipt 80mm)</h3>
                </div>
                <span class="text-[10px] px-2 py-0.5 rounded bg-[#F2BE45]/15 text-[#F2BE45] font-bold border border-[#F2BE45]/30">
                  DEC-07 (80مم)
                </span>
              </div>

              <div class="space-y-2 text-[11px]">
                <label for="receiptPrinterSelect" class="block font-semibold text-[#B9AFC2]">طابعة الفواتير المخصصة (Younes.PrintAgent):</label>
                <select
                  id="receiptPrinterSelect"
                  [value]="selectedReceiptPrinter() || ''"
                  (change)="onReceiptPrinterChange($event)"
                  class="w-full px-2.5 py-2 rounded-lg bg-[#1C1426] border border-[#453157] text-[#F4EFF8] text-xs font-medium focus:border-[#F2BE45] focus:outline-none"
                >
                  <option value="" [selected]="!selectedReceiptPrinter()">-- الطباعة عبر نافذة المتصفح --</option>
                  @for (p of printAgent.printers(); track p.name) {
                    <option [value]="p.name" [selected]="selectedReceiptPrinter() === p.name">
                      {{ p.name }} ({{ p.portName || 'Local' }} - {{ p.statusText }})
                    </option>
                  }
                  @if (selectedReceiptPrinter() && !hasPrinterInAgentList(selectedReceiptPrinter())) {
                    <option [value]="selectedReceiptPrinter()" [selected]="true">{{ selectedReceiptPrinter() }} (محفوظة)</option>
                  }
                </select>
              </div>

              <div class="grid grid-cols-2 gap-3 text-[11px]">
                <div>
                  <label class="block font-semibold text-[#B9AFC2] mb-1">عرض ورق الإيصال:</label>
                  <input
                    type="text"
                    readonly
                    value="80 مم (عرض الطباعة 72 مم)"
                    class="w-full px-2.5 py-2 rounded-lg bg-[#1C1426] border border-[#453157] text-[#F2BE45] text-xs font-bold cursor-not-allowed"
                  />
                </div>
                <div>
                  <label for="receiptCopiesInput" class="block font-semibold text-[#B9AFC2] mb-1">عدد النسخ الافتراضي:</label>
                  <input
                    id="receiptCopiesInput"
                    type="number"
                    min="1"
                    max="5"
                    [value]="selectedReceiptCopies()"
                    (input)="onReceiptCopiesChange($event)"
                    class="w-full px-2.5 py-2 rounded-lg bg-[#1C1426] border border-[#453157] text-[#F4EFF8] text-xs font-bold focus:border-[#F2BE45] focus:outline-none"
                  />
                </div>
              </div>

              <!-- Test Receipt Print Button -->
              <div class="pt-2">
                <button
                  type="button"
                  id="btn-test-receipt-print"
                  (click)="testReceiptPrint()"
                  class="w-full min-h-[40px] py-2 px-4 rounded-xl bg-[#30213D] hover:bg-[#453157] text-[#F4EFF8] font-bold text-xs border border-[#453157] hover:border-[#F2BE45] transition-all flex items-center justify-center gap-2 cursor-pointer shadow-sm"
                >
                  <svg class="w-4 h-4 text-[#F2BE45]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>
                  <span>تجربة طباعة فاتورة تجريبية (80مم)</span>
                </button>
              </div>
            </div>

            <!-- Barcode Printer Options -->
            <div class="p-4 rounded-xl bg-[#100B18] border border-[#453157] space-y-4">
              <div class="flex items-center justify-between border-b border-[#453157]/40 pb-2">
                <div class="flex items-center gap-2">
                  <svg class="w-4 h-4 text-[#F2BE45]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"/></svg>
                  <h3 class="font-bold text-[#F4EFF8] text-sm">ملصقات الباركود (Thermal Barcode Label)</h3>
                </div>
                <span class="text-[10px] px-2 py-0.5 rounded bg-[#F2BE45]/15 text-[#F2BE45] font-bold border border-[#F2BE45]/30">
                  DEC-01 (38×25 مم)
                </span>
              </div>

              <div class="space-y-2 text-[11px]">
                <label for="barcodePrinterSelect" class="block font-semibold text-[#B9AFC2]">طابعة الباركود المخصصة (Younes.PrintAgent):</label>
                <select
                  id="barcodePrinterSelect"
                  [value]="selectedBarcodePrinter() || ''"
                  (change)="onBarcodePrinterChange($event)"
                  class="w-full px-2.5 py-2 rounded-lg bg-[#1C1426] border border-[#453157] text-[#F4EFF8] text-xs font-medium focus:border-[#F2BE45] focus:outline-none"
                >
                  <option value="" [selected]="!selectedBarcodePrinter()">-- الطباعة عبر نافذة المتصفح --</option>
                  @for (p of printAgent.printers(); track p.name) {
                    <option [value]="p.name" [selected]="selectedBarcodePrinter() === p.name">
                      {{ p.name }} ({{ p.portName || 'Local' }} - {{ p.statusText }})
                    </option>
                  }
                  @if (selectedBarcodePrinter() && !hasPrinterInAgentList(selectedBarcodePrinter())) {
                    <option [value]="selectedBarcodePrinter()" [selected]="true">{{ selectedBarcodePrinter() }} (محفوظة)</option>
                  }
                </select>
              </div>

              <div class="grid grid-cols-2 gap-3 text-[11px]">
                <div>
                  <label for="barcodeRollSizeSelect" class="block font-semibold text-[#B9AFC2] mb-1">المقاس الافتراضي للملصق:</label>
                  <select
                    id="barcodeRollSizeSelect"
                    [value]="selectedBarcodeRollSize()"
                    (change)="onBarcodeRollSizeChange($event)"
                    class="w-full px-2.5 py-2 rounded-lg bg-[#1C1426] border border-[#453157] text-[#F4EFF8] text-xs font-medium focus:border-[#F2BE45] focus:outline-none"
                  >
                    <option value="38x25-double">38×25 مم (ملصقان مدمجان) [معتمد]</option>
                    <option value="38x25-single">38×25 مم (ملصق فردي كامل)</option>
                    <option value="50x30">50×30 مم (علب كرتونية)</option>
                  </select>
                </div>
                <div>
                  <label for="barcodeCopiesInput" class="block font-semibold text-[#B9AFC2] mb-1">عدد النسخ الافتراضي:</label>
                  <input
                    id="barcodeCopiesInput"
                    type="number"
                    min="1"
                    max="100"
                    [value]="selectedBarcodeCopies()"
                    (input)="onBarcodeCopiesChange($event)"
                    class="w-full px-2.5 py-2 rounded-lg bg-[#1C1426] border border-[#453157] text-[#F4EFF8] text-xs font-bold focus:border-[#F2BE45] focus:outline-none"
                  />
                </div>
              </div>

              <!-- Test Barcode Print Button -->
              <div class="pt-2">
                <button
                  type="button"
                  id="btn-test-barcode-print"
                  (click)="testBarcodePrint()"
                  class="w-full min-h-[40px] py-2 px-4 rounded-xl bg-[#30213D] hover:bg-[#453157] text-[#F4EFF8] font-bold text-xs border border-[#453157] hover:border-[#F2BE45] transition-all flex items-center justify-center gap-2 cursor-pointer shadow-sm"
                >
                  <svg class="w-4 h-4 text-[#F2BE45]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"/></svg>
                  <span>تجربة طباعة ملصق باركود تجريبي</span>
                </button>
              </div>
            </div>
          </div>

          <!-- Save Preferences Button -->
          <div class="flex items-center justify-between pt-2 border-t border-[#453157]/60 flex-wrap gap-3">
            <div class="text-[11px] text-[#B9AFC2]">
              @if (lastSavedTime()) {
                <span>آخر حفظ للإعدادات: {{ lastSavedTime() }}</span>
              } @else {
                <span>يتم حفظ تفضيلات الطباعة محلياً على هذا الجهاز في متصفحك (Workstation Storage).</span>
              }
            </div>

            <div class="flex items-center gap-3">
              <button
                type="button"
                id="btn-save-printer-settings"
                (click)="savePrinterSettings()"
                class="min-h-[40px] inline-flex items-center gap-2 px-6 py-2 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-xs sm:text-sm font-bold transition-all shadow-md cursor-pointer"
              >
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4"/></svg>
                <span>حفظ تفضيلات الطباعة</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Dedicated Isolated Test Receipt Container (Invisible on screen) -->
      <div id="thermal-receipt-isolated-container" class="thermal-receipt-isolated-print" dir="rtl" style="display: none;">
        <div class="isolated-header" style="text-align: center; padding-bottom: 3px;">
          <h1 style="margin: 0 0 2px 0; font-size: 16px; font-weight: 900; color: #000;">يونس للعطور ومستحضرات التجميل</h1>
          <div style="font-size: 11px; font-weight: 700; color: #444;">فاتورة مبيعات تجريبية - فحص الطباعة المباشرة</div>
        </div>
        <div style="border-bottom: 1px dashed #777; margin: 4px 0;"></div>
        <div style="display: flex; justify-content: space-between; font-size: 10px; font-weight: bold; padding: 2px 0;">
          <span>رقم الفاتورة: TEST-001</span>
          <span>التاريخ: {{ todayDateFormatted }}</span>
        </div>
        <div style="border-bottom: 1px dashed #777; margin: 4px 0;"></div>
        <div style="font-size: 11px; padding: 3px 0;">
          <div style="display: flex; justify-content: space-between; font-weight: bold;">
            <span>عطر رويال عود فاخر 100مل</span>
            <span>850.00 ج.م</span>
          </div>
          <div style="font-size: 9.5px; color: #555;">الكمية: 1 × 850.00 ج.م</div>
        </div>
        <div style="border-bottom: 1px dashed #777; margin: 4px 0;"></div>
        <div style="display: flex; justify-content: space-between; font-size: 13px; font-weight: 900; padding: 3px 0;">
          <span>الإجمالي:</span>
          <span>850.00 ج.م</span>
        </div>
        <div style="text-align: center; font-size: 10px; font-weight: bold; margin-top: 6px;">
          شكراً لتعاملكم مع يونس للعطور ومستحضرات التجميل
        </div>
      </div>

      <!-- Dedicated Isolated Test Barcode Container (Invisible on screen) -->
      <div id="barcode-isolated-print-container" [class]="'print-roll-' + selectedBarcodeRollSize()" dir="rtl" style="display: none;">
        <div class="thermal-label-page">
          <div class="label-half top-half" style="width: 38mm; padding: 0.5mm 1.2mm; box-sizing: border-box;">
            <div style="display: flex; justify-content: space-between; font-size: 5pt; font-weight: 800;">
              <span>يونس</span>
              <span style="font-family: monospace;">100001</span>
            </div>
            <div style="display: flex; justify-content: space-between; font-size: 4.8pt; font-weight: 700; margin-top: 3mm;">
              <span>عطر رويال عود فاخر</span>
              <span>850.00 ج.م</span>
            </div>
          </div>
          <div class="label-divider"></div>
          <div class="label-half bottom-half" style="width: 38mm; padding: 0.5mm 1.2mm; box-sizing: border-box;">
            <div style="display: flex; justify-content: space-between; font-size: 5pt; font-weight: 800;">
              <span>يونس</span>
              <span style="font-family: monospace;">100001</span>
            </div>
            <div style="display: flex; justify-content: space-between; font-size: 4.8pt; font-weight: 700; margin-top: 3mm;">
              <span>عطر رويال عود فاخر</span>
              <span>850.00 ج.م</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  `
})
export class SettingsOverviewComponent implements OnInit {
  private readonly settingsService = inject(SettingsService);
  private readonly inactivityLockService = inject(InactivityLockService);
  private readonly toastService = inject(ToastService);
  private readonly authService = inject(AuthService);
  private readonly printingConfigService = inject(PrintingConfigurationService);
  private readonly printManager = inject(PrintManagerService);
  readonly printAgent = inject(PrintAgentService);

  readonly currentUser = this.settingsService.currentUser;
  readonly isAdmin = computed(() => this.authService.isAdmin());
  readonly activeDuration = computed(() => this.inactivityLockService.timeoutMinutes());

  readonly predefinedDurations = [5, 10, 15, 20, 25, 30];
  readonly selectedDuration = signal<number>(this.inactivityLockService.timeoutMinutes());
  readonly validationError = signal<string | null>(null);
  readonly isSaving = signal<boolean>(false);
  readonly isBackingUp = signal<boolean>(false);

  readonly selectedReceiptCopies = signal<number>(1);
  readonly selectedBarcodeCopies = signal<number>(1);
  readonly selectedBarcodeRollSize = signal<string>('38x25-double');
  readonly selectedReceiptPrinter = signal<string | null>(null);
  readonly selectedBarcodePrinter = signal<string | null>(null);
  readonly lastSavedTime = signal<string | null>(null);

  readonly todayDateFormatted = new Date().toLocaleDateString('ar-EG', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });

  ngOnInit(): void {
    this.settingsService.getCurrentUser().subscribe();
    this.selectedDuration.set(this.inactivityLockService.timeoutMinutes());

    // Sync auto-lock from backend
    this.settingsService.getAutoLockSetting().subscribe({
      next: (setting) => {
        if (setting?.autoLockTimeoutMinutes) {
          this.selectedDuration.set(setting.autoLockTimeoutMinutes);
          this.inactivityLockService.updateDuration(setting.autoLockTimeoutMinutes, true);
        }
      },
      error: () => {}
    });

    // Initialize printer configuration from workstation storage
    this.syncPrinterSettingsFromStorage();
    void this.refreshPrintAgent();
  }

  async refreshPrintAgent(): Promise<void> {
    const ok = await this.printAgent.checkHealth();
    if (ok) {
      await this.printAgent.loadPrinters();
      const agentCfg = typeof this.printAgent.getConfig === 'function' ? await this.printAgent.getConfig() : null;
      if (agentCfg && (agentCfg.receiptPrinterName || agentCfg.barcodePrinterName)) {
        const currentLocal = this.printingConfigService.settings();
        const mergedReceipt = agentCfg.receiptPrinterName || currentLocal.receiptPrinterName;
        const mergedBarcode = agentCfg.barcodePrinterName || currentLocal.barcodePrinterName;
        this.printingConfigService.saveSettings({
          receiptPrinterName: mergedReceipt,
          barcodePrinterName: mergedBarcode,
          receiptCopies: agentCfg.receiptCopies || currentLocal.receiptCopies,
          barcodeRollSize: agentCfg.barcodeRollSize || currentLocal.barcodeRollSize,
          barcodeCopies: agentCfg.barcodeCopies || currentLocal.barcodeCopies
        });
        this.syncPrinterSettingsFromStorage();
      }
    }
  }

  hasPrinterInAgentList(name: string | null): boolean {
    if (!name) return false;
    return this.printAgent.printers().some((p) => p.name === name);
  }

  onReceiptPrinterChange(event: Event): void {
    const val = (event.target as HTMLSelectElement).value.trim();
    this.selectedReceiptPrinter.set(val || null);
  }

  onBarcodePrinterChange(event: Event): void {
    const val = (event.target as HTMLSelectElement).value.trim();
    this.selectedBarcodePrinter.set(val || null);
  }

  selectPredefined(minutes: number): void {
    this.validationError.set(null);
    this.selectedDuration.set(minutes);
  }

  downloadDatabaseBackup(): void {
    if (this.isBackingUp()) return;

    this.isBackingUp.set(true);
    this.settingsService.downloadDatabaseBackup().subscribe({
      next: (response) => {
        this.isBackingUp.set(false);
        const blob = response.body;
        if (!blob) {
          this.toastService.showError('تعذر إنشاء النسخة الاحتياطية لقاعدة البيانات');
          return;
        }

        const disposition = response.headers.get('Content-Disposition') || '';
        const match = /filename\*?=(?:UTF-8'')?["']?([^"';\n]+)["']?/i.exec(disposition);
        const fallbackName = `younes-pos-backup-${new Date().toISOString().slice(0, 10)}.zip`;
        const fileName = match?.[1] ? decodeURIComponent(match[1].trim()) : fallbackName;

        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);

        this.toastService.showSuccess('تم تحميل النسخة الاحتياطية لقاعدة البيانات بنجاح');
      },
      error: (err) => {
        this.isBackingUp.set(false);
        const detail = err.parsedError?.detail || 'تعذر تحميل النسخة الاحتياطية لقاعدة البيانات';
        this.toastService.showError(detail);
      }
    });
  }

  onCustomInputChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    const value = parseInt(input.value, 10);

    if (isNaN(value) || input.value.trim() === '') {
      this.validationError.set('يرجى إدخال مدة صحيحة بالدقائق');
      return;
    }

    if (value < 1 || value > 180) {
      this.validationError.set('يجب أن تكون مدة القفل التلقائي بين 1 و 180 دقيقة');
      this.selectedDuration.set(value);
      return;
    }

    this.validationError.set(null);
    this.selectedDuration.set(value);
  }

  saveAutoLockDuration(): void {
    const duration = this.selectedDuration();
    if (duration < 1 || duration > 180) {
      this.validationError.set('يجب أن تكون مدة القفل التلقائي بين 1 و 180 دقيقة');
      return;
    }

    this.isSaving.set(true);
    this.settingsService.updateAutoLockSetting(duration).subscribe({
      next: (res) => {
        const savedMinutes = res?.autoLockTimeoutMinutes || duration;
        this.inactivityLockService.updateDuration(savedMinutes, true);
        this.selectedDuration.set(savedMinutes);
        this.isSaving.set(false);
        this.toastService.showSuccess(`تم حفظ وتفعيل مدة القفل التلقائي (${savedMinutes} دقيقة) بنجاح`);
      },
      error: () => {
        this.isSaving.set(false);
        this.toastService.showError('تعذر حفظ إعداد القفل التلقائي في الخادم. يرجى المحاولة مرة أخرى.');
      }
    });
  }

  onReceiptCopiesChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    const copies = Math.max(1, Math.min(5, parseInt(input.value, 10) || 1));
    this.selectedReceiptCopies.set(copies);
  }

  onBarcodeCopiesChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    const copies = Math.max(1, Math.min(100, parseInt(input.value, 10) || 1));
    this.selectedBarcodeCopies.set(copies);
  }

  onBarcodeRollSizeChange(event: Event): void {
    const select = event.target as HTMLSelectElement;
    this.selectedBarcodeRollSize.set(select.value);
  }

  async savePrinterSettings(): Promise<void> {
    const payload = {
      receiptCopies: this.selectedReceiptCopies(),
      barcodeRollSize: this.selectedBarcodeRollSize(),
      barcodeCopies: this.selectedBarcodeCopies(),
      receiptPrinterName: this.selectedReceiptPrinter(),
      barcodePrinterName: this.selectedBarcodePrinter()
    };
    const saved = this.printingConfigService.saveSettings(payload);

    if (typeof this.printAgent.saveConfig === 'function' && (this.printAgent.isAvailable() || (await this.printAgent.checkHealth(1000)))) {
      await this.printAgent.saveConfig(payload);
    }

    if (saved) {
      this.lastSavedTime.set(new Date().toLocaleTimeString('ar-EG'));
      this.toastService.showSuccess('تم حفظ تفضيلات الطباعة بنجاح على هذه المحطة');
    } else {
      this.toastService.showError('تعذر حفظ تفضيلات الطباعة في المتصفح.');
    }
  }

  async testReceiptPrint(): Promise<void> {
    const printerName = this.selectedReceiptPrinter();
    if (printerName && this.printAgent.isAvailable()) {
      const res = await this.printAgent.printReceipt(printerName, 1, {
        storeName: 'يونس للعطور ومستحضرات التجميل',
        invoiceNumber: 'TEST-001',
        dateTimeLocal: this.todayDateFormatted,
        items: [{ productName: 'عطر رويال عود فاخر 100مل', quantity: 1, unitSellingPrice: 850 }],
        totalAmount: 850,
        paidAmount: 850,
        remainingAmount: 0
      });
      if (res?.success) {
        this.toastService.showSuccess(res.messageAr);
        return;
      }
      if (res && !res.success) {
        this.toastService.showError(res.messageAr);
        return;
      }
    }

    this.toastService.showSuccess('جاري فتح نافذة الطباعة لاختبار الفاتورة الحرارية...');
    this.printManager.printThermalReceipt('thermal-receipt-isolated-container');
  }

  async testBarcodePrint(): Promise<void> {
    const printerName = this.selectedBarcodePrinter();
    if (printerName && this.printAgent.isAvailable()) {
      const res = await this.printAgent.printBarcode(
        printerName,
        this.selectedBarcodeRollSize(),
        1,
        '100001',
        850,
        null,
        'عطر رويال عود فاخر',
        'يونس للعطور ومستحضرات التجميل'
      );
      if (res?.success) {
        this.toastService.showSuccess(res.messageAr);
        return;
      }
      if (res && !res.success) {
        this.toastService.showError(res.messageAr);
        return;
      }
    }

    this.toastService.showSuccess('جاري فتح نافذة الطباعة لاختبار ملصق الباركود...');
    this.printManager.printBarcodeLabels(this.selectedBarcodeRollSize());
  }

  private syncPrinterSettingsFromStorage(): void {
    const s = this.printingConfigService.settings();
    this.selectedReceiptCopies.set(s.receiptCopies);
    this.selectedBarcodeCopies.set(s.barcodeCopies);
    this.selectedBarcodeRollSize.set(s.barcodeRollSize);
    this.selectedReceiptPrinter.set(s.receiptPrinterName);
    this.selectedBarcodePrinter.set(s.barcodePrinterName);

    if (s.lastSavedAt) {
      try {
        this.lastSavedTime.set(new Date(s.lastSavedAt).toLocaleTimeString('ar-EG'));
      } catch {
        this.lastSavedTime.set(null);
      }
    }
  }
}
