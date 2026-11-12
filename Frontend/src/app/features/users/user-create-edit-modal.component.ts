import { Component, EventEmitter, Input, OnInit, Output, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { UsersService } from '../../core/services/users.service';
import { ToastService } from '../../core/services/toast.service';
import { UserSummaryDto, SectionMetadataDto } from '../../core/models/users.models';

@Component({
  selector: 'app-user-create-edit-modal',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in" dir="rtl">
      <div class="w-full max-w-xl bg-[#1C1426] border border-[#453157] shadow-2xl rounded-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <!-- Header -->
        <div class="px-6 py-4 bg-[#231A30] border-b border-[#453157] flex items-center justify-between">
          <div class="flex items-center gap-2.5">
            <div class="w-9 h-9 rounded-xl bg-[#F2BE45]/15 border border-[#F2BE45]/30 flex items-center justify-center text-[#F2BE45]">
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
            </div>
            <div>
              <h3 class="text-lg font-bold text-[#F4EFF8] font-sans">
                {{ isEditMode ? 'تعديل بيانات المستخدم' : 'إضافة مستخدم جديد' }}
              </h3>
              <p class="text-xs text-[#B9AFC2]">
                {{ isEditMode ? 'تحديث الاسم ورقم الهاتف المصرح به' : 'إنشاء حساب مشغل جديد وتحديد الصلاحيات' }}
              </p>
            </div>
          </div>
          <button
            type="button"
            (click)="closed.emit()"
            class="text-[#B9AFC2] hover:text-[#F4EFF8] p-1.5 rounded-lg hover:bg-white/5 transition-colors"
          >
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <!-- Body -->
        <form [formGroup]="form" (ngSubmit)="onSubmit()" class="flex-1 overflow-y-auto p-6 space-y-4">
          <!-- Full Name -->
          <div>
            <label class="block text-xs font-semibold text-[#F2BE45] mb-1 text-right">
              اسم المستخدم بالكامل <span class="text-[#EF4444]">*</span>
            </label>
            <input
              type="text"
              formControlName="fullName"
              placeholder="مثال: أحمد محمود (كاشير)"
              class="w-full px-3.5 py-2.5 bg-[#120B1A] border border-[#453157] rounded-xl text-[#F4EFF8] text-sm focus:outline-none focus:border-[#F2BE45]"
            />
            @if (form.get('fullName')?.touched && form.get('fullName')?.invalid) {
              <p class="text-[11px] text-[#EF4444] mt-1">الاسم مطلوب (حرفين على الأقل).</p>
            }
          </div>

          <!-- Phone Number -->
          <div>
            <label class="block text-xs font-semibold text-[#F2BE45] mb-1 text-right">
              رقم الهاتف المحمول (اسم الدخول) <span class="text-[#EF4444]">*</span>
            </label>
            <input
              type="tel"
              formControlName="phoneNumber"
              dir="ltr"
              placeholder="رقم الهاتف المكون من 11 رقم"
              class="w-full px-3.5 py-2.5 bg-[#120B1A] border border-[#453157] rounded-xl text-[#F4EFF8] font-mono text-left text-sm placeholder:font-sans focus:outline-none focus:border-[#F2BE45]"
            />
            @if (form.get('phoneNumber')?.touched && form.get('phoneNumber')?.invalid) {
              <p class="text-[11px] text-[#EF4444] mt-1">يرجى إدخال رقم هاتف مصري صحيح (11 رقماً يبدأ بـ 01).</p>
            }
          </div>

          <!-- Initial Password (Create mode only) -->
          @if (!isEditMode) {
            <div>
              <label class="block text-xs font-semibold text-[#F2BE45] mb-1 text-right">
                كلمة المرور الأولية <span class="text-[#EF4444]">*</span>
              </label>
              <input
                type="password"
                formControlName="password"
                dir="ltr"
                placeholder="••••••••"
                class="w-full px-3.5 py-2.5 bg-[#120B1A] border border-[#453157] rounded-xl text-[#F4EFF8] font-mono text-left text-sm focus:outline-none focus:border-[#F2BE45]"
              />
              @if (form.get('password')?.touched && form.get('password')?.invalid) {
                <p class="text-[11px] text-[#EF4444] mt-1">كلمة المرور يجب ألا تقل عن 8 أحرف.</p>
              }
            </div>
          }

          <!-- Section Permissions Selector -->
          @if (!isEditMode) {
            <div class="pt-2">
              <div class="flex items-center justify-between mb-2">
                <label class="text-xs font-semibold text-[#F2BE45]">
                  الأقسام المصرح بالوصول إليها
                </label>
                <span class="text-[11px] text-[#B9AFC2]">
                  تحديد القسم يمنح كامل الصلاحيات بداخله
                </span>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                @for (sec of availableSections; track sec.key) {
                  <div
                    (click)="toggleSection(sec.key)"
                    [ngClass]="isSectionSelected(sec.key) ? 'border-[#F2BE45] bg-[#F2BE45]/10' : 'border-[#453157] bg-[#120B1A]'"
                    class="p-2.5 rounded-xl border cursor-pointer hover:border-[#F2BE45]/60 transition-all flex items-start gap-2.5 select-none"
                  >
                    <input
                      type="checkbox"
                      [checked]="isSectionSelected(sec.key)"
                      class="mt-1 rounded border-[#453157] text-[#F2BE45] focus:ring-0 pointer-events-none"
                    />
                    <div>
                      <p class="text-xs font-bold text-[#F4EFF8]">{{ sec.title }}</p>
                      <p class="text-[10px] text-[#B9AFC2] leading-relaxed mt-0.5">{{ sec.description }}</p>
                    </div>
                  </div>
                }
              </div>
            </div>
          }

          @if (errorMessage()) {
            <div class="p-3 rounded-xl bg-[#EF4444]/15 border border-[#EF4444] text-xs text-[#EF4444] flex items-center gap-2">
              <span>⚠️</span>
              <span>{{ errorMessage() }}</span>
            </div>
          }
        </form>

        <!-- Footer -->
        <div class="px-6 py-4 bg-[#231A30] border-t border-[#453157] flex items-center justify-end gap-3">
          <button
            type="button"
            (click)="closed.emit()"
            class="px-4 py-2 rounded-xl text-xs font-semibold text-[#B9AFC2] hover:bg-white/5 transition-colors"
          >
            إلغاء
          </button>
          <button
            type="button"
            (click)="onSubmit()"
            [disabled]="form.invalid || isSubmitting()"
            class="px-5 py-2 rounded-xl text-xs font-bold text-[#1C1426] bg-[#F2BE45] hover:bg-[#D99B32] disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
          >
            @if (isSubmitting()) {
              <svg class="animate-spin w-4 h-4 text-[#1C1426]" fill="none" viewBox="0 0 24 24">
                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
            }
            <span>{{ isEditMode ? 'حفظ التعديلات' : 'إضافة المستخدم' }}</span>
          </button>
        </div>
      </div>
    </div>
  `
})
export class UserCreateEditModalComponent implements OnInit {
  @Input() user: UserSummaryDto | null = null;
  @Input() availableSections: SectionMetadataDto[] = [];
  @Output() saved = new EventEmitter<void>();
  @Output() closed = new EventEmitter<void>();

  private readonly fb = inject(FormBuilder);
  private readonly usersService = inject(UsersService);
  private readonly toast = inject(ToastService);

  readonly isSubmitting = signal<boolean>(false);
  readonly errorMessage = signal<string>('');
  readonly selectedSections = signal<string[]>([]);

  form!: FormGroup;

  get isEditMode(): boolean {
    return !!this.user;
  }

  ngOnInit(): void {
    if (this.isEditMode) {
      this.form = this.fb.group({
        fullName: [this.user!.fullName, [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
        phoneNumber: [this.user!.phoneNumber, [Validators.required, Validators.pattern(/^(?:\+?20|0020)?0?1[0125][0-9]{8}$/)]]
      });
      this.selectedSections.set([...this.user!.assignedSections]);
    } else {
      this.form = this.fb.group({
        fullName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
        phoneNumber: ['', [Validators.required, Validators.pattern(/^(?:\+?20|0020)?0?1[0125][0-9]{8}$/)]],
        password: ['', [Validators.required, Validators.minLength(8)]]
      });
      // Default initial section for new cashiers: Sales
      this.selectedSections.set(['Sales']);
    }
  }

  isSectionSelected(key: string): boolean {
    return this.selectedSections().includes(key);
  }

  toggleSection(key: string): void {
    const current = this.selectedSections();
    if (current.includes(key)) {
      this.selectedSections.set(current.filter(k => k !== key));
    } else {
      this.selectedSections.set([...current, key]);
    }
  }

  onSubmit(): void {
    if (this.form.invalid || this.isSubmitting()) {
      this.form.markAllAsTouched();
      return;
    }

    this.isSubmitting.set(true);
    this.errorMessage.set('');

    const val = this.form.value;

    if (this.isEditMode) {
      this.usersService.updateUser(this.user!.id, {
        fullName: val.fullName.trim(),
        phoneNumber: val.phoneNumber.trim()
      }).subscribe({
        next: () => {
          this.isSubmitting.set(false);
          this.toast.showSuccess('تم تحديث بيانات المستخدم بنجاح');
          this.saved.emit();
        },
        error: (err) => {
          this.isSubmitting.set(false);
          this.errorMessage.set(err.error?.detail || 'حدث خطأ أثناء تعديل المستخدم.');
        }
      });
    } else {
      this.usersService.createUser({
        fullName: val.fullName.trim(),
        phoneNumber: val.phoneNumber.trim(),
        password: val.password,
        assignedSections: this.selectedSections()
      }).subscribe({
        next: () => {
          this.isSubmitting.set(false);
          this.toast.showSuccess('تم إنشاء حساب المستخدم بنجاح');
          this.saved.emit();
        },
        error: (err) => {
          this.isSubmitting.set(false);
          this.errorMessage.set(err.error?.detail || 'حدث خطأ أثناء إضافة المستخدم.');
        }
      });
    }
  }
}
