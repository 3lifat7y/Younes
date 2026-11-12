import {
  Component,
  OnInit,
  inject,
  signal
} from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { UsersService } from '../../core/services/users.service';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { UserSummaryDto } from '../../core/models/users.models';
import { UserPasswordResetModalComponent } from './user-password-reset-modal.component';

@Component({
  selector: 'app-users-management',
  standalone: true,
  imports: [
    CommonModule,
    DatePipe,
    FormsModule,
    RouterModule,
    UserPasswordResetModalComponent
  ],
  template: `
    <div class="space-y-5 pb-10" dir="rtl">
      <!-- Breadcrumb Navigation Bar -->
      <nav class="flex items-center gap-2 text-xs text-[#B9AFC2] select-none" aria-label="مسار التنقل">
        <a routerLink="/dashboard" class="hover:text-[#F2BE45] transition-colors">الرئيسية</a>
        <span>/</span>
        <a routerLink="/settings" class="hover:text-[#F2BE45] transition-colors">إعدادات النظام</a>
        <span>/</span>
        <span class="text-[#F2BE45] font-semibold">إدارة المستخدمين</span>
      </nav>

      <!-- Screen Header Card -->
      <div class="flex flex-wrap items-center justify-between gap-4 p-6 rounded-2xl bg-[#1C1426] border border-[#453157] shadow-xl">
        <div class="flex items-center gap-3.5">
          <div class="w-12 h-12 rounded-2xl bg-[#F2BE45]/15 border border-[#F2BE45]/30 flex items-center justify-center text-[#F2BE45]">
            <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
            </svg>
          </div>
          <div>
            <h1 class="text-xl font-bold text-[#F4EFF8] font-sans flex items-center gap-2.5">
              <span>إدارة المستخدمين وصلاحيات الأقسام</span>
              <span class="text-xs px-2.5 py-0.5 rounded-full bg-[#F2BE45]/20 text-[#F2BE45] border border-[#F2BE45]/30 font-medium">
                {{ totalCount() }} مستخدم
              </span>
            </h1>
            <p class="text-xs text-[#B9AFC2] mt-1">
              إدارة حسابات المشغلين وأرقام الهواتف وتوزيع صلاحيات الوصول إلى أقسام النظام المختلفة
            </p>
          </div>
        </div>

        <a
          routerLink="/settings/users/create"
          class="px-4 py-2.5 rounded-xl bg-[#F2BE45] hover:bg-[#D99B32] text-[#1C1426] text-sm font-bold transition-all shadow-lg hover:shadow-[#F2BE45]/20 flex items-center gap-2 cursor-pointer active:scale-95"
        >
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
          </svg>
          <span>إضافة مستخدم جديد</span>
        </a>
      </div>

      <!-- Filters & Search Toolbar -->
      <div class="p-4 rounded-xl bg-[#1C1426] border border-[#453157] shadow-md flex flex-wrap items-center justify-between gap-3">
        <!-- Search Input -->
        <div class="relative flex-1 min-w-[260px] max-w-md">
          <input
            type="text"
            [ngModel]="searchQuery()"
            (ngModelChange)="onSearchChange($event)"
            placeholder="بحث بالاسم أو رقم الهاتف..."
            class="w-full px-4 py-2.5 pr-10 bg-[#120B1A] border border-[#453157] rounded-xl text-[#F4EFF8] text-sm focus:outline-none focus:border-[#F2BE45] placeholder-[#6E5D7E]"
          />
          <div class="absolute right-3 top-1/2 -translate-y-1/2 text-[#B9AFC2]">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
        </div>

        <!-- Status Filter Buttons -->
        <div class="flex items-center gap-1.5 p-1 bg-[#120B1A] border border-[#453157] rounded-xl text-xs">
          <button
            type="button"
            (click)="setStatusFilter(undefined)"
            [ngClass]="statusFilter() === undefined ? 'bg-[#F2BE45] text-[#1C1426] font-bold' : 'text-[#B9AFC2] hover:text-[#F4EFF8]'"
            class="px-3 py-1.5 rounded-lg transition-all cursor-pointer"
          >
            الكل
          </button>
          <button
            type="button"
            (click)="setStatusFilter(true)"
            [ngClass]="statusFilter() === true ? 'bg-[#10B981] text-white font-bold' : 'text-[#B9AFC2] hover:text-[#F4EFF8]'"
            class="px-3 py-1.5 rounded-lg transition-all cursor-pointer"
          >
            نشط فقط
          </button>
          <button
            type="button"
            (click)="setStatusFilter(false)"
            [ngClass]="statusFilter() === false ? 'bg-[#EF4444] text-white font-bold' : 'text-[#B9AFC2] hover:text-[#F4EFF8]'"
            class="px-3 py-1.5 rounded-lg transition-all cursor-pointer"
          >
            معطل فقط
          </button>
        </div>
      </div>

      <!-- Users Table Card -->
      <div class="bg-[#1C1426] border border-[#453157] rounded-2xl shadow-xl overflow-hidden">
        @if (isLoading()) {
          <div class="p-12 text-center text-[#B9AFC2] flex flex-col items-center justify-center gap-3">
            <div class="w-8 h-8 border-3 border-[#F2BE45] border-t-transparent rounded-full animate-spin"></div>
            <p class="text-sm">جاري تحميل بيانات المستخدمين...</p>
          </div>
        } @else if (users().length === 0) {
          <div class="p-12 text-center text-[#B9AFC2] flex flex-col items-center justify-center gap-2">
            <svg class="w-12 h-12 text-[#6E5D7E]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
            <p class="text-sm font-semibold text-[#F4EFF8]">لم يتم العثور على أي مستخدمين</p>
            <p class="text-xs text-[#6E5D7E]">جرّب تغيير عبارة البحث أو الفلتر أعلاه</p>
          </div>
        } @else {
          <div class="overflow-x-auto">
            <table class="w-full text-right text-xs">
              <thead class="bg-[#231A30] border-b border-[#453157] text-[#B9AFC2] uppercase tracking-wider font-semibold">
                <tr>
                  <th class="px-5 py-3.5">المستخدم</th>
                  <th class="px-5 py-3.5">رقم الهاتف</th>
                  <th class="px-5 py-3.5">الدور</th>
                  <th class="px-5 py-3.5">الأقسام المصرح بها</th>
                  <th class="px-5 py-3.5">الحالة</th>
                  <th class="px-5 py-3.5">تاريخ الإنشاء</th>
                  <th class="px-5 py-3.5 text-center">الإجراءات</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-[#453157]/40">
                @for (user of users(); track user.id) {
                  <tr class="hover:bg-white/[0.02] transition-colors">
                    <!-- User Name & ID -->
                    <td class="px-5 py-4">
                      <div class="flex items-center gap-2.5">
                        <div
                          [ngClass]="user.role === 'Admin' ? 'bg-[#F2BE45]/20 text-[#F2BE45] border-[#F2BE45]/40' : 'bg-[#453157]/40 text-[#F4EFF8] border-[#453157]'"
                          class="w-9 h-9 rounded-xl border flex items-center justify-center font-bold text-xs shrink-0"
                        >
                          {{ user.fullName.charAt(0) || 'م' }}
                        </div>
                        <div>
                          <div class="font-bold text-sm text-[#F4EFF8] flex items-center gap-1.5">
                            <span>{{ user.fullName }}</span>
                            @if (isCurrentLoggedInUser(user.id)) {
                              <span class="text-[10px] px-1.5 py-0.5 rounded bg-[#F2BE45]/20 text-[#F2BE45] font-normal">
                                أنت
                              </span>
                            }
                          </div>
                          <div class="text-[11px] text-[#6E5D7E] mt-0.5">
                            #{{ user.id }}
                          </div>
                        </div>
                      </div>
                    </td>

                    <!-- Phone Number -->
                    <td class="px-5 py-4 font-mono text-sm text-[#F4EFF8]" dir="ltr">
                      {{ user.phoneNumber }}
                    </td>

                    <!-- Role -->
                    <td class="px-5 py-4">
                      @if (user.role === 'Admin') {
                        <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-[#F2BE45]/15 text-[#F2BE45] border border-[#F2BE45]/30">
                          <span>⭐</span>
                          <span>مشرف عام</span>
                        </span>
                      } @else {
                        <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-[#3b2d4c] text-[#F4EFF8] border border-[#453157]">
                          <span>👤</span>
                          <span>مشغل / كاشير</span>
                        </span>
                      }
                    </td>

                    <!-- Sections -->
                    <td class="px-5 py-4">
                      @if (user.role === 'Admin') {
                        <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-[#10B981]/15 text-[#10B981] border border-[#10B981]/30">
                          <span>✓</span>
                          <span>وصول كامل لكافة الأقسام</span>
                        </span>
                      } @else if (user.assignedSections && user.assignedSections.length > 0) {
                        <div class="flex flex-wrap gap-1 max-w-xs">
                          @for (sec of user.assignedSections; track sec) {
                            <span class="px-2 py-0.5 rounded text-[10px] font-medium bg-[#30213D] text-[#F2BE45] border border-[#F2BE45]/30">
                              {{ getSectionLabel(sec) }}
                            </span>
                          }
                        </div>
                      } @else {
                        <span class="text-[11px] text-[#EF4444] italic">
                          لا توجد أقسام مصرح بها
                        </span>
                      }
                    </td>

                    <!-- Status -->
                    <td class="px-5 py-4">
                      @if (user.isActive) {
                        <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-[#10B981]/15 text-[#10B981] border border-[#10B981]/30">
                          <span class="w-1.5 h-1.5 rounded-full bg-[#10B981] animate-pulse"></span>
                          <span>نشط</span>
                        </span>
                      } @else {
                        <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-[#EF4444]/15 text-[#EF4444] border border-[#EF4444]/30">
                          <span class="w-1.5 h-1.5 rounded-full bg-[#EF4444]"></span>
                          <span>معطل</span>
                        </span>
                      }
                    </td>

                    <!-- Created At -->
                    <td class="px-5 py-4 text-[#B9AFC2] text-xs">
                      {{ user.createdAtUtc | date:'yyyy/MM/dd' }}
                    </td>

                    <!-- Actions -->
                    <td class="px-5 py-4 text-center">
                      <div class="flex items-center justify-center gap-1">
                        <!-- Edit Button (Dedicated Page) -->
                        <a
                          [routerLink]="['/settings/users', user.id, 'edit']"
                          title="تعديل البيانات الأساسية"
                          class="p-2 rounded-lg text-[#B9AFC2] hover:text-[#F2BE45] hover:bg-[#F2BE45]/10 transition-colors inline-flex items-center justify-center cursor-pointer"
                        >
                          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                        </a>

                        <!-- Sections Button (Dedicated Page) -->
                        @if (user.role === 'Admin') {
                          <span
                            title="المشرف العام يمتلك وصولاً كاملاً تلقائياً"
                            class="p-2 rounded-lg text-[#B9AFC2] opacity-30 cursor-not-allowed inline-flex items-center justify-center"
                          >
                            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                            </svg>
                          </span>
                        } @else {
                          <a
                            [routerLink]="['/settings/users', user.id, 'permissions']"
                            title="تعديل صلاحيات الأقسام"
                            class="p-2 rounded-lg text-[#B9AFC2] hover:text-[#F2BE45] hover:bg-[#F2BE45]/10 transition-colors inline-flex items-center justify-center cursor-pointer"
                          >
                            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                            </svg>
                          </a>
                        }

                        <!-- Password Reset Button -->
                        <button
                          type="button"
                          (click)="openResetPasswordModal(user)"
                          title="إعادة تعيين كلمة المرور"
                          class="p-2 rounded-lg text-[#B9AFC2] hover:text-[#F2BE45] hover:bg-[#F2BE45]/10 transition-colors inline-flex items-center justify-center cursor-pointer"
                        >
                          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                          </svg>
                        </button>

                        <!-- Status Toggle Button -->
                        <button
                          type="button"
                          (click)="confirmToggleStatus(user)"
                          [disabled]="isCurrentLoggedInUser(user.id)"
                          [title]="user.isActive ? 'تعطيل الحساب' : 'تفعيل الحساب'"
                          [ngClass]="[
                            isCurrentLoggedInUser(user.id) ? 'opacity-30 cursor-not-allowed' : 'cursor-pointer',
                            user.isActive ? 'text-[#EF4444] hover:bg-[#EF4444]/10' : 'text-[#10B981] hover:bg-[#10B981]/10'
                          ]"
                          class="p-2 rounded-lg transition-colors inline-flex items-center justify-center"
                        >
                          @if (user.isActive) {
                            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
                            </svg>
                          } @else {
                            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                          }
                        </button>
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </div>

      <!-- Password Reset Modal -->
      @if (isResetPasswordModalOpen() && selectedUserForResetPassword()) {
        <app-user-password-reset-modal
          [user]="selectedUserForResetPassword()!"
          (closed)="closeResetPasswordModal()"
          (passwordReset)="onPasswordResetDone()"
        />
      }

      <!-- Status Toggle Confirmation Modal -->
      @if (isConfirmDeactivateOpen() && userToToggle()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
          <div class="w-full max-w-md bg-[#1C1426] border border-[#453157] shadow-2xl rounded-2xl overflow-hidden p-6 space-y-4">
            <div
              [ngClass]="userToToggle()!.isActive ? 'bg-[#EF4444]/15 text-[#EF4444]' : 'bg-[#10B981]/15 text-[#10B981]'"
              class="w-12 h-12 rounded-2xl flex items-center justify-center mx-auto"
            >
              <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>

            <div class="text-center space-y-1">
              <h3 class="text-lg font-bold text-[#F4EFF8]">
                {{ userToToggle()!.isActive ? 'تأكيد تعطيل حساب المستخدم' : 'تأكيد تفعيل حساب المستخدم' }}
              </h3>
              <p class="text-xs text-[#B9AFC2]">
                {{ userToToggle()!.isActive 
                   ? 'هل أنت متأكد من تعطيل هذا الحساب؟ لن يتمكن المستخدم من تسجيل الدخول إلى النظام حتى يُعاد تفعيله.'
                   : 'هل أنت متأكد من إعادة تفعيل هذا الحساب؟ سيتمكن المستخدم من تسجيل الدخول واستخدام صلاحياته مجدداً.' }}
              </p>
              <p class="text-sm font-semibold text-[#F2BE45] pt-1">
                {{ userToToggle()!.fullName }} ({{ userToToggle()!.phoneNumber }})
              </p>
            </div>

            <div class="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                (click)="cancelToggleStatus()"
                class="px-4 py-2 rounded-xl text-xs font-semibold text-[#B9AFC2] hover:text-[#F4EFF8] hover:bg-white/5 transition-colors cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="button"
                (click)="executeToggleStatus()"
                [ngClass]="userToToggle()!.isActive ? 'bg-[#EF4444] hover:bg-[#DC2626]' : 'bg-[#10B981] hover:bg-[#059669]'"
                class="px-5 py-2 rounded-xl text-xs font-bold text-white transition-all shadow-md cursor-pointer"
              >
                {{ userToToggle()!.isActive ? 'نعم، تعطيل الحساب' : 'نعم، تفعيل الحساب' }}
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `
})
export class UsersManagementComponent implements OnInit {
  private readonly usersService = inject(UsersService);
  private readonly authService = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  readonly users = signal<UserSummaryDto[]>([]);
  readonly totalCount = signal(0);
  readonly searchQuery = signal('');
  readonly statusFilter = signal<boolean | undefined>(undefined);
  readonly isLoading = signal(false);

  // Modals
  readonly isResetPasswordModalOpen = signal(false);
  readonly selectedUserForResetPassword = signal<UserSummaryDto | null>(null);

  readonly isConfirmDeactivateOpen = signal(false);
  readonly userToToggle = signal<UserSummaryDto | null>(null);

  private searchTimeout: any;

  private readonly sectionArabicMap: Record<string, string> = {
    'Dashboard': 'لوحة التحكم',
    'Sales': 'المبيعات',
    'Products': 'المنتجات',
    'Inventory': 'المخزون',
    'Purchases': 'المشتريات',
    'Categories': 'التصنيفات',
    'Customers': 'العملاء',
    'Settings': 'الإعدادات'
  };

  ngOnInit(): void {
    this.loadUsers();
  }

  loadUsers(): void {
    this.isLoading.set(true);
    const term = this.searchQuery();
    const active = this.statusFilter();

    this.usersService.getUsers(term, active, 1, 100).subscribe({
      next: (res) => {
        this.users.set(res.items);
        this.totalCount.set(res.totalCount);
        this.isLoading.set(false);
      },
      error: () => {
        this.isLoading.set(false);
        this.toast.showError('حدث خطأ أثناء تحميل قائمة المستخدمين');
      }
    });
  }

  onSearchChange(val: string): void {
    this.searchQuery.set(val);
    if (this.searchTimeout) {
      clearTimeout(this.searchTimeout);
    }
    this.searchTimeout = setTimeout(() => {
      this.loadUsers();
    }, 300);
  }

  setStatusFilter(status?: boolean): void {
    this.statusFilter.set(status);
    this.loadUsers();
  }

  getSectionLabel(key: string): string {
    return this.sectionArabicMap[key] || key;
  }

  isCurrentLoggedInUser(userId: number): boolean {
    return this.authService.userId() === userId;
  }

  // Reset Password
  openResetPasswordModal(user: UserSummaryDto): void {
    this.selectedUserForResetPassword.set(user);
    this.isResetPasswordModalOpen.set(true);
  }

  closeResetPasswordModal(): void {
    this.isResetPasswordModalOpen.set(false);
    this.selectedUserForResetPassword.set(null);
  }

  onPasswordResetDone(): void {
    this.closeResetPasswordModal();
  }

  // Toggle Status
  confirmToggleStatus(user: UserSummaryDto): void {
    if (this.isCurrentLoggedInUser(user.id)) {
      this.toast.showError('لا يمكنك تغيير حالة الحساب الخاص بك أثناء تسجيل الدخول');
      return;
    }
    this.userToToggle.set(user);
    this.isConfirmDeactivateOpen.set(true);
  }

  cancelToggleStatus(): void {
    this.isConfirmDeactivateOpen.set(false);
    this.userToToggle.set(null);
  }

  executeToggleStatus(): void {
    const user = this.userToToggle();
    if (!user) return;

    const newStatus = !user.isActive;
    this.usersService.toggleUserStatus(user.id, newStatus).subscribe({
      next: () => {
        this.toast.showSuccess(newStatus ? 'تم تفعيل حساب المستخدم بنجاح' : 'تم تعطيل حساب المستخدم بنجاح');
        this.cancelToggleStatus();
        this.loadUsers();
      },
      error: (err) => {
        const msg = err.error?.detail || err.error?.message || 'حدث خطأ أثناء تعديل حالة المستخدم';
        this.toast.showError(msg);
        this.cancelToggleStatus();
      }
    });
  }
}
