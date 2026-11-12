import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { UsersService } from '../../core/services/users.service';
import { ToastService } from '../../core/services/toast.service';
import { UserSummaryDto } from '../../core/models/users.models';

@Component({
  selector: 'app-user-edit',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  template: `
    <div class="max-w-3xl mx-auto space-y-6 pb-12" dir="rtl">
      <!-- Breadcrumb Navigation Bar -->
      <nav class="flex items-center gap-2 text-xs text-[#B9AFC2] select-none" aria-label="مسار التنقل">
        <a routerLink="/dashboard" class="hover:text-[#F2BE45] transition-colors">الرئيسية</a>
        <span>/</span>
        <a routerLink="/settings" class="hover:text-[#F2BE45] transition-colors">إعدادات النظام</a>
        <span>/</span>
        <a routerLink="/settings/users" class="hover:text-[#F2BE45] transition-colors">إدارة المستخدمين</a>
        <span>/</span>
        <span class="text-[#F2BE45] font-semibold">تعديل بيانات المستخدم</span>
      </nav>

      <!-- Page Header Card -->
      <div class="flex flex-wrap items-center justify-between gap-4 p-6 rounded-2xl bg-[#1C1426] border border-[#453157] shadow-xl">
        <div class="flex items-center gap-3.5">
          <div class="w-12 h-12 rounded-2xl bg-[#F2BE45]/15 border border-[#F2BE45]/30 flex items-center justify-center text-[#F2BE45]">
            <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
          </div>
          <div>
            <h1 class="text-xl font-bold text-[#F4EFF8] font-sans">
              تعديل بيانات المستخدم الأساسية
            </h1>
            <p class="text-xs text-[#B9AFC2] mt-1">
              تحديث الاسم الكامل ورقم الهاتف المحمول المسجل بحساب المستخدم
            </p>
          </div>
        </div>

        <button
          type="button"
          (click)="onCancel()"
          class="px-4 py-2 rounded-xl border border-[#453157] hover:bg-white/5 text-[#B9AFC2] hover:text-[#F4EFF8] text-xs font-semibold transition-all flex items-center gap-2"
        >
          <svg class="w-4 h-4 rotate-180" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
          <span>العودة لقائمة المستخدمين</span>
        </button>
      </div>

      <!-- Loading State -->
      @if (isLoading()) {
        <div class="p-16 text-center text-[#B9AFC2] bg-[#1C1426] border border-[#453157] rounded-2xl shadow-xl flex flex-col items-center justify-center gap-3">
          <div class="w-8 h-8 border-3 border-[#F2BE45] border-t-transparent rounded-full animate-spin"></div>
          <p class="text-sm">جاري تحميل بيانات المستخدم...</p>
        </div>
      } @else if (loadFailed()) {
        <div class="p-12 text-center text-[#B9AFC2] bg-[#1C1426] border border-[#EF4444]/40 rounded-2xl shadow-xl flex flex-col items-center justify-center gap-3">
          <div class="w-12 h-12 rounded-2xl bg-[#EF4444]/15 border border-[#EF4444]/30 flex items-center justify-center text-[#EF4444]">
            <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <p class="text-sm font-bold text-[#F4EFF8]">تعذر العثور على المستخدم المطلوب</p>
          <p class="text-xs text-[#B9AFC2]">قد يكون المستخدم قد حُذف أو أن المعرف غير صحيح.</p>
          <button
            type="button"
            routerLink="/settings/users"
            class="mt-2 px-4 py-2 rounded-xl bg-[#F2BE45] text-[#1C1426] text-xs font-bold"
          >
            الرجوع إلى إدارة المستخدمين
          </button>
        </div>
      } @else {
        <!-- Main Form -->
        <form [formGroup]="form" (ngSubmit)="onSubmit()" class="space-y-6">
          @if (errorMessage()) {
            <div class="p-4 rounded-xl bg-[#EF4444]/15 border border-[#EF4444] text-xs text-[#EF4444] flex items-center gap-2.5">
              <svg class="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <span class="font-medium">{{ errorMessage() }}</span>
            </div>
          }

          <!-- User Metadata Card -->
          <div class="p-5 rounded-2xl bg-[#1C1426] border border-[#453157] shadow-xl flex flex-wrap items-center justify-between gap-4">
            <div class="flex items-center gap-3">
              <div class="w-11 h-11 rounded-xl bg-[#30213D] border border-[#453157] flex items-center justify-center text-sm font-bold text-[#F2BE45]">
                #{{ user()?.id }}
              </div>
              <div>
                <p class="text-xs text-[#B9AFC2]">حالة الحساب والدور</p>
                <div class="flex items-center gap-2 mt-1">
                  @if (user()?.role === 'Admin') {
                    <span class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#F2BE45]/15 text-[#F2BE45] border border-[#F2BE45]/30">
                      ⭐ مشرف عام
                    </span>
                  } @else {
                    <span class="px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#3b2d4c] text-[#F4EFF8] border border-[#453157]">
                      👤 مشغل / كاشير
                    </span>
                  }

                  @if (user()?.isActive) {
                    <span class="px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#10B981]/15 text-[#10B981] border border-[#10B981]/30">
                      نشط
                    </span>
                  } @else {
                    <span class="px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#EF4444]/15 text-[#EF4444] border border-[#EF4444]/30">
                      معطل
                    </span>
                  }
                </div>
              </div>
            </div>

            <!-- Link to Permissions Page -->
            @if (user()?.role !== 'Admin') {
              <a
                [routerLink]="['/settings/users', user()?.id, 'permissions']"
                class="px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#30213D] hover:bg-[#453157] text-[#F2BE45] border border-[#453157] transition-all flex items-center gap-2"
              >
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
                <span>إدارة صلاحيات الأقسام لهذا المستخدم ←</span>
              </a>
            }
          </div>

          <!-- Edit Fields Card -->
          <div class="p-6 rounded-2xl bg-[#1C1426] border border-[#453157] shadow-xl space-y-4">
            <div class="flex items-center gap-2 pb-3 border-b border-[#453157]/60">
              <span class="w-2 h-2 rounded-full bg-[#F2BE45]"></span>
              <h2 class="text-sm font-bold text-[#F4EFF8]">البيانات الشخصية</h2>
            </div>

            <div class="space-y-4">
              <!-- Full Name -->
              <div>
                <label class="block text-xs font-semibold text-[#F2BE45] mb-1.5 text-right">
                  اسم المستخدم بالكامل <span class="text-[#EF4444]">*</span>
                </label>
                <input
                  type="text"
                  formControlName="fullName"
                  placeholder="مثال: أحمد محمود"
                  class="w-full px-4 py-2.5 bg-[#120B1A] border border-[#453157] rounded-xl text-[#F4EFF8] text-sm focus:outline-none focus:border-[#F2BE45] transition-colors"
                />
                @if (form.get('fullName')?.touched && form.get('fullName')?.invalid) {
                  <p class="text-[11px] text-[#EF4444] mt-1 font-medium">الاسم مطلوب (حرفين على الأقل وبحد أقصى 100 حرف).</p>
                }
              </div>

              <!-- Phone Number -->
              <div>
                <label class="block text-xs font-semibold text-[#F2BE45] mb-1.5 text-right">
                  رقم الهاتف المحمول (اسم الدخول) <span class="text-[#EF4444]">*</span>
                </label>
                <input
                  type="tel"
                  formControlName="phoneNumber"
                  dir="ltr"
                  placeholder="01001234567"
                  class="w-full px-4 py-2.5 bg-[#120B1A] border border-[#453157] rounded-xl text-[#F4EFF8] font-mono text-left text-sm focus:outline-none focus:border-[#F2BE45] transition-colors"
                />
                @if (form.get('phoneNumber')?.touched && form.get('phoneNumber')?.invalid) {
                  <p class="text-[11px] text-[#EF4444] mt-1 font-medium">يرجى إدخال رقم محمول مصري صحيح (11 رقماً يبدأ بـ 01).</p>
                }
              </div>
            </div>
          </div>

          <!-- Actions Bar -->
          <div class="flex items-center justify-end gap-3 p-4 rounded-2xl bg-[#1C1426] border border-[#453157] shadow-xl">
            <button
              type="button"
              (click)="onCancel()"
              [disabled]="isSubmitting()"
              class="px-5 py-2.5 rounded-xl text-xs font-semibold text-[#B9AFC2] hover:text-[#F4EFF8] hover:bg-white/5 transition-colors cursor-pointer"
            >
              إلغاء والعودة
            </button>

            <button
              type="submit"
              [disabled]="form.invalid || isSubmitting()"
              class="px-6 py-2.5 rounded-xl text-xs font-bold text-[#1C1426] bg-[#F2BE45] hover:bg-[#D99B32] disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg hover:shadow-[#F2BE45]/20 flex items-center gap-2 cursor-pointer active:scale-95"
            >
              @if (isSubmitting()) {
                <div class="w-4 h-4 border-2 border-[#1C1426] border-t-transparent rounded-full animate-spin"></div>
                <span>جاري حفظ التعديلات...</span>
              } @else {
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
                </svg>
                <span>حفظ التعديلات</span>
              }
            </button>
          </div>
        </form>
      }
    </div>
  `
})
export class UserEditComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly usersService = inject(UsersService);
  private readonly toast = inject(ToastService);

  readonly isLoading = signal<boolean>(true);
  readonly loadFailed = signal<boolean>(false);
  readonly isSubmitting = signal<boolean>(false);
  readonly errorMessage = signal<string>('');
  readonly user = signal<UserSummaryDto | null>(null);

  form!: FormGroup;
  userId!: number;

  ngOnInit(): void {
    this.initForm();
    const idParam = this.route.snapshot.paramMap.get('id');
    if (!idParam || isNaN(Number(idParam))) {
      this.loadFailed.set(true);
      this.isLoading.set(false);
      return;
    }

    this.userId = Number(idParam);
    this.loadUserData();
  }

  private initForm(): void {
    this.form = this.fb.group({
      fullName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
      phoneNumber: ['', [Validators.required, Validators.pattern(/^(?:\+?20|0020)?0?1[0125][0-9]{8}$/)]]
    });
  }

  private loadUserData(): void {
    this.isLoading.set(true);
    this.loadFailed.set(false);

    this.usersService.getUserById(this.userId).subscribe({
      next: (userData) => {
        this.user.set(userData);
        this.form.patchValue({
          fullName: userData.fullName,
          phoneNumber: userData.phoneNumber
        });
        this.isLoading.set(false);
      },
      error: () => {
        this.loadFailed.set(true);
        this.isLoading.set(false);
        this.toast.showError('تعذر تحميل بيانات المستخدم المطلوب');
      }
    });
  }

  onCancel(): void {
    if (this.form.dirty) {
      const confirmLeave = confirm('هل أنت متأكد من إلغاء التعديلات غير المحفوظة؟');
      if (!confirmLeave) return;
    }
    this.router.navigate(['/settings/users']);
  }

  onSubmit(): void {
    if (this.form.invalid || this.isSubmitting()) {
      this.form.markAllAsTouched();
      return;
    }

    this.isSubmitting.set(true);
    this.errorMessage.set('');

    const val = this.form.value;

    this.usersService.updateUser(this.userId, {
      fullName: val.fullName.trim(),
      phoneNumber: val.phoneNumber.trim()
    }).subscribe({
      next: () => {
        this.isSubmitting.set(false);
        this.toast.showSuccess('تم تحديث بيانات المستخدم بنجاح');
        this.router.navigate(['/settings/users']);
      },
      error: (err) => {
        this.isSubmitting.set(false);
        const detail = err.error?.detail || err.error?.message || 'حدث خطأ أثناء تعديل بيانات المستخدم.';
        this.errorMessage.set(detail);
        this.toast.showError(detail);
      }
    });
  }
}
