import { Component, input, output } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { SimpleSalesReceiptDto } from '../../core/models/pos.models';
import { ModalComponent } from '../../shared/components/modal/modal.component';
import { ButtonComponent } from '../../shared/components/button/button.component';

/**
 * Simple Sales Receipt Modal Component
 * Strictly enforces Decision 07: exactly 9 items on thermal 80mm paper receipt.
 * Cashier name, customer name, and payment method details are strictly excluded.
 * Reference: Implementation-Plans/Frontend/08-SALES/SCREENS/POS-CASHIER-REGISTER-SCREEN.md
 */
@Component({
  selector: 'app-simple-receipt-modal',
  standalone: true,
  imports: [CommonModule, DecimalPipe, ModalComponent, ButtonComponent],
  template: `
    <app-modal
      [isOpen]="isOpen()"
      [title]="'إيصال البيع الحراري المعتمد (DEC-07)'"
      [size]="'md'"
      (closed)="onClose()"
    >
      <div class="space-y-4 select-none" dir="rtl">
        <!-- Success Banner -->
        <div class="p-3.5 rounded-xl bg-[#14532D]/40 border border-[#22C55E]/60 text-xs text-[#BBF7D0] flex items-center gap-2.5">
          <span class="text-lg text-[#4ADE80]">✅</span>
          <span class="font-bold">تم إتمام عملية البيع وخصم المخزون بنجاح</span>
        </div>

        <!-- 80mm Thermal Receipt Simulation Container -->
        <div
          id="printable-thermal-receipt"
          class="p-5 rounded-xl bg-white text-black font-mono text-xs shadow-inner space-y-3 border-2 border-dashed border-[#B9AFC2]"
          dir="rtl"
        >
          <!-- 1. Store Name (Approved: يونس للعطور ومستحضرات التجميل) -->
          <div class="text-center pb-2 border-b border-black">
            <h2 class="text-sm font-bold tracking-tight">
              {{ receipt()?.storeName || 'يونس للعطور ومستحضرات التجميل' }}
            </h2>
            <p class="text-[10px] text-gray-700">إيصال مبيعات رسمي معتمد</p>
          </div>

          <!-- 2. Invoice Number & 3. Cairo Date/Time -->
          <div class="flex justify-between text-[11px] pb-2 border-b border-gray-400">
            <div>
              <span class="text-gray-600">رقم الفاتورة: </span>
              <strong>{{ receipt()?.invoiceNumber }}</strong>
            </div>
            <div>
              <span class="text-gray-600">التاريخ: </span>
              <span>{{ receipt()?.dateTimeLocal }}</span>
            </div>
          </div>

          <!-- 4. Products, 5. Quantities, 6. Unit Selling Prices -->
          <table class="w-full text-right text-[11px]">
            <thead>
              <tr class="border-b border-black">
                <th class="py-1">الصنف</th>
                <th class="py-1 text-center">الكمية</th>
                <th class="py-1 text-left">السعر</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-300">
              @for (item of receipt()?.items; track item.productName) {
                <tr>
                  <td class="py-1 font-sans font-semibold">{{ item.productName }}</td>
                  <td class="py-1 text-center font-bold">{{ item.quantity }}</td>
                  <td class="py-1 text-left">{{ item.unitSellingPrice | number:'1.2-2' }}</td>
                </tr>
              }
            </tbody>
          </table>

          <!-- 7. Total Amount, 8. Paid Amount, 9. Remaining Amount -->
          <div class="pt-2 border-t-2 border-black space-y-1 text-xs">
            <div class="flex justify-between font-bold text-sm">
              <span>إجمالي الفاتورة:</span>
              <span>{{ receipt()?.totalAmount | number:'1.2-2' }} ج.م</span>
            </div>
            <div class="flex justify-between">
              <span>المدفوع:</span>
              <span>{{ receipt()?.paidAmount | number:'1.2-2' }} ج.م</span>
            </div>
            <div class="flex justify-between font-bold" [ngClass]="(receipt()?.remainingAmount || 0) > 0 ? 'text-red-700' : 'text-gray-900'">
              <span>المتبقي:</span>
              <span>{{ receipt()?.remainingAmount | number:'1.2-2' }} ج.م</span>
            </div>
          </div>

          <!-- Receipt Footer notice -->
          <div class="text-center pt-2 border-t border-gray-400 text-[10px] text-gray-600">
            <p>شكراً لزيارتكم • نسعد بخدمتكم دائماً</p>
            <p class="text-[9px] mt-0.5">مطابق للمواصفة القياسية لنقاط البيع (DEC-07)</p>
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
          class="px-4 py-2 rounded-xl text-xs font-bold text-[#1C1426] bg-[#F2BE45] hover:bg-[#D99B32] transition-colors shadow-lg flex items-center gap-1.5 cursor-pointer"
        >
          <span>🖨️</span>
          <span>طباعة الإيصال الحراري 80مم</span>
        </button>
      </div>
    </app-modal>
  `,
  styles: [`
    @media print {
      body * {
        visibility: hidden;
      }
      #printable-thermal-receipt, #printable-thermal-receipt * {
        visibility: visible;
      }
      #printable-thermal-receipt {
        position: absolute;
        left: 0;
        top: 0;
        width: 80mm;
        margin: 0;
        padding: 5mm;
        border: none !important;
        box-shadow: none !important;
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
