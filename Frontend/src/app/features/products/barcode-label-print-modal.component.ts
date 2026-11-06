import { Component, inject, input, output, effect, signal, ViewEncapsulation } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ProductsService } from '../../core/services/products.service';
import { ToastService } from '../../core/services/toast.service';
import { BarcodeLabelDto, formatBarcodeImageSrc } from '../../core/models/product.models';
import { ModalComponent } from '../../shared/components/modal/modal.component';
import { ButtonComponent } from '../../shared/components/button/button.component';
import { LoadingSpinnerComponent } from '../../shared/components/loading-spinner/loading-spinner.component';

/**
 * Barcode Thermal Label Print Modal Component
 * Previews and prints adhesive thermal barcode labels formatted for thermal label rolls.
 * Strictly enforces Decision 01: Only Selling Price is displayed; Purchase Price and Supplier Name are excluded.
 * Provides isolated thermal print rendering hiding all application chrome and background UI.
 * Reference: Implementation-Plans/Frontend/10-PRODUCTS/SCREENS/BARCODE-LABEL-PRINT-MODAL.md
 */
@Component({
  selector: 'app-barcode-label-print-modal',
  standalone: true,
  encapsulation: ViewEncapsulation.None,
  imports: [CommonModule, DecimalPipe, FormsModule, ModalComponent, ButtonComponent, LoadingSpinnerComponent],
  template: `
    <app-modal
      [isOpen]="isOpen()"
      title="طباعة ملصقات الباركود الحرارية"
      size="md"
      [hasFooter]="true"
      (closed)="onClose()"
    >
      @if (isLoading()) {
        <div class="flex flex-col items-center justify-center p-8">
          <app-loading-spinner size="md" message="جاري تجهيز بيانات ملصق الباركود..." />
        </div>
      } @else if (error()) {
        <div class="p-4 rounded-xl bg-[#7F1D1D]/30 border border-[#EF4444] text-[#FCA5A5] text-xs text-center" dir="rtl">
          <p class="font-semibold">{{ error() }}</p>
          <p class="mt-1 text-[11px] text-[#B9AFC2]">يرجى التأكد من توليد باركود للمنتج أولاً قبل محاولة الطباعة.</p>
        </div>
      } @else if (labelData()) {
        <div class="space-y-5 select-none" dir="rtl">
          <!-- Physical Sticker Mockup Container -->
          <div class="flex flex-col items-center justify-center p-4 rounded-xl bg-[#1C1426] border border-[#453157]">
            <p class="text-[11px] text-[#B9AFC2] mb-2 font-medium">معاينة الملصق الحراري الفعلي (Thermal Sticker):</p>

            <!-- White Adhesive Label Mockup (Decision 01) -->
            <div
              id="thermal-label-preview"
              class="w-64 p-3 bg-white text-black rounded-lg shadow-xl border border-gray-300 text-center flex flex-col items-center justify-between transition-all"
              [style.width]="selectedRollSize === '50x30' ? '280px' : '256px'"
              [style.min-height]="selectedRollSize === '50x30' ? '140px' : '120px'"
            >
              <!-- 1. Product Name -->
              <h3 class="text-xs font-bold text-gray-900 leading-tight truncate w-full px-1">
                {{ labelData()?.productName }}
              </h3>

              <!-- 2. Code 128 Barcode Image -->
              <div class="my-1.5 w-full flex items-center justify-center">
                @if (labelData()?.barcodeImageBase64) {
                  <img
                    [src]="formatBarcodeSrc(labelData()?.barcodeImageBase64)"
                    alt="Code 128 Barcode"
                    class="h-10 max-w-full object-contain filter contrast-125"
                  />
                }
              </div>

              <!-- 3. Sequential Barcode Number -->
              <div class="text-[11px] font-mono font-bold tracking-wider text-gray-800 -mt-1">
                {{ labelData()?.barcodeNumber }}
              </div>

              <!-- 4. Selling Price strictly per DEC-01 (Purchase price is strictly excluded) -->
              <div class="mt-1 pt-1 border-t border-gray-300 w-full flex items-center justify-center gap-1 font-bold text-xs text-black">
                <span>السعر:</span>
                <span class="text-sm font-extrabold">{{ labelData()?.sellingPrice | number: '1.2-2' }}</span>
                <span>ج.م</span>
              </div>
            </div>

            <!-- Invariant Note Box (DEC-01) -->
            <div class="mt-3 p-2.5 rounded-lg bg-[#30213D] border border-[#453157] text-[11px] text-[#D99B32] text-center w-full">
              ℹ️ <strong>حماية البيانات التجارية (DEC-01):</strong> يُطبع سعر البيع فقط للجمهور. سعر الشراء واسم المورد محجوبان تماماً من ملصقات الباركود.
            </div>
          </div>

          <!-- Print Configuration -->
          <div class="space-y-4">
            <!-- Copy Count Selector -->
            <div>
              <label class="block text-xs font-medium text-[#B9AFC2] mb-1.5">
                عدد النسخ المطلوبة للطباعة:
              </label>
              <div class="flex items-center gap-2">
                <button
                  type="button"
                  (click)="decrementCopies()"
                  [disabled]="copies() <= 1"
                  class="w-10 h-10 rounded-lg bg-[#1C1426] border border-[#453157] text-[#F4EFF8] hover:bg-[#453157] disabled:opacity-40 font-bold text-lg flex items-center justify-center"
                >
                  -
                </button>
                <input
                  type="number"
                  min="1"
                  max="100"
                  [ngModel]="copies()"
                  (ngModelChange)="onCopiesChange($event)"
                  class="w-20 text-center rounded-lg bg-[#1C1426] border border-[#453157] text-[#F2BE45] font-bold text-base py-2 focus:outline-none focus:ring-2 focus:ring-[#F2BE45]"
                />
                <button
                  type="button"
                  (click)="incrementCopies()"
                  [disabled]="copies() >= 100"
                  class="w-10 h-10 rounded-lg bg-[#1C1426] border border-[#453157] text-[#F4EFF8] hover:bg-[#453157] disabled:opacity-40 font-bold text-lg flex items-center justify-center"
                >
                  +
                </button>

                <!-- Quick Presets -->
                <div class="flex items-center gap-1.5 mr-auto">
                  @for (preset of [5, 10, 25, 50]; track preset) {
                    <button
                      type="button"
                      (click)="setPresetCopies(preset)"
                      class="px-2.5 py-1.5 rounded-md text-xs font-semibold bg-[#1C1426] border border-[#453157] text-[#B9AFC2] hover:text-[#F2BE45] hover:border-[#F2BE45] transition-colors"
                    >
                      {{ preset }}
                    </button>
                  }
                </div>
              </div>
            </div>

            <!-- Thermal Roll Size Selector -->
            <div>
              <label class="block text-xs font-medium text-[#B9AFC2] mb-1.5">
                مقاس الملصق الحراري:
              </label>
              <select
                [(ngModel)]="selectedRollSize"
                class="w-full rounded-lg bg-[#1C1426] border border-[#453157] text-[#F4EFF8] px-3.5 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#F2BE45]"
              >
                <option value="38x25">38مم × 25مم (القياسي لزجاجات وعطور يونس)</option>
                <option value="50x30">50مم × 30مم (ملصق عريض للعلب الكرتونية)</option>
              </select>
            </div>
          </div>
        </div>
      }

      <div modal-footer class="flex items-center justify-end gap-3 w-full">
        <app-button
          variant="secondary"
          size="md"
          (btnClick)="onClose()"
        >
          إلغاء
        </app-button>

        <app-button
          variant="primary"
          size="md"
          [disabled]="isLoading() || !!error() || !labelData()"
          (btnClick)="printLabels()"
        >
          <div class="flex items-center gap-2">
            <span>🖨️</span>
            <span>تأكيد الطباعة ({{ copies() }} ملصق)</span>
          </div>
        </app-button>
      </div>
    </app-modal>

    <!-- Dedicated Isolated Thermal Barcode Labels Print Container -->
    <!-- Invisible on screen; rendered strictly during printing -->
    @if (labelData()) {
      <div
        id="barcode-isolated-print-container"
        [class]="'print-roll-' + selectedRollSize"
        aria-hidden="true"
        dir="rtl"
      >
        @for (i of getCopiesArray(); track $index; let last = $last) {
          <div class="thermal-label-page" [class.page-break]="!last">
            <!-- 1. Product Name -->
            <div class="label-print-name">
              {{ labelData()?.productName }}
            </div>

            <!-- 2. Code 128 Barcode Image -->
            <div class="label-print-barcode-box">
              @if (labelData()?.barcodeImageBase64) {
                <img
                  [src]="formatBarcodeSrc(labelData()?.barcodeImageBase64)"
                  alt="Code 128 Barcode"
                  class="label-print-barcode-img"
                />
              }
            </div>

            <!-- 3. Sequential Barcode Number -->
            <div class="label-print-barcode-num">
              {{ labelData()?.barcodeNumber }}
            </div>

            <!-- 4. Selling Price strictly per Decision 01 -->
            <div class="label-print-price-row">
              <span>السعر:</span>
              <span class="label-print-price-val">{{ labelData()?.sellingPrice | number: '1.2-2' }}</span>
              <span>ج.م</span>
            </div>
          </div>
        }
      </div>
    }
  `,
  styles: [`
    /* Screen display: Print container is strictly hidden */
    #barcode-isolated-print-container {
      display: none !important;
    }

    /* Isolated Print Media Styling */
    @media print {
      @page {
        margin: 0 !important;
      }

      html, body {
        margin: 0 !important;
        padding: 0 !important;
        background: #ffffff !important;
        color: #000000 !important;
        width: 100% !important;
        height: auto !important;
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
      }

      /* Hide entire application shell, product details, sidebar, navbar, and modals */
      body.printing-barcode-labels * {
        visibility: hidden !important;
      }

      /* Exclusively show the isolated barcode print container and its direct children */
      body.printing-barcode-labels #barcode-isolated-print-container,
      body.printing-barcode-labels #barcode-isolated-print-container * {
        visibility: visible !important;
      }

      body.printing-barcode-labels #barcode-isolated-print-container {
        display: block !important;
        position: absolute !important;
        left: 0 !important;
        top: 0 !important;
        width: 100% !important;
        margin: 0 !important;
        padding: 0 !important;
        background: #ffffff !important;
        z-index: 9999999 !important;
      }

      /* 38mm x 25mm Standard Roll Layout */
      .print-roll-38x25 .thermal-label-page {
        width: 38mm !important;
        height: 25mm !important;
        max-width: 38mm !important;
        max-height: 25mm !important;
        padding: 1.2mm 1.5mm !important;
        box-sizing: border-box !important;
        margin: 0 auto !important;
        display: flex !important;
        flex-direction: column !important;
        justify-content: space-between !important;
        align-items: center !important;
        text-align: center !important;
        background: #ffffff !important;
        color: #000000 !important;
        overflow: hidden !important;
      }

      .print-roll-38x25 .label-print-name {
        font-family: 'IBM Plex Sans Arabic', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
        font-size: 7pt !important;
        font-weight: 800 !important;
        line-height: 1 !important;
        max-height: 2.2em !important;
        overflow: hidden !important;
        text-overflow: ellipsis !important;
        white-space: nowrap !important;
        width: 100% !important;
        margin: 0 !important;
        padding: 0 0.5mm !important;
        color: #000000 !important;
      }

      .print-roll-38x25 .label-print-barcode-box {
        width: 100% !important;
        height: 10mm !important;
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
        margin: 0.5mm 0 !important;
        overflow: hidden !important;
      }

      .print-roll-38x25 .label-print-barcode-img {
        max-width: 95% !important;
        max-height: 100% !important;
        object-fit: contain !important;
        image-rendering: -webkit-optimize-contrast !important;
        image-rendering: crisp-edges !important;
        filter: contrast(150%) !important;
      }

      .print-roll-38x25 .label-print-barcode-num {
        font-family: monospace, 'Courier New', Courier !important;
        font-size: 7.5pt !important;
        font-weight: 800 !important;
        letter-spacing: 1.5px !important;
        margin: 0 !important;
        color: #000000 !important;
        line-height: 1 !important;
      }

      .print-roll-38x25 .label-print-price-row {
        width: 100% !important;
        border-top: 0.5pt solid #000000 !important;
        padding-top: 0.5mm !important;
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
        gap: 2px !important;
        font-size: 7pt !important;
        font-weight: 700 !important;
        color: #000000 !important;
        line-height: 1 !important;
      }

      .print-roll-38x25 .label-print-price-val {
        font-size: 8.5pt !important;
        font-weight: 900 !important;
      }

      /* 50mm x 30mm Wide Roll Layout */
      .print-roll-50x30 .thermal-label-page {
        width: 50mm !important;
        height: 30mm !important;
        max-width: 50mm !important;
        max-height: 30mm !important;
        padding: 1.8mm 2mm !important;
        box-sizing: border-box !important;
        margin: 0 auto !important;
        display: flex !important;
        flex-direction: column !important;
        justify-content: space-between !important;
        align-items: center !important;
        text-align: center !important;
        background: #ffffff !important;
        color: #000000 !important;
        overflow: hidden !important;
      }

      .print-roll-50x30 .label-print-name {
        font-family: 'IBM Plex Sans Arabic', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
        font-size: 8.5pt !important;
        font-weight: 800 !important;
        line-height: 1.1 !important;
        overflow: hidden !important;
        text-overflow: ellipsis !important;
        white-space: nowrap !important;
        width: 100% !important;
        margin: 0 !important;
        padding: 0 1mm !important;
        color: #000000 !important;
      }

      .print-roll-50x30 .label-print-barcode-box {
        width: 100% !important;
        height: 13mm !important;
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
        margin: 0.5mm 0 !important;
        overflow: hidden !important;
      }

      .print-roll-50x30 .label-print-barcode-img {
        max-width: 95% !important;
        max-height: 100% !important;
        object-fit: contain !important;
        image-rendering: -webkit-optimize-contrast !important;
        image-rendering: crisp-edges !important;
        filter: contrast(150%) !important;
      }

      .print-roll-50x30 .label-print-barcode-num {
        font-family: monospace, 'Courier New', Courier !important;
        font-size: 8.5pt !important;
        font-weight: 800 !important;
        letter-spacing: 1.5px !important;
        margin: 0 !important;
        color: #000000 !important;
        line-height: 1 !important;
      }

      .print-roll-50x30 .label-print-price-row {
        width: 100% !important;
        border-top: 0.5pt solid #000000 !important;
        padding-top: 0.5mm !important;
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
        gap: 2px !important;
        font-size: 8pt !important;
        font-weight: 700 !important;
        color: #000000 !important;
        line-height: 1 !important;
      }

      .print-roll-50x30 .label-print-price-val {
        font-size: 10pt !important;
        font-weight: 900 !important;
      }

      /* Clean page breaks between consecutive sticker pages */
      .page-break {
        page-break-after: always !important;
        break-after: page !important;
      }
    }
  `]
})
export class BarcodeLabelPrintModalComponent {
  private readonly productsService = inject(ProductsService);
  private readonly toast = inject(ToastService);

  readonly isOpen = input<boolean>(false);
  readonly productId = input<number | null>(null);

  readonly closed = output<void>();

  readonly labelData = signal<BarcodeLabelDto | null>(null);
  readonly isLoading = signal<boolean>(false);
  readonly error = signal<string | null>(null);

  readonly copies = signal<number>(10);
  selectedRollSize: string = '38x25';

  constructor() {
    effect(() => {
      const open = this.isOpen();
      const id = this.productId();

      if (open && id) {
        this.fetchLabelData(id);
      } else {
        this.labelData.set(null);
        this.error.set(null);
        this.copies.set(10);
      }
    });
  }

  formatBarcodeSrc(raw: string | null | undefined): string {
    return formatBarcodeImageSrc(raw);
  }

  getCopiesArray(): number[] {
    const count = Math.max(1, Math.min(100, this.copies() || 1));
    return Array.from({ length: count }, (_, i) => i);
  }

  fetchLabelData(id: number): void {
    this.isLoading.set(true);
    this.error.set(null);

    this.productsService.getBarcodeLabel(id).subscribe({
      next: (data) => {
        this.labelData.set(data);
        this.isLoading.set(false);
      },
      error: (err) => {
        this.isLoading.set(false);
        const detail = err.parsedError?.detail || 'تعذر جلب بيانات الباركود. يرجى توليد باركود للمنتج أولاً.';
        this.error.set(detail);
      }
    });
  }

  incrementCopies(): void {
    if (this.copies() < 100) {
      this.copies.update(c => c + 1);
    }
  }

  decrementCopies(): void {
    if (this.copies() > 1) {
      this.copies.update(c => c - 1);
    }
  }

  onCopiesChange(val: number): void {
    const num = Math.max(1, Math.min(100, Number(val) || 1));
    this.copies.set(num);
  }

  setPresetCopies(amount: number): void {
    this.copies.set(amount);
  }

  onClose(): void {
    this.closed.emit();
  }

  updateDynamicPageStyle(rollSize: string): void {
    const is38 = rollSize === '38x25';
    const w = is38 ? 38 : 50;
    const h = is38 ? 25 : 30;

    let styleEl = document.getElementById('thermal-label-dynamic-page-style') as HTMLStyleElement;
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = 'thermal-label-dynamic-page-style';
      document.head.appendChild(styleEl);
    }
    styleEl.textContent = `
      @media print {
        @page {
          size: ${w}mm ${h}mm !important;
          margin: 0 !important;
        }
      }
    `;
  }

  printLabels(): void {
    const data = this.labelData();
    if (!data) return;

    const count = this.copies();
    this.toast.showSuccess(`تم إرسال أمر طباعة ${count} ملصق حراري بنجاح`);

    // Configure page dimensions
    this.updateDynamicPageStyle(this.selectedRollSize);

    // Apply print isolation class to body
    document.body.classList.add('printing-barcode-labels');

    const cleanUp = () => {
      document.body.classList.remove('printing-barcode-labels');
      this.onClose();
    };

    const executePrint = () => {
      try {
        window.print();
      } catch {
        // Non-blocking fallback
      } finally {
        setTimeout(cleanUp, 100);
      }
    };

    const imgSrc = this.formatBarcodeSrc(data.barcodeImageBase64);
    if (!imgSrc) {
      executePrint();
      return;
    }

    // Preload image to guarantee complete decoding before print dialog opens
    const img = new Image();
    img.src = imgSrc;
    if (img.complete) {
      executePrint();
    } else {
      img.onload = () => executePrint();
      img.onerror = () => executePrint();
    }
  }
}
