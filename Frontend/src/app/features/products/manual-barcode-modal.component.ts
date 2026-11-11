import { Component, ElementRef, OnDestroy, OnInit, ViewChild, effect, inject, input, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';
import { ProductsService } from '../../core/services/products.service';
import { BarcodeScannerService } from '../../core/services/barcode-scanner.service';
import { ToastService } from '../../core/services/toast.service';
import { BarcodeDto, RegisterManualBarcodeRequest } from '../../core/models/product.models';
import { ModalComponent } from '../../shared/components/modal/modal.component';
import { ButtonComponent } from '../../shared/components/button/button.component';

/**
 * Manual Barcode Registration Modal Component
 * Enables registering an existing manufacturer/package barcode to a product via
 * physical barcode scanner or manual typing.
 * Preserves exact digits (including leading zeros) and enforces unique assignment rules.
 */
@Component({
  selector: 'app-manual-barcode-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, ModalComponent, ButtonComponent],
  template: `
    <app-modal
      [isOpen]="isOpen()"
      title="إضافة باركود يدوي / مصنعي للمنتج"
      size="md"
      [hasFooter]="true"
      (closed)="onClose()"
    >
      <div class="space-y-4 select-none" dir="rtl">
        <!-- Target Product Info Banner -->
        <div class="p-3.5 rounded-xl bg-[#1C1426] border border-[#453157] flex items-center justify-between">
          <div>
            <p class="text-[11px] text-[#B9AFC2]">المنتج المستهدف:</p>
            <p class="text-sm font-bold text-[#F4EFF8]">{{ productName() }}</p>
          </div>
          @if (currentBarcode()) {
            <div class="text-left">
              <p class="text-[10px] text-[#B9AFC2]">الباركود الحالي (سيُؤرشف):</p>
              <span class="inline-block px-2.5 py-1 rounded bg-[#7F1D1D]/30 border border-[#EF4444]/60 text-[#FCA5A5] font-mono text-xs font-bold line-through">
                {{ currentBarcode() }}
              </span>
            </div>
          }
        </div>

        @if (currentBarcode()) {
          <!-- Notice when replacing an active barcode -->
          <div class="p-3 rounded-xl bg-[#78350F]/30 border border-[#F59E0B]/70 text-xs text-[#FCD34D] space-y-1">
            <div class="flex items-center gap-1.5 font-bold">
              <span>⚠️</span>
              <span>تنبيه أرشفة الباركود الحالي:</span>
            </div>
            <p class="text-[11px] text-[#FDE68A] leading-relaxed">
              هذا المنتج لديه باركود حالي نشط. تسجيل باركود جديد سينقل الرمز القديم تلقائياً إلى الأرشيف التاريخي الدائم ويجعل الباركود الجديد هو المعتمد.
            </p>
          </div>
        }

        <!-- Barcode Input Section -->
        <div class="space-y-1.5">
          <label class="block text-xs font-bold text-[#F4EFF8]">
            رقم الباركود (امسح بالماسح أو اكتب يدوياً):
            <span class="text-[#EF4444]">*</span>
          </label>
          <div class="relative">
            <input
              #barcodeInput
              type="text"
              [value]="barcodeNumber()"
              (input)="onInputChange($event)"
              (keydown.enter)="onSubmit()"
              placeholder="امسح الباركود بجهاز المسح أو اكتب الرمز هنا..."
              [disabled]="isSubmitting()"
              autocomplete="off"
              spellcheck="false"
              class="w-full rounded-xl bg-[#1C1426] border border-[#453157] focus:border-[#F2BE45] focus:ring-2 focus:ring-[#F2BE45]/30 text-[#F4EFF8] placeholder-[#8E829B] px-4 py-3 text-sm font-mono tracking-widest text-center transition-all"
            />
            <div class="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-[#B9AFC2] pointer-events-none font-sans">
              ↵ Enter للحفظ
            </div>
          </div>
          <p class="text-[11px] text-[#B9AFC2]">
            يدعم باركود المصنع القياسي (EAN-13, UPC-A, EAN-8, Code 128) مع الحفاظ التام على الأصفار في البداية.
          </p>
        </div>

        @if (currentBarcode()) {
          <!-- Replacement Reason Input -->
          <div class="space-y-1.5">
            <label class="block text-xs font-medium text-[#B9AFC2]">
              سبب الاستبدال (اختياري للأرشيف):
            </label>
            <input
              type="text"
              [value]="replacementReason()"
              (input)="replacementReason.set($any($event.target).value)"
              placeholder="مثال: تسجيل باركود كرتونة المصنع الأصلية..."
              [disabled]="isSubmitting()"
              class="w-full rounded-xl bg-[#1C1426] border border-[#453157] text-[#F4EFF8] placeholder-[#8E829B] px-3.5 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#F2BE45]"
            />
          </div>
        }

        <!-- Conflict or Validation Alert -->
        @if (errorMessage()) {
          <div class="p-3.5 rounded-xl bg-[#7F1D1D]/40 border border-[#EF4444] text-[#FCA5A5] text-xs flex items-start gap-2 animate-shake">
            <span class="text-sm">❌</span>
            <div class="leading-relaxed">
              <p class="font-bold">تعذر تسجيل الباركود:</p>
              <p class="mt-0.5 text-[11px]">{{ errorMessage() }}</p>
            </div>
          </div>
        }

        <!-- Same Product Informational Notice -->
        @if (isSameBarcodeWarning()) {
          <div class="p-3.5 rounded-xl bg-[#78350F]/40 border border-[#F59E0B] text-[#FDE68A] text-xs flex items-start gap-2">
            <span class="text-sm">ℹ️</span>
            <div class="leading-relaxed">
              <p class="font-bold">تنبيه:</p>
              <p class="mt-0.5 text-[11px]">هذا الباركود مسجل بالفعل لهذا المنتج الحالي ولا حاجة لإعادة تسجيله.</p>
            </div>
          </div>
        }
      </div>

      <div modal-footer class="flex items-center justify-end gap-3 w-full" dir="rtl">
        <app-button
          variant="secondary"
          size="md"
          [disabled]="isSubmitting()"
          (btnClick)="onClose()"
        >
          تراجع وإلغاء
        </app-button>

        <app-button
          variant="primary"
          size="md"
          [loading]="isSubmitting()"
          [disabled]="isSubmitting() || !barcodeNumber().trim()"
          (btnClick)="onSubmit()"
        >
          <div class="flex items-center gap-1.5 font-bold text-xs sm:text-sm">
            <span>تسجيل وحفظ الباركود</span>
          </div>
        </app-button>
      </div>
    </app-modal>
  `
})
export class ManualBarcodeModalComponent implements OnInit, OnDestroy {
  @ViewChild('barcodeInput') barcodeInputRef?: ElementRef<HTMLInputElement>;

  readonly isOpen = input<boolean>(false);
  readonly productId = input<number | null>(null);
  readonly productName = input<string>('');
  readonly currentBarcode = input<string | null>(null);

  readonly closed = output<void>();
  readonly barcodeRegistered = output<BarcodeDto>();

  private readonly productsService = inject(ProductsService);
  private readonly barcodeScanner = inject(BarcodeScannerService);
  private readonly toast = inject(ToastService);

  readonly barcodeNumber = signal<string>('');
  readonly replacementReason = signal<string>('');
  readonly errorMessage = signal<string | null>(null);
  readonly isSameBarcodeWarning = signal<boolean>(false);
  readonly isSubmitting = signal<boolean>(false);

  private scannerSubscription?: Subscription;

  constructor() {
    // When modal opens, focus input and reset local state
    effect(() => {
      if (this.isOpen()) {
        this.barcodeNumber.set('');
        this.replacementReason.set('');
        this.errorMessage.set(null);
        this.isSameBarcodeWarning.set(false);
        this.isSubmitting.set(false);

        setTimeout(() => {
          this.barcodeInputRef?.nativeElement?.focus();
        }, 150);
      }
    });
  }

  ngOnInit(): void {
    // Listen to hardware barcode scanner events when modal is open
    this.scannerSubscription = this.barcodeScanner.scannedBarcode$.subscribe((code) => {
      if (this.isOpen() && !this.isSubmitting()) {
        const trimmed = code.trim();
        if (trimmed) {
          this.barcodeNumber.set(trimmed);
          this.onSubmit();
        }
      }
    });
  }

  ngOnDestroy(): void {
    this.scannerSubscription?.unsubscribe();
  }

  onInputChange(event: Event): void {
    const val = (event.target as HTMLInputElement).value;
    this.barcodeNumber.set(val);
    this.errorMessage.set(null);
    this.isSameBarcodeWarning.set(false);
  }

  onClose(): void {
    if (this.isSubmitting()) return;
    this.errorMessage.set(null);
    this.isSameBarcodeWarning.set(false);
    this.closed.emit();
  }

  onSubmit(): void {
    const pId = this.productId();
    const rawCode = this.barcodeNumber();
    const trimmed = rawCode.trim();

    if (!pId) return;

    if (!trimmed) {
      this.errorMessage.set('يرجى مسح أو إدخال رقم الباركود أولاً.');
      return;
    }

    // Check if same barcode as currently active on this product
    const current = this.currentBarcode()?.trim();
    if (current && current.toLowerCase() === trimmed.toLowerCase()) {
      this.isSameBarcodeWarning.set(true);
      this.errorMessage.set(null);
      return;
    }

    this.isSubmitting.set(true);
    this.errorMessage.set(null);
    this.isSameBarcodeWarning.set(false);

    const req: RegisterManualBarcodeRequest = {
      barcodeNumber: trimmed,
      replacementReason: this.replacementReason().trim() || null
    };

    this.productsService.registerManualBarcode(pId, req).subscribe({
      next: (barcodeDto) => {
        this.isSubmitting.set(false);
        this.toast.showSuccess(`تم تسجيل الباركود اليدوي بنجاح: ${barcodeDto.barcodeNumber}`);
        this.barcodeRegistered.emit(barcodeDto);
        this.closed.emit();
      },
      error: (err) => {
        this.isSubmitting.set(false);
        const detail = err.parsedError?.detail || err.error?.detail || 'تعذر تسجيل الباركود، يرجى التحقق من صحة الرمز والرمز غير المكرر';

        if (detail.includes('BARCODE_ALREADY_ASSIGNED_TO_THIS_PRODUCT') || detail.includes('مسجل بالفعل لهذا المنتج')) {
          this.isSameBarcodeWarning.set(true);
        } else {
          this.errorMessage.set(detail);
        }
      }
    });
  }
}
