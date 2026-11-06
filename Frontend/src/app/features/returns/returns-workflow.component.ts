import { Component, inject, signal, computed } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ReturnsService } from '../../core/services/returns.service';
import { ToastService } from '../../core/services/toast.service';
import { ReturnItemInput } from '../../core/models/returns.models';
import { SalesInvoiceItemDetailDto } from '../../core/models/sales.models';
import { ProductSearchComponent } from '../../shared/components/product-search/product-search.component';
import { ProductDto } from '../../core/models/product.models';
import { BarcodeLookupDto } from '../../core/models/pos.models';

/**
 * Returns Workflow & Dependency Specification Component
 * Younes Perfumes & Cosmetics POS System
 * Route: /returns
 * Status: Formally Blocked on Backend Dependency GAP-01 (No ReturnsController).
 * Reference: Implementation-Plans/Frontend/13-RETURNS/SCREENS/RETURNS-DEPENDENCY-AND-SPECIFICATION-SCREEN.md
 */
@Component({
  selector: 'app-returns-workflow',
  standalone: true,
  imports: [CommonModule, DecimalPipe, FormsModule, ProductSearchComponent],
  template: `
    <div class="space-y-6 select-none" dir="rtl">
      <!-- Screen Header -->
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 p-5 rounded-2xl bg-[#1C1426] border border-[#453157] shadow-xl">
        <div class="space-y-1">
          <div class="flex items-center gap-3">
            <span class="text-2xl">🔄</span>
            <h1 class="text-xl md:text-2xl font-black text-[#F4EFF8] tracking-tight">
              مرتجعات المبيعات واسترداد المبالغ
            </h1>
            <span class="px-2.5 py-0.5 rounded-full bg-[#78350F]/70 text-[#FCD34D] border border-[#F59E0B]/50 text-xs font-mono font-bold flex items-center gap-1">
              <span>⚠️</span>
              <span>واجهات السيرفر معلقة (GAP-01)</span>
            </span>
          </div>
          <p class="text-xs md:text-sm text-[#B9AFC2]">
            مسار عمل استرجاع المنتجات المباعة واستعادة المخزون ورد المدفوعات للعملاء
          </p>
        </div>

        <button
          type="button"
          (click)="navigateTo('/sales')"
          class="px-4 py-2 rounded-xl bg-[#30213D] border border-[#453157] hover:border-[#F2BE45] text-xs font-bold text-[#F4EFF8] transition-all flex items-center gap-2 self-start md:self-auto"
        >
          <span>📋</span>
          <span>سجل فواتير المبيعات</span>
        </button>
      </div>

      <!-- Architectural Dependency Notice Banner (GAP-01) -->
      <div class="p-5 rounded-2xl bg-[#1E1B4B]/80 border-2 border-[#F2BE45]/80 shadow-2xl space-y-3">
        <div class="flex items-center gap-2.5 text-sm font-bold text-[#FCD34D]">
          <span class="text-xl">⚠️</span>
          <span>تنبيه معماري: قسم المرتجعات في انتظار إضافة واجهات السيرفر (Backend Dependency GAP-01)</span>
        </div>
        <p class="text-xs text-[#E0E7FF] leading-relaxed">
          بناءً على الفحص الفني لكود السيرفر (.NET 10 LTS)، لا يحتوي المشروع حالياً على كيان
          <code class="px-1.5 py-0.5 rounded bg-[#312E81] text-[#A5B4FC] font-mono">Return</code>
          أو كونترولر
          <code class="px-1.5 py-0.5 rounded bg-[#312E81] text-[#A5B4FC] font-mono">ReturnsController</code>.
          تم تصميم وبناء هذا النموذج التفاعلي ليوضح مسار العمل المعتمد لمتجر يونس، وهو جاهز للربط الفوري فور قيام مهندسي الباك إند بتسليم واجهات المرتجعات.
        </p>
        <div class="flex flex-wrap gap-2 text-[11px] text-[#C7D2FE]">
          <span class="px-2 py-0.5 rounded-md bg-[#312E81]/80">✓ تم فحص الفواتير عبر SalesService</span>
          <span class="px-2 py-0.5 rounded-md bg-[#312E81]/80">✓ حساب الكميات المرتجعة متطابق</span>
          <span class="px-2 py-0.5 rounded-md bg-[#312E81]/80">✓ جاهز لربط POST /api/v1/returns</span>
        </div>
      </div>

      <!-- STEP 1: Lookup Original Sales Invoice -->
      <div class="p-5 rounded-2xl bg-[#1C1426] border border-[#453157] shadow-xl space-y-4">
        <div class="flex items-center gap-2 pb-2 border-b border-[#453157]">
          <span class="w-6 h-6 rounded-full bg-[#F2BE45] text-[#100B18] font-black text-xs flex items-center justify-center">1</span>
          <h2 class="text-sm font-bold text-[#F4EFF8]">البحث عن فاتورة المبيعات الأصلية</h2>
        </div>

        <div class="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
          <div class="flex-1">
            <input
              type="number"
              [(ngModel)]="searchInvoiceId"
              placeholder="أدخل المعرّف الرقمي للفاتورة (مثال: 1, 2, 101)..."
              class="w-full px-4 py-2.5 rounded-xl bg-[#30213D] border border-[#453157] text-xs text-[#F4EFF8] placeholder-[#A69AA8] focus:border-[#F2BE45] focus:outline-none transition-colors font-mono"
            />
          </div>
          <button
            type="button"
            (click)="lookupInvoice()"
            [disabled]="!searchInvoiceId || returnsService.isLoading()"
            class="px-5 py-2.5 rounded-xl bg-[#F2BE45] hover:bg-[#D99B32] text-[#100B18] text-xs font-bold transition-all disabled:opacity-50 flex items-center justify-center gap-2"
          >
            @if (returnsService.isLoading()) {
              <span class="animate-spin inline-block">🔄</span>
              <span>جاري الفحص...</span>
            } @else {
              <span>🔍</span>
              <span>فحص الفاتورة الأصلية</span>
            }
          </button>
        </div>

        <!-- Invoice Details Snapshot if Found -->
        @if (returnsService.selectedInvoice(); as inv) {
          <div class="p-4 rounded-xl bg-[#30213D] border border-[#453157] flex flex-wrap items-center justify-between gap-4 text-xs">
            <div class="space-y-0.5">
              <span class="text-[#B9AFC2]">رقم الفاتورة:</span>
              <strong class="font-mono text-[#F4EFF8] mr-1.5">{{ inv.invoiceNumber }}</strong>
            </div>
            <div class="space-y-0.5">
              <span class="text-[#B9AFC2]">التاريخ:</span>
              <span class="font-mono text-[#F4EFF8] mr-1.5">{{ inv.invoiceDateTimeLocal }}</span>
            </div>
            <div class="space-y-0.5">
              <span class="text-[#B9AFC2]">العميل:</span>
              <span class="text-[#F4EFF8] mr-1.5">{{ inv.customerName || 'عميل نقدي' }}</span>
            </div>
            <div class="space-y-0.5">
              <span class="text-[#B9AFC2]">إجمالي الفاتورة:</span>
              <strong class="text-[#F2BE45] font-mono mr-1.5">{{ inv.totalAmount | number:'1.2-2' }} ج.م</strong>
            </div>
            <div class="space-y-0.5">
              <span class="text-[#B9AFC2]">الحالة:</span>
              <span class="px-2 py-0.5 rounded-full bg-[#14532D] text-[#86EFAC] text-[10px] font-bold mr-1.5">
                مكتملة
              </span>
            </div>
          </div>
        }
      </div>

      <!-- STEP 2: Select Returnable Line Items -->
      @if (returnItems().length > 0) {
        <div class="p-5 rounded-2xl bg-[#1C1426] border border-[#453157] shadow-xl space-y-4">
          <div class="flex items-center justify-between pb-2 border-b border-[#453157]">
            <div class="flex items-center gap-2">
              <span class="w-6 h-6 rounded-full bg-[#F2BE45] text-[#100B18] font-black text-xs flex items-center justify-center">2</span>
              <h2 class="text-sm font-bold text-[#F4EFF8]">تحديد الأصناف والكميات المراد إرجاعها</h2>
            </div>
            <span class="text-xs text-[#B9AFC2]">
              يجب تحديد صنف واحد على الأقل وتعيين الكمية المرتجعة
            </span>
          </div>

          <!-- Rapid Barcode / Product Search for Returns Identification -->
          <div class="p-3 rounded-xl bg-[#30213D]/60 border border-[#453157]">
            <app-product-search
              placeholder="امسح باركود العطر أو اكتب اسمه لتحديد الصنف المرتجع فوراً..."
              [autoClearOnSelect]="true"
              (productSelect)="onReturnProductScanned($event)"
            />
          </div>

          <div class="overflow-x-auto rounded-xl border border-[#453157] touch-scroll hide-scrollbar">
            <table class="w-full text-xs text-right select-text min-w-[550px]">
              <thead class="bg-[#30213D] text-[#D99B32] font-bold border-b border-[#453157]">
                <tr>
                  <th class="p-3 text-center">اختيار</th>
                  <th class="p-3">اسم المنتج</th>
                  <th class="p-3 text-center">الكمية المباعة</th>
                  <th class="p-3 text-center">كمية الإرجاع</th>
                  <th class="p-3 text-left">سعر الوحدة</th>
                  <th class="p-3 text-left">إجمالي المسترد</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-[#453157] text-[#E5DEEC]">
                @for (item of returnItems(); track item.productId) {
                  <tr class="hover:bg-[#30213D]/40 transition-colors" [class.bg-purple-900]="item.selected">
                    <!-- Checkbox -->
                    <td class="p-3 text-center">
                      <input
                        type="checkbox"
                        [(ngModel)]="item.selected"
                        (ngModelChange)="onItemToggle(item)"
                        class="w-4 h-4 rounded text-[#F2BE45] focus:ring-[#F2BE45] bg-[#30213D] border-[#453157]"
                      />
                    </td>

                    <!-- Product Name -->
                    <td class="p-3 font-bold text-[#F4EFF8]">
                      {{ item.productName }}
                    </td>

                    <!-- Quantity Sold -->
                    <td class="p-3 text-center font-mono font-bold text-[#B9AFC2]">
                      {{ item.quantitySold }}
                    </td>

                    <!-- Return Quantity Spinner -->
                    <td class="p-3 text-center">
                      <div class="flex items-center justify-center gap-1.5">
                        <button
                          type="button"
                          [disabled]="!item.selected || item.quantityReturned <= 1"
                          (click)="decreaseQty(item)"
                          class="w-6 h-6 rounded bg-[#453157] text-[#F4EFF8] font-bold disabled:opacity-30 hover:bg-[#F2BE45] hover:text-[#100B18] transition-colors"
                        >
                          -
                        </button>
                        <span class="w-8 text-center font-mono font-bold" [class.text-amber-400]="item.selected">
                          {{ item.selected ? item.quantityReturned : 0 }}
                        </span>
                        <button
                          type="button"
                          [disabled]="!item.selected || item.quantityReturned >= item.quantitySold"
                          (click)="increaseQty(item)"
                          class="w-6 h-6 rounded bg-[#453157] text-[#F4EFF8] font-bold disabled:opacity-30 hover:bg-[#F2BE45] hover:text-[#100B18] transition-colors"
                        >
                          +
                        </button>
                      </div>
                    </td>

                    <!-- Unit Price -->
                    <td class="p-3 text-left font-mono">
                      {{ item.unitSellingPrice | number:'1.2-2' }} ج.م
                    </td>

                    <!-- Total Refund -->
                    <td class="p-3 text-left font-mono font-bold text-[#F2BE45]">
                      {{ (item.selected ? item.quantityReturned * item.unitSellingPrice : 0) | number:'1.2-2' }} ج.م
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>

        <!-- STEP 3: Refund Method, Reason & Submission -->
        <div class="p-5 rounded-2xl bg-[#1C1426] border border-[#453157] shadow-xl space-y-5">
          <div class="flex items-center gap-2 pb-2 border-b border-[#453157]">
            <span class="w-6 h-6 rounded-full bg-[#F2BE45] text-[#100B18] font-black text-xs flex items-center justify-center">3</span>
            <h2 class="text-sm font-bold text-[#F4EFF8]">طريقة استرداد المبلغ وسبب الإرجاع</h2>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
            <!-- Refund Method Radio Toggle -->
            <div class="space-y-2">
              <label class="block text-xs font-bold text-[#E5DEEC]">طريقة رد المبلغ للعميل:</label>
              <div class="space-y-2">
                <label class="flex items-center gap-2.5 p-3 rounded-xl bg-[#30213D] border border-[#453157] cursor-pointer hover:border-[#F2BE45]/60 transition-colors">
                  <input
                    type="radio"
                    name="refundMethod"
                    value="Cash"
                    [(ngModel)]="refundMethod"
                    class="text-[#F2BE45] focus:ring-[#F2BE45]"
                  />
                  <div class="text-xs">
                    <span class="font-bold text-[#F4EFF8]">نقداً من الخزينة (Cash)</span>
                    <p class="text-[10px] text-[#A69AA8]">رد السيولة فورياً من درج الكاشير</p>
                  </div>
                </label>

                <label class="flex items-center gap-2.5 p-3 rounded-xl bg-[#30213D] border border-[#453157] cursor-pointer hover:border-[#F2BE45]/60 transition-colors">
                  <input
                    type="radio"
                    name="refundMethod"
                    value="ElectronicWallet"
                    [(ngModel)]="refundMethod"
                    class="text-[#F2BE45] focus:ring-[#F2BE45]"
                  />
                  <div class="text-xs">
                    <span class="font-bold text-[#F4EFF8]">تحويل إلكتروني (InstaPay / Wallet)</span>
                    <p class="text-[10px] text-[#A69AA8]">تحويل لمحفظة العميل الإلكترونية</p>
                  </div>
                </label>
              </div>
            </div>

            <!-- Return Reason & Refund Summary -->
            <div class="space-y-3 flex flex-col justify-between">
              <div>
                <label class="block text-xs font-bold text-[#E5DEEC] mb-1">سبب الإرجاع (إلزامي):</label>
                <textarea
                  [(ngModel)]="returnReason"
                  rows="3"
                  placeholder="اكتب سبب طلب العميل للإرجاع (مثال: عيب مصنعي في البخاخ، استبدال بنوع آخر)..."
                  class="w-full px-3 py-2 rounded-xl bg-[#30213D] border border-[#453157] text-xs text-[#F4EFF8] placeholder-[#A69AA8] focus:border-[#F2BE45] focus:outline-none transition-colors resize-none"
                ></textarea>
              </div>

              <!-- Refund Grand Total Card -->
              <div class="p-4 rounded-xl bg-[#30213D] border border-[#453157] flex items-center justify-between">
                <span class="text-xs text-[#B9AFC2]">إجمالي المبلغ المسترد:</span>
                <div>
                  <span class="text-2xl font-black text-[#F2BE45] font-mono">{{ totalRefundAmount() | number:'1.2-2' }}</span>
                  <span class="text-xs text-[#D99B32] font-bold mr-1">ج.م</span>
                </div>
              </div>
            </div>
          </div>

          <!-- Submit Action Button with Educational GAP-01 Lock -->
          <div class="pt-3 border-t border-[#453157] flex flex-col sm:flex-row items-center justify-between gap-3">
            <div class="text-[11px] text-[#FCD34D] flex items-center gap-1.5">
              <span>ℹ️</span>
              <span>زر التأكيد معطل حالياً بانتظار تسليم واجهة الباك إند (GAP-01)</span>
            </div>

            <button
              type="button"
              (click)="onConfirmReturn()"
              [disabled]="true"
              class="w-full sm:w-auto px-6 py-3 rounded-xl bg-[#453157] text-[#B9AFC2] text-xs font-bold cursor-not-allowed opacity-70 flex items-center justify-center gap-2"
              title="معطل في انتظار إضافة واجهة السيرفر POST /api/v1/returns (GAP-01)"
            >
              <span>🔒</span>
              <span>تأكيد المرتجع واستعادة المخزون (معلق - GAP-01)</span>
            </button>
          </div>
        </div>
      }
    </div>
  `
})
export class ReturnsWorkflowComponent {
  readonly returnsService = inject(ReturnsService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  searchInvoiceId?: number;
  refundMethod: 'Cash' | 'ElectronicWallet' = 'Cash';
  returnReason: string = '';

  readonly returnItems = signal<ReturnItemInput[]>([]);

  readonly totalRefundAmount = computed<number>(() => {
    return this.returnItems()
      .filter((item) => item.selected)
      .reduce((sum, item) => sum + item.quantityReturned * item.unitSellingPrice, 0);
  });

  lookupInvoice(): void {
    if (!this.searchInvoiceId) {
      return;
    }

    this.returnsService.lookupOriginalInvoice(this.searchInvoiceId).subscribe({
      next: (invoice) => {
        const items: ReturnItemInput[] = invoice.items.map((line: SalesInvoiceItemDetailDto) => ({
          productId: line.productId,
          productName: line.productName,
          quantitySold: line.quantitySold,
          quantityReturned: 1,
          unitSellingPrice: line.sellingPricePerUnit,
          refundTotal: line.sellingPricePerUnit,
          selected: false
        }));
        this.returnItems.set(items);
        this.toast.showSuccess(`تم استرجاع الفاتورة رقم ${invoice.invoiceNumber}`);
      },
      error: (err) => {
        const msg = err.parsedError?.detail || 'تعذر العثور على الفاتورة المطلوبة';
        this.toast.showError(msg);
      }
    });
  }

  onItemToggle(item: ReturnItemInput): void {
    if (item.selected && item.quantityReturned === 0) {
      item.quantityReturned = 1;
    }
    this.returnItems.update((items) => [...items]);
  }

  increaseQty(item: ReturnItemInput): void {
    if (item.quantityReturned < item.quantitySold) {
      item.quantityReturned++;
      this.returnItems.update((items) => [...items]);
    }
  }

  decreaseQty(item: ReturnItemInput): void {
    if (item.quantityReturned > 1) {
      item.quantityReturned--;
      this.returnItems.update((items) => [...items]);
    }
  }

  onConfirmReturn(): void {
    // Blocked on backend GAP-01
    this.toast.showWarning(
      'قسم المرتجعات معطل مؤقتاً في انتظار تسليم واجهات الباك إند POST /api/v1/returns (GAP-01).'
    );
  }

  onReturnProductScanned(product: any): void {
    const items = this.returnItems();
    const target = items.find(i => i.productId === product.id);
    if (target) {
      target.selected = true;
      this.returnItems.update(list => [...list]);
      this.toast.showSuccess('تم تحديد الصنف المرتجع: ' + target.productName);
    } else {
      this.toast.showWarning('المنتج ' + product.name + ' غير مدرج في أصناف الفاتورة الأصلية');
    }
  }

  navigateTo(path: string): void {
    this.router.navigateByUrl(path);
  }
}
