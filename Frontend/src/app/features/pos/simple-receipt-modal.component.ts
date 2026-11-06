import { Component, input, output } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { SimpleSalesReceiptDto } from '../../core/models/pos.models';
import { ModalComponent } from '../../shared/components/modal/modal.component';
import { ButtonComponent } from '../../shared/components/button/button.component';

/**
 * Professional Sales Receipt Modal Component
 * Strictly enforces Decision 07 & Section 4 requirements:
 * 1. Store Name: يونس للعطور ومستحضرات التجميل
 * 2. Invoice Number
 * 3. Date and Time (Cairo Local)
 * 4. Product Names
 * 5. Quantities
 * 6. Unit Selling Prices
 * 7. Total Amount
 * 8. Paid Amount
 * 9. Remaining Amount
 *
 * Designed with Arabic RTL layout, golden brand accents on screen,
 * clear typography, and optimized 80mm thermal receipt printing.
 */
@Component({
  selector: 'app-simple-receipt-modal',
  standalone: true,
  imports: [CommonModule, DecimalPipe, ModalComponent, ButtonComponent],
  template: `
    <app-modal
      [isOpen]="isOpen()"
      [title]="'إيصال المبيعات المعتمد'"
      [size]="'md'"
      (closed)="onClose()"
    >
      <div class="space-y-4 select-none" dir="rtl">
        <!-- Success Banner with Golden / Emerald Accents -->
        <div class="p-3.5 rounded-xl bg-[#14532D]/40 border border-[#22C55E]/60 text-xs text-[#BBF7D0] flex items-center justify-between">
          <div class="flex items-center gap-2.5">
            <span class="text-lg text-[#4ADE80]">✅</span>
            <span class="font-bold">تم إتمام عملية البيع وخصم المخزون بنجاح</span>
          </div>
          <span class="text-[10px] px-2 py-0.5 rounded-full bg-[#F2BE45]/20 text-[#F2BE45] font-semibold border border-[#F2BE45]/30">
            يونس POS
          </span>
        </div>

        <!-- 80mm Thermal Receipt Simulation Container with Golden Accent Ribbon -->
        <div
          id="printable-thermal-receipt"
          class="receipt-container p-5 rounded-xl bg-white text-gray-900 font-sans text-xs shadow-lg space-y-3.5 border-t-4 border-t-[#F2BE45] border-x border-b border-[#E5E7EB]"
          dir="rtl"
        >
          <!-- 1. Store Name with Golden Brand Identity -->
          <div class="text-center pb-2.5 border-b-2 border-gray-900 receipt-header">
            <div class="inline-block px-2 py-0.5 mb-1 rounded bg-[#F2BE45]/15 text-[#B45309] text-[10px] font-bold brand-badge">
              عطور وفخامة
            </div>
            <h2 class="text-base font-black text-gray-900 tracking-tight leading-snug">
              {{ receipt()?.storeName || 'يونس للعطور ومستحضرات التجميل' }}
            </h2>
            <div class="w-16 h-0.5 bg-[#F2BE45] mx-auto mt-1 brand-rule"></div>
          </div>

          <!-- 2. Invoice Number & 3. Cairo Date/Time -->
          <div class="flex justify-between items-center text-[11px] pb-2 border-b border-dashed border-gray-400 receipt-meta">
            <div class="flex items-center gap-1">
              <span class="text-gray-600 font-medium">رقم الفاتورة:</span>
              <strong class="font-mono text-gray-900">{{ receipt()?.invoiceNumber }}</strong>
            </div>
            <div class="flex items-center gap-1">
              <span class="text-gray-600 font-medium">التاريخ:</span>
              <span class="font-mono text-gray-800">{{ receipt()?.dateTimeLocal }}</span>
            </div>
          </div>

          <!-- 4. Products, 5. Quantities, 6. Unit Selling Prices -->
          <table class="w-full text-right text-[11px] border-collapse receipt-table">
            <thead>
              <tr class="border-b-2 border-gray-900 text-gray-800 font-bold">
                <th class="py-1.5 text-right font-bold">الصنف</th>
                <th class="py-1.5 text-center font-bold w-14">الكمية</th>
                <th class="py-1.5 text-left font-bold w-20">السعر</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-200">
              @for (item of receipt()?.items; track item.productName) {
                <tr class="receipt-row">
                  <td class="py-1.5 font-semibold text-gray-900 leading-tight">{{ item.productName }}</td>
                  <td class="py-1.5 text-center font-bold font-mono text-gray-800">{{ item.quantity }}</td>
                  <td class="py-1.5 text-left font-bold font-mono text-gray-900">{{ item.unitSellingPrice | number:'1.2-2' }}</td>
                </tr>
              }
            </tbody>
          </table>

          <!-- 7. Total Amount, 8. Paid Amount, 9. Remaining Amount -->
          <div class="pt-2.5 border-t-2 border-gray-900 space-y-1.5 text-xs receipt-totals">
            <div class="flex justify-between items-center font-black text-sm text-gray-900">
              <span>إجمالي الفاتورة:</span>
              <span class="font-mono text-base">{{ receipt()?.totalAmount | number:'1.2-2' }} ج.م</span>
            </div>
            <div class="flex justify-between items-center text-gray-700 font-semibold">
              <span>المدفوع:</span>
              <span class="font-mono">{{ receipt()?.paidAmount | number:'1.2-2' }} ج.م</span>
            </div>
            <div
              class="flex justify-between items-center font-bold pt-1 border-t border-dashed border-gray-300"
              [ngClass]="(receipt()?.remainingAmount || 0) > 0 ? 'text-[#DC2626]' : 'text-gray-900'"
            >
              <span>المتبقي:</span>
              <span class="font-mono text-sm">{{ receipt()?.remainingAmount | number:'1.2-2' }} ج.م</span>
            </div>
          </div>

          <!-- Professional Brand Footer -->
          <div class="text-center pt-2.5 border-t border-gray-300 text-[10px] text-gray-600 space-y-0.5 receipt-footer">
            <p class="font-bold text-gray-800">شكراً لزيارتكم • يونس للعطور ومستحضرات التجميل</p>
          </div>
        </div>
      </div>

      <div modal-footer class="flex items-center justify-between w-full">
        <app-button
          variant="secondary"
          size="sm"
          (btnClick)="onClose()"
        >
          معاملة بيع جديدة
        </app-button>

        <button
          type="button"
          (click)="printReceipt()"
          class="px-4 py-2.5 rounded-xl text-xs font-bold text-[#1C1426] bg-gradient-to-r from-[#F2BE45] to-[#D99B32] hover:from-[#D99B32] hover:to-[#B45309] transition-all shadow-lg flex items-center gap-2 cursor-pointer active:scale-95"
        >
          <span>🖨️</span>
          <span>طباعة الإيصال الحراري 80مم</span>
        </button>
      </div>
    </app-modal>
  `,
  styles: [`
    @media print {
      @page {
        size: 80mm auto;
        margin: 0;
      }
      body {
        margin: 0 !important;
        padding: 0 !important;
        background: #ffffff !important;
      }
      body * {
        visibility: hidden !important;
      }
      #printable-thermal-receipt,
      #printable-thermal-receipt * {
        visibility: visible !important;
      }
      #printable-thermal-receipt {
        position: absolute !important;
        left: 0 !important;
        right: 0 !important;
        top: 0 !important;
        width: 76mm !important;
        max-width: 76mm !important;
        margin: 0 auto !important;
        padding: 4mm 2mm !important;
        border: none !important;
        border-radius: 0 !important;
        box-shadow: none !important;
        background: #ffffff !important;
        color: #000000 !important;
      }
      .brand-badge {
        display: none !important;
      }
      .brand-rule {
        background: #000000 !important;
        height: 1px !important;
      }
      .receipt-header, .receipt-meta, .receipt-totals, .receipt-footer {
        border-color: #000000 !important;
      }
      .receipt-row {
        page-break-inside: avoid;
      }
    }
  `]
})
export class SimpleReceiptModalComponent {
  readonly isOpen = input<boolean>(false);
  readonly receipt = input<SimpleSalesReceiptDto | null>(null);

  readonly closed = output<void>();

  onClose(): void {
    this.closed.emit();
  }

  printReceipt(): void {
    window.print();
  }
}
