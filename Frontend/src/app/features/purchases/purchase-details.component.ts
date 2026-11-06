import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule, DecimalPipe, DatePipe } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { PurchasesService } from '../../core/services/purchases.service';
import { CairoDateService } from '../../core/services/cairo-date.service';
import { ToastService } from '../../core/services/toast.service';
import { PurchaseInvoiceDto } from '../../core/models/purchase.models';
import { ButtonComponent } from '../../shared/components/button/button.component';
import { BadgeComponent } from '../../shared/components/badge/badge.component';
import { LoadingSpinnerComponent } from '../../shared/components/loading-spinner/loading-spinner.component';
import { PurchaseCancelModalComponent } from './purchase-cancel-modal.component';

/**
 * Purchase Invoice Details & Audit View Component
 * Displays the complete frozen snapshot of a supplier purchase invoice.
 * Exposes line items, received timestamps, supplier details, and cancellation audit trails.
 * Enforces Decisions 06, 09, 11, and REQ-PUR-03.
 * Reference: Implementation-Plans/Frontend/15-PURCHASES/SCREENS/PURCHASE-DETAILS-SCREEN.md
 */
@Component({
  selector: 'app-purchase-details',
  standalone: true,
  imports: [
    CommonModule,
    DecimalPipe,
    DatePipe,
    RouterLink,
    ButtonComponent,
    BadgeComponent,
    LoadingSpinnerComponent,
    PurchaseCancelModalComponent
  ],
  template: `
    <div class="max-w-5xl mx-auto space-y-6 select-none" dir="rtl">
      <!-- Breadcrumb / Header Bar -->
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-5 rounded-2xl bg-[#1C1426] border border-[#453157] shadow-lg">
        <div>
          <div class="flex items-center gap-2">
            <a routerLink="/purchases" class="text-xs text-[#B9AFC2] hover:text-[#F2BE45] transition-colors">
              فواتير المشتريات
            </a>
            <span class="text-xs text-[#453157]">/</span>
            <span class="text-xs text-[#F2BE45] font-semibold">تفاصيل الفاتورة</span>
          </div>
          <div class="flex items-center gap-3 mt-1.5">
            <h1 class="text-lg md:text-xl font-bold text-[#F4EFF8] tracking-wide">
              فاتورة توريد: <span class="font-mono text-[#F2BE45]">{{ invoice()?.invoiceNumber }}</span>
            </h1>
            @if (invoice()) {
              @switch (invoice()?.status) {
                @case ('Draft') {
                  <app-badge variant="warning">مسودة (Draft)</app-badge>
                }
                @case ('Received') {
                  <app-badge variant="success">مستلمة (في المخزن)</app-badge>
                }
                @case ('Cancelled') {
                  <app-badge variant="danger">ملغاة (Cancelled)</app-badge>
                }
              }
            }
          </div>
        </div>

        <div class="flex items-center gap-2">
          <app-button
            variant="secondary"
            size="sm"
            routerLink="/purchases"
          >
            العودة للقائمة
          </app-button>

          <!-- Contextual Action Buttons depending on Invoice Status -->
          @if (invoice()?.status === 'Draft') {
            <!-- Confirm Receiving (DEC-11) -->
            <button
              type="button"
              (click)="confirmReceiving()"
              [disabled]="isProcessingAction()"
              class="px-3.5 py-2 rounded-lg bg-[#F2BE45] hover:bg-[#D99B32] text-[#1C1426] text-xs font-bold transition-colors shadow-md flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              title="تأكيد الاستلام الفعلي وإيداع الكميات في المخزن (DEC-11)"
            >
              @if (isProcessingAction()) {
                <span class="inline-block w-3.5 h-3.5 border-2 border-[#1C1426] border-t-transparent rounded-full animate-spin"></span>
              } @else {
                <span>📦</span>
              }
              <span>تأكيد الاستلام للمخزن</span>
            </button>

            <!-- Edit Draft -->
            <app-button
              variant="primary"
              size="sm"
              [routerLink]="['/purchases', invoice()?.id, 'edit']"
            >
              ✏️ تعديل المسودة
            </app-button>

            <!-- Delete Draft (DEC-06) -->
            <button
              type="button"
              (click)="deleteDraft()"
              [disabled]="isProcessingAction()"
              class="px-3 py-2 rounded-lg bg-[#7F1D1D]/40 hover:bg-[#7F1D1D] text-[#EF4444] hover:text-white text-xs font-bold transition-colors shadow-sm flex items-center gap-1 cursor-pointer disabled:opacity-50"
              title="حذف المسودة نهائياً"
            >
              🗑️ حذف
            </button>
          }

          @if (invoice()?.status === 'Received') {
            <!-- Edit Received Invoice (DEC-09 Admin Role) -->
            <app-button
              variant="secondary"
              size="sm"
              [routerLink]="['/purchases', invoice()?.id, 'edit']"
            >
              ✏️ تعديل الفاتورة
            </app-button>

            <!-- Cancel Received Invoice (DEC-06 & DEC-09) -->
            <button
              type="button"
              (click)="openCancelModal()"
              class="px-3.5 py-2 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-bold transition-colors shadow-md flex items-center gap-1.5 cursor-pointer"
              title="إلغاء الفاتورة وعكس المخزون (DEC-06 & DEC-09)"
            >
              <span>🚫</span>
              <span>إلغاء الفاتورة وعكس المخزون</span>
            </button>
          }
        </div>
      </div>

      <!-- Loading State -->
      @if (isLoading()) {
        <div class="flex flex-col items-center justify-center p-16">
          <app-loading-spinner size="lg" message="جاري تحميل تفاصيل الفاتورة..." />
        </div>
      } @else if (invoice()) {
        <!-- Cancellation Banner if Cancelled (DEC-06 Audit trail) -->
        @if (invoice()?.status === 'Cancelled') {
          <div class="p-4 rounded-xl bg-[#7F1D1D]/40 border border-[#EF4444] text-xs text-[#FCA5A5] space-y-1.5 shadow-md">
            <div class="flex items-center gap-2 font-bold text-[#F87171] text-sm">
              <span>🚫</span>
              <span>تم إلغاء هذه الفاتورة وعكس كمياتها من المخزون الفعلي (DEC-06)</span>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[#FECACA] pt-1">
              <p>
                <span class="text-[#B9AFC2]">تاريخ الإلغاء: </span>
                {{ formatDateTime(invoice()?.cancelledAtUtc) }}
              </p>
              @if (invoice()?.cancellationReason) {
                <p>
                  <span class="text-[#B9AFC2]">سبب ومبرر الإلغاء: </span>
                  <strong>{{ invoice()?.cancellationReason }}</strong>
                </p>
              }
            </div>
          </div>
        }

        <!-- Invoice Metadata Grid Card -->
        <div class="rounded-2xl bg-[#1C1426] border border-[#453157] p-6 shadow-xl space-y-4">
          <h2 class="text-sm font-bold text-[#F4EFF8] flex items-center gap-2 border-b border-[#453157] pb-3">
            <span class="text-[#F2BE45]">📋</span>
            <span>بيانات ومعلومات التوريد</span>
          </h2>

          <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 text-xs">
            <!-- Supplier -->
            <div class="p-3.5 rounded-xl bg-[#30213D]/40 border border-[#453157]/60 space-y-1">
              <span class="text-[#B9AFC2] text-[11px]">الشركة الموردة:</span>
              <p class="font-bold text-[#F4EFF8] text-sm truncate">{{ invoice()?.supplierName }}</p>
            </div>

            <!-- Invoice Date -->
            <div class="p-3.5 rounded-xl bg-[#30213D]/40 border border-[#453157]/60 space-y-1">
              <span class="text-[#B9AFC2] text-[11px]">تاريخ إصدار الفاتورة:</span>
              <p class="font-bold text-[#F4EFF8] text-sm font-mono">
                {{ invoice()?.invoiceDate | date:'yyyy/MM/dd' }}
              </p>
            </div>

            <!-- Receiving Date / Timestamp -->
            <div class="p-3.5 rounded-xl bg-[#30213D]/40 border border-[#453157]/60 space-y-1">
              <span class="text-[#B9AFC2] text-[11px]">تأكيد الاستلام الفعلي:</span>
              <p class="font-bold text-[#4ADE80] text-sm font-mono">
                {{ invoice()?.receivedAtUtc ? formatDateTime(invoice()?.receivedAtUtc) : 'في انتظار الاستلام' }}
              </p>
            </div>

            <!-- Total Amount -->
            <div class="p-3.5 rounded-xl bg-[#30213D]/40 border border-[#453157]/60 space-y-1">
              <span class="text-[#B9AFC2] text-[11px]">إجمالي قيمة الفاتورة:</span>
              <p class="font-bold text-[#F2BE45] text-base font-mono">
                {{ invoice()?.totalAmount | number:'1.2-2' }} ج.م
              </p>
            </div>
          </div>
        </div>

        <!-- Line Items Table (Frozen Prices REQ-PUR-03) -->
        <div class="rounded-2xl bg-[#1C1426] border border-[#453157] p-6 shadow-xl space-y-4">
          <div class="flex items-center justify-between border-b border-[#453157] pb-3">
            <h2 class="text-sm font-bold text-[#F4EFF8] flex items-center gap-2">
              <span class="text-[#F2BE45]">🏷️</span>
              <span>أصناف الفاتورة والأسعار الفعلية المجمدة (REQ-PUR-03)</span>
            </h2>
            <span class="text-xs text-[#B9AFC2]">
              إجمالي الأصناف: <strong class="text-[#F2BE45]">{{ invoice()?.items?.length || 0 }}</strong>
            </span>
          </div>

          <div class="overflow-x-auto rounded-xl border border-[#453157]">
            <table class="w-full text-right text-xs">
              <thead class="bg-[#30213D] text-[#B9AFC2] font-semibold">
                <tr>
                  <th class="px-4 py-3">#</th>
                  <th class="px-4 py-3">اسم المنتج في الدليل</th>
                  <th class="px-4 py-3 text-center">الكمية المستلمة</th>
                  <th class="px-4 py-3">سعر الشراء الفعلي للوحدة</th>
                  <th class="px-4 py-3">إجمالي البند</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-[#453157]/50 bg-[#1C1426]">
                @for (item of invoice()?.items; track item.id; let idx = $index) {
                  <tr class="hover:bg-[#30213D]/30 transition-colors">
                    <td class="px-4 py-3 text-[#B9AFC2] font-mono">{{ idx + 1 }}</td>
                    <td class="px-4 py-3 font-bold text-[#F4EFF8]">{{ item.productName }}</td>
                    <td class="px-4 py-3 text-center font-bold text-[#F2BE45] font-mono">
                      {{ item.quantity }} عبوة
                    </td>
                    <td class="px-4 py-3 font-mono text-[#D99B32]">
                      {{ item.actualPurchasePricePerUnit | number:'1.2-2' }} ج.م
                    </td>
                    <td class="px-4 py-3 font-bold text-[#F4EFF8] font-mono">
                      {{ item.lineTotal | number:'1.2-2' }} ج.م
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          <!-- Total Footer -->
          <div class="flex items-center justify-between p-4 rounded-xl bg-[#30213D]/40 border border-[#453157] text-xs">
            <span class="text-[#B9AFC2]">إجمالي القيمة المسددة للمورد عن هذه الفاتورة:</span>
            <span class="text-lg font-bold text-[#F2BE45] font-mono">
              {{ invoice()?.totalAmount | number:'1.2-2' }} ج.م
            </span>
          </div>
        </div>
      }

      <!-- Reversible Cancellation Modal -->
      <app-purchase-cancel-modal
        [isOpen]="cancelModalOpen()"
        [invoice]="invoice()"
        (closed)="closeCancelModal()"
        (cancelled)="onInvoiceCancelled($event)"
      />
    </div>
  `
})
export class PurchaseDetailsComponent implements OnInit {
  private readonly purchasesService = inject(PurchasesService);
  private readonly cairoDateService = inject(CairoDateService);
  private readonly toastService = inject(ToastService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly invoice = signal<PurchaseInvoiceDto | null>(null);
  readonly isLoading = signal<boolean>(false);
  readonly isProcessingAction = signal<boolean>(false);

  // Cancellation Modal Signals
  readonly cancelModalOpen = signal<boolean>(false);

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam) {
      const id = parseInt(idParam, 10);
      if (!isNaN(id)) {
        this.loadInvoice(id);
      }
    }
  }

  loadInvoice(id: number): void {
    this.isLoading.set(true);
    this.purchasesService.getPurchaseById(id).subscribe({
      next: (data) => {
        this.isLoading.set(false);
        this.invoice.set(data);
      },
      error: (err) => {
        this.isLoading.set(false);
        const msg = err.parsedError?.detail || 'فشل في تحميل تفاصيل الفاتورة';
        this.toastService.showError(msg);
        this.router.navigate(['/purchases']);
      }
    });
  }

  formatDateTime(dateStr?: string | null): string {
    if (!dateStr) return '—';
    try {
      const date = new Date(dateStr);
      return this.cairoDateService.formatCurrentTime(date);
    } catch {
      return dateStr;
    }
  }

  confirmReceiving(): void {
    const inv = this.invoice();
    if (!inv) return;

    if (!confirm(`هل أنت متأكد من تأكيد استلام الفاتورة ${inv.invoiceNumber} وإيداع الكميات في المخزن؟`)) {
      return;
    }

    this.isProcessingAction.set(true);
    this.purchasesService.confirmReceiving(inv.id).subscribe({
      next: (received) => {
        this.isProcessingAction.set(false);
        this.invoice.set(received);
        this.toastService.showSuccess(`تم تأكيد استلام الفاتورة ${inv.invoiceNumber} وإيداع بضاعتها بالمخزن بنجاح`);
      },
      error: (err) => {
        this.isProcessingAction.set(false);
        const detail = err.parsedError?.detail || 'فشل في تأكيد استلام الفاتورة';
        this.toastService.showError(detail);
      }
    });
  }

  deleteDraft(): void {
    const inv = this.invoice();
    if (!inv) return;

    if (!confirm(`هل أنت متأكد من حذف مسودة الفاتورة ${inv.invoiceNumber} نهائياً؟`)) {
      return;
    }

    this.isProcessingAction.set(true);
    this.purchasesService.deletePurchase(inv.id).subscribe({
      next: () => {
        this.isProcessingAction.set(false);
        this.toastService.showSuccess(`تم حذف مسودة الفاتورة ${inv.invoiceNumber} بنجاح`);
        this.router.navigate(['/purchases']);
      },
      error: (err) => {
        this.isProcessingAction.set(false);
        const detail = err.parsedError?.detail || 'فشل في حذف المسودة';
        this.toastService.showError(detail);
      }
    });
  }

  openCancelModal(): void {
    this.cancelModalOpen.set(true);
  }

  closeCancelModal(): void {
    this.cancelModalOpen.set(false);
  }

  onInvoiceCancelled(updated: PurchaseInvoiceDto): void {
    this.closeCancelModal();
    this.invoice.set(updated);
  }
}
