import { Component, EventEmitter, Input, OnInit, Output, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { UsersService } from '../../core/services/users.service';
import { ToastService } from '../../core/services/toast.service';
import { UserSummaryDto, SectionMetadataDto } from '../../core/models/users.models';

@Component({
  selector: 'app-user-sections-modal',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in" dir="rtl">
      <div class="w-full max-w-lg bg-[#1C1426] border border-[#453157] shadow-2xl rounded-2xl overflow-hidden flex flex-col max-h-[85vh]">
        <!-- Header -->
        <div class="px-6 py-4 bg-[#231A30] border-b border-[#453157] flex items-center justify-between">
          <div class="flex items-center gap-2.5">
            <div class="w-9 h-9 rounded-xl bg-[#F2BE45]/15 border border-[#F2BE45]/30 flex items-center justify-center text-[#F2BE45]">
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
            </div>
            <div>
              <h3 class="text-lg font-bold text-[#F4EFF8] font-sans">
                صلاحيات الأقسام — {{ user.fullName }}
              </h3>
              <p class="text-xs text-[#B9AFC2]">
                تحديد الأقسام التي يحق لهذا المستخدم الوصول إليها في القائمة الجانبية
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
        <div class="p-6 overflow-y-auto space-y-3">
          @if (user.role === 'Admin') {
            <div class="p-3 rounded-xl bg-[#D99B32]/15 border border-[#D99B32] text-xs text-[#F2BE45] flex items-center gap-2">
              <span>⭐</span>
              <span>حسابات المشرف العام تمتلك وصولاً كاملاً لجميع الأقسام بصورة تلقائية.</span>
            </div>
          } @else {
            <div class="grid grid-cols-1 gap-2.5">
              @for (sec of availableSections; track sec.key) {
                <div
                  (click)="toggleSection(sec.key)"
                  [ngClass]="isSectionSelected(sec.key) ? 'border-[#F2BE45] bg-[#F2BE45]/10' : 'border-[#453157] bg-[#120B1A]'"
                  class="p-3 rounded-xl border cursor-pointer hover:border-[#F2BE45]/60 transition-all flex items-start gap-3 select-none"
                >
                  <input
                    type="checkbox"
                    [checked]="isSectionSelected(sec.key)"
                    class="mt-1 rounded border-[#453157] text-[#F2BE45] focus:ring-0 pointer-events-none"
                  />
                  <div>
                    <p class="text-sm font-bold text-[#F4EFF8]">{{ sec.title }}</p>
                    <p class="text-xs text-[#B9AFC2] mt-0.5 leading-relaxed">{{ sec.description }}</p>
                  </div>
                </div>
              }
            </div>
          }

          @if (errorMessage()) {
            <div class="p-3 rounded-xl bg-[#EF4444]/15 border border-[#EF4444] text-xs text-[#EF4444] flex items-center gap-2">
              <span>⚠️</span>
              <span>{{ errorMessage() }}</span>
            </div>
          }
        </div>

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
            (click)="onSave()"
            [disabled]="isSubmitting() || user.role === 'Admin'"
            class="px-5 py-2 rounded-xl text-xs font-bold text-[#1C1426] bg-[#F2BE45] hover:bg-[#D99B32] disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
          >
            @if (isSubmitting()) {
              <svg class="animate-spin w-4 h-4 text-[#1C1426]" fill="none" viewBox="0 0 24 24">
                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
            }
            <span>حفظ الصلاحيات</span>
          </button>
        </div>
      </div>
    </div>
  `
})
export class UserSectionsModalComponent implements OnInit {
  @Input({ required: true }) user!: UserSummaryDto;
  @Input() availableSections: SectionMetadataDto[] = [];
  @Output() saved = new EventEmitter<void>();
  @Output() closed = new EventEmitter<void>();

  private readonly usersService = inject(UsersService);
  private readonly toast = inject(ToastService);

  readonly isSubmitting = signal<boolean>(false);
  readonly errorMessage = signal<string>('');
  readonly selectedSections = signal<string[]>([]);

  ngOnInit(): void {
    this.selectedSections.set([...this.user.assignedSections]);
  }

  isSectionSelected(key: string): boolean {
    return this.selectedSections().includes(key);
  }

  toggleSection(key: string): void {
    if (this.user.role === 'Admin') return;
    const current = this.selectedSections();
    if (current.includes(key)) {
      this.selectedSections.set(current.filter(k => k !== key));
    } else {
      this.selectedSections.set([...current, key]);
    }
  }

  onSave(): void {
    this.isSubmitting.set(true);
    this.errorMessage.set('');

    this.usersService.updateSections(this.user.id, this.selectedSections()).subscribe({
      next: () => {
        this.isSubmitting.set(false);
        this.toast.showSuccess('تم تحديث صلاحيات الأقسام بنجاح');
        this.saved.emit();
      },
      error: (err) => {
        this.isSubmitting.set(false);
        this.errorMessage.set(err.error?.detail || 'حدث خطأ أثناء حفظ الصلاحيات.');
      }
    });
  }
}
