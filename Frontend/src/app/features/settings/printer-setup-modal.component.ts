import {
  Component,
  input,
  output,
  signal,
  computed,
  inject,
  effect,
  ChangeDetectionStrategy
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ModalComponent } from '../../shared/components/modal/modal.component';
import { PrintingConfigurationService } from '../../core/services/printing-configuration.service';
import { PrinterDiscoveryService } from '../../core/services/printer-discovery.service';
import { QzTrayService } from '../../core/services/qz-tray.service';
import { ToastService } from '../../core/services/toast.service';
import { DiscoveredPrinter, PrinterSetupState, MissingPrinterRole } from '../../core/models/printing.models';

/**
 * First-Time Printer Setup & Hardware Reconfiguration Modal
 * Younes Perfumes & Cosmetics POS System
 *
 * Responsibilities:
 * - Guides the cashier through explicit one-time printer role assignment (Receipt vs Barcode).
 * - Discovers installed Windows printers through QZ Tray API.
 * - Prevents automatic silent assignment without cashier confirmation.
 * - Detects missing or renamed printers (Scenario C) and allows re-selection preserving valid printers.
 * - Handles QZ Tray offline (Scenario D) and empty spooler (Scenario E) with dedicated recovery states.
 * - Validates and saves confirmed configuration to workstation localStorage.
 */
@Component({
  selector: 'app-printer-setup-modal',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, ModalComponent],
  template: `
    <app-modal
      [isOpen]="isOpen()"
      [size]="'lg'"
      title="إعداد الطابعات — محطة نقطة البيع"
      (closed)="onClose()"
    >
      <div class="space-y-6 text-xs text-[#F4EFF8]" dir="rtl">
        <!-- Header Info & Explanation -->
        <div class="p-3.5 rounded-xl bg-[#1C1426] border border-[#453157] flex items-center justify-between gap-3 flex-wrap">
          <div class="flex items-center gap-2.5">
            <span class="text-2xl p-2 rounded-xl bg-[#30213D] text-[#F2BE45]">🖨️</span>
            <div>
              <h3 class="text-sm font-bold text-[#F4EFF8]">تهيئة طابعات نقطة البيع</h3>
              <p class="text-[11px] text-[#B9AFC2]">
                يتم هذا الإعداد لمرة واحدة فقط على هذا الجهاز لتحديد طابعة الفواتير وطابعة الباركود.
              </p>
            </div>
          </div>

          <!-- QZ Tray Status Badge -->
          <div class="flex items-center gap-2">
            @if (qzStatus() === 'connected') {
              <span class="px-2.5 py-1 rounded-full bg-[#14532D] text-[#4ADE80] text-[11px] font-bold border border-[#22C55E]/40 flex items-center gap-1.5">
                <span class="w-2 h-2 rounded-full bg-[#4ADE80] animate-pulse"></span>
                <span>خدمة الطباعة متصلة</span>
              </span>
            } @else if (qzStatus() === 'connecting') {
              <span class="px-2.5 py-1 rounded-full bg-[#78350F] text-[#FCD34D] text-[11px] font-bold border border-[#F59E0B]/40 flex items-center gap-1.5">
                <span class="w-2 h-2 rounded-full bg-[#FCD34D] animate-ping"></span>
                <span>جاري الاتصال...</span>
              </span>
            } @else {
              <span class="px-2.5 py-1 rounded-full bg-[#7F1D1D]/40 text-[#FCA5A5] text-[11px] font-bold border border-[#EF4444]/40 flex items-center gap-1.5">
                <span class="w-2 h-2 rounded-full bg-[#EF4444]"></span>
                <span>خدمة الطباعة غير متصلة</span>
              </span>
            }

            <button
              type="button"
              (click)="onRefreshPrinters()"
              [disabled]="isRefreshing()"
              title="تحديث قائمة الطابعات المكتشفة"
              class="p-1.5 rounded-lg bg-[#30213D] hover:bg-[#453157] text-[#F2BE45] border border-[#453157] transition-all cursor-pointer disabled:opacity-50"
            >
              <span [class.animate-spin]="isRefreshing()">🔄</span>
            </button>
          </div>
        </div>

        <!-- Scenario D: QZ Tray Offline Alert -->
        @if (setupState() === 'DISCOVERY_ERROR') {
          <div class="p-4 rounded-xl bg-[#7F1D1D]/30 border border-[#EF4444] text-[#FCA5A5] space-y-3">
            <div class="flex items-center gap-2 text-sm font-bold text-red-200">
              <span>⚠️</span>
              <span>برنامج QZ Tray غير متصل</span>
            </div>
            <p class="text-xs text-[#FCA5A5] leading-relaxed">
              تعذر الاتصال ببرنامج إدارة الطباعة (QZ Tray) على هذا الجهاز. يرجى التأكد من تشغيل البرنامج أولاً من شريط المهام في Windows، ثم النقر على زر "إعادة الاتصال والمحاولة".
            </p>
            <div class="pt-1">
              <button
                type="button"
                id="btn-retry-qz-connection"
                (click)="onRetryConnection()"
                [disabled]="isRetrying()"
                class="px-4 py-2 rounded-xl bg-[#EF4444] hover:bg-[#DC2626] text-white text-xs font-bold transition-all shadow flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                @if (isRetrying()) {
                  <span class="animate-spin text-sm">⏳</span>
                  <span>جاري إعادة المحاولة...</span>
                } @else {
                  <span>🔄</span>
                  <span>إعادة الاتصال والمحاولة</span>
                }
              </button>
            </div>
          </div>
        }

        <!-- Scenario E: No Printers Detected Alert -->
        @if (setupState() === 'NO_PRINTERS_FOUND') {
          <div class="p-4 rounded-xl bg-[#78350F]/30 border border-[#F59E0B] text-[#FCD34D] space-y-3">
            <div class="flex items-center gap-2 text-sm font-bold text-amber-200">
              <span>🔍</span>
              <span>لم يتم العثور على أي طابعات مثبتة</span>
            </div>
            <p class="text-xs text-[#FCD34D] leading-relaxed">
              نجح الاتصال ببرنامج الطباعة، ولكن لم يتم العثور على أي طابعات مثبتة في نظام التشغيل (Windows Spooler). يرجى التأكد من توصيل الطابعة عبر منفذ USB وتثبيت التعريف الخاص بها.
            </p>
            <div class="pt-1">
              <button
                type="button"
                id="btn-refresh-no-printers"
                (click)="onRefreshPrinters()"
                [disabled]="isRefreshing()"
                class="px-4 py-2 rounded-xl bg-[#F59E0B] hover:bg-[#D97706] text-[#1C1426] text-xs font-bold transition-all shadow flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <span>🔄</span>
                <span>تحديث قائمة الطابعات</span>
              </button>
            </div>
          </div>
        }

        <!-- Scenario C: Saved Printer Missing Alert -->
        @if (setupState() === 'PRINTER_MISSING') {
          <div class="p-4 rounded-xl bg-[#B45309]/20 border border-[#F59E0B] text-[#FDE68A] space-y-2">
            <div class="flex items-center gap-2 text-sm font-bold text-amber-300">
              <span>⚠️</span>
              <span>تنبيه: طابعة مثبتة مسبقاً غير متصلة</span>
            </div>
            <p class="text-xs leading-relaxed text-[#FDE68A]">
              @if (missingRole() === 'receipt') {
                طابعة الفواتير المحفوظة سابقاً (<strong class="text-white">{{ missingDetails().receiptName }}</strong>) غير متصلة أو تم تغيير اسمها في النظام. تم الاحتفاظ بطابعة الباركود الحالية. يرجى اختيار طابعة بديلة للفواتير.
              } @else if (missingRole() === 'barcode') {
                طابعة الباركود المحفوظة سابقاً (<strong class="text-white">{{ missingDetails().barcodeName }}</strong>) غير متصلة أو تم تغيير اسمها في النظام. تم الاحتفاظ بطابعة الفواتير الحالية. يرجى اختيار طابعة بديلة للباركود.
              } @else {
                كلا الطابعتين المحفوظتين سابقاً غير متصلتين بهذا الجهاز. يرجى إعادة تعيين الطابعات المتاحة وتأكيد الحفظ.
              }
            </p>
          </div>
        }

        <!-- Dual Printer Selection Form (Always displayed when printers are discovered) -->
        @if (discoveredPrinters().length > 0) {
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <!-- 1. Receipt Printer Card -->
            <div
              class="p-4 rounded-xl bg-[#1C1426] border transition-all space-y-3"
              [class.border-[#EF4444]]="missingRole() === 'receipt' || missingRole() === 'both'"
              [class.border-[#453157]]="missingRole() !== 'receipt' && missingRole() !== 'both'"
            >
              <div class="flex items-center justify-between border-b border-[#453157]/40 pb-2">
                <div class="flex items-center gap-2">
                  <span class="text-lg">🧾</span>
                  <h4 class="font-bold text-[#F4EFF8] text-xs sm:text-sm">طابعة الفواتير (Thermal Receipt 80mm)</h4>
                </div>
                <span class="text-[10px] px-2 py-0.5 rounded bg-[#F2BE45]/15 text-[#F2BE45] font-bold border border-[#F2BE45]/30">
                  DEC-07
                </span>
              </div>

              <div class="space-y-1.5">
                <label for="modalReceiptSelect" class="block text-[11px] font-semibold text-[#B9AFC2]">
                  اختر طابعة إيصالات المبيعات:
                </label>
                <select
                  id="modalReceiptSelect"
                  [value]="selectedReceiptPrinter() || ''"
                  (change)="onReceiptChange($event)"
                  class="w-full px-3 py-2 rounded-xl bg-[#100B18] border border-[#453157] text-[#F4EFF8] text-xs font-semibold focus:border-[#F2BE45] focus:outline-none"
                >
                  <option value="" disabled>-- حدد طابعة الفواتير --</option>
                  @for (printer of discoveredPrinters(); track printer.name) {
                    <option [value]="printer.name">
                      {{ printer.name }} {{ printer.isVirtual ? '(طابعة افتراضية / تجريبية)' : '' }} {{ printer.suggestedRole === 'receipt' ? '[مقترحة للفواتير]' : '' }}
                    </option>
                  }
                </select>

                @if (selectedReceiptPrinter()) {
                  <div class="flex items-center justify-between text-[11px] pt-1">
                    <span class="text-[#B9AFC2]">
                      المحددة: <strong class="text-[#F2BE45]">{{ selectedReceiptPrinter() }}</strong>
                    </span>
                    @if (isReceiptVirtual()) {
                      <span class="text-sky-400 font-semibold">(وضع افتراضي / تجريبي)</span>
                    }
                  </div>
                } @else {
                  <span class="text-[11px] text-[#EF4444] font-medium block pt-1">
                    * يجب اختيار طابعة الفواتير لإتمام الإعداد
                  </span>
                }
              </div>

              <!-- Options -->
              <div class="grid grid-cols-2 gap-2 pt-1 text-[11px]">
                <div>
                  <label class="block text-[#B9AFC2] mb-1">عرض الورق:</label>
                  <input
                    type="text"
                    readonly
                    value="80 مم (المعتمد)"
                    class="w-full px-2 py-1.5 rounded-lg bg-[#100B18] border border-[#453157] text-[#B9AFC2] text-xs cursor-not-allowed"
                  />
                </div>
                <div>
                  <label for="modalReceiptCopies" class="block text-[#B9AFC2] mb-1">عدد النسخ:</label>
                  <input
                    id="modalReceiptCopies"
                    type="number"
                    min="1"
                    max="5"
                    [value]="selectedReceiptCopies()"
                    (input)="onReceiptCopiesChange($event)"
                    class="w-full px-2 py-1.5 rounded-lg bg-[#100B18] border border-[#453157] text-[#F4EFF8] text-xs font-bold focus:border-[#F2BE45] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <!-- 2. Barcode Printer Card -->
            <div
              class="p-4 rounded-xl bg-[#1C1426] border transition-all space-y-3"
              [class.border-[#EF4444]]="missingRole() === 'barcode' || missingRole() === 'both'"
              [class.border-[#453157]]="missingRole() !== 'barcode' && missingRole() !== 'both'"
            >
              <div class="flex items-center justify-between border-b border-[#453157]/40 pb-2">
                <div class="flex items-center gap-2">
                  <span class="text-lg">🏷️</span>
                  <h4 class="font-bold text-[#F4EFF8] text-xs sm:text-sm">طابعة الباركود (Thermal Label)</h4>
                </div>
                <span class="text-[10px] px-2 py-0.5 rounded bg-[#F2BE45]/15 text-[#F2BE45] font-bold border border-[#F2BE45]/30">
                  DEC-01
                </span>
              </div>

              <div class="space-y-1.5">
                <label for="modalBarcodeSelect" class="block text-[11px] font-semibold text-[#B9AFC2]">
                  اختر طابعة ملصقات الباركود:
                </label>
                <select
                  id="modalBarcodeSelect"
                  [value]="selectedBarcodePrinter() || ''"
                  (change)="onBarcodeChange($event)"
                  class="w-full px-3 py-2 rounded-xl bg-[#100B18] border border-[#453157] text-[#F4EFF8] text-xs font-semibold focus:border-[#F2BE45] focus:outline-none"
                >
                  <option value="" disabled>-- حدد طابعة الباركود --</option>
                  @for (printer of discoveredPrinters(); track printer.name) {
                    <option [value]="printer.name">
                      {{ printer.name }} {{ printer.isVirtual ? '(طابعة افتراضية / تجريبية)' : '' }} {{ printer.suggestedRole === 'barcode' ? '[مقترحة للباركود]' : '' }}
                    </option>
                  }
                </select>

                @if (selectedBarcodePrinter()) {
                  <div class="flex items-center justify-between text-[11px] pt-1">
                    <span class="text-[#B9AFC2]">
                      المحددة: <strong class="text-[#F2BE45]">{{ selectedBarcodePrinter() }}</strong>
                    </span>
                    @if (isBarcodeVirtual()) {
                      <span class="text-sky-400 font-semibold">(وضع افتراضي / تجريبي)</span>
                    }
                  </div>
                } @else {
                  <span class="text-[11px] text-[#EF4444] font-medium block pt-1">
                    * يجب اختيار طابعة الباركود لإتمام الإعداد
                  </span>
                }
              </div>

              <!-- Options -->
              <div class="grid grid-cols-2 gap-2 pt-1 text-[11px]">
                <div>
                  <label for="modalRollSizeSelect" class="block text-[#B9AFC2] mb-1">مقاس الملصق:</label>
                  <select
                    id="modalRollSizeSelect"
                    [value]="selectedBarcodeRollSize()"
                    (change)="onRollSizeChange($event)"
                    class="w-full px-2 py-1.5 rounded-lg bg-[#100B18] border border-[#453157] text-[#F4EFF8] text-xs font-semibold focus:border-[#F2BE45] focus:outline-none"
                  >
                    <option value="38x25-double">38×25 مم (ملصقان)</option>
                    <option value="38x25-single">38×25 مم (فردي)</option>
                    <option value="50x30">50×30 مم (كرتون)</option>
                  </select>
                </div>
                <div>
                  <label for="modalBarcodeCopies" class="block text-[#B9AFC2] mb-1">العدد الافتراضي:</label>
                  <input
                    id="modalBarcodeCopies"
                    type="number"
                    min="1"
                    max="100"
                    [value]="selectedBarcodeCopies()"
                    (input)="onBarcodeCopiesChange($event)"
                    class="w-full px-2 py-1.5 rounded-lg bg-[#100B18] border border-[#453157] text-[#F4EFF8] text-xs font-bold focus:border-[#F2BE45] focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </div>

          <!-- Confirmation Summary Box -->
          <div class="p-3.5 rounded-xl bg-[#1C1426]/70 border border-[#F2BE45]/30 space-y-2">
            <div class="text-[11px] font-bold text-[#F2BE45] flex items-center gap-1.5">
              <span>📋</span>
              <span>ملخص التعيينات المطلوب تأكيدها:</span>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <div class="p-2 rounded-lg bg-[#100B18] border border-[#453157] flex items-center justify-between">
                <span class="text-[#B9AFC2]">طابعة الفواتير:</span>
                <span class="font-bold" [class.text-[#F2BE45]="selectedReceiptPrinter()" [class.text-[#EF4444]="!selectedReceiptPrinter()">
                  {{ selectedReceiptPrinter() || 'لم يتم التحديد' }}
                </span>
              </div>
              <div class="p-2 rounded-lg bg-[#100B18] border border-[#453157] flex items-center justify-between">
                <span class="text-[#B9AFC2]">طابعة الباركود:</span>
                <span class="font-bold" [class.text-[#F2BE45]="selectedBarcodePrinter()" [class.text-[#EF4444]="!selectedBarcodePrinter()">
                  {{ selectedBarcodePrinter() || 'لم يتم التحديد' }}
                </span>
              </div>
            </div>
            @if (selectedReceiptPrinter() && selectedBarcodePrinter() && selectedReceiptPrinter() === selectedBarcodePrinter()) {
              <div class="text-[11px] text-amber-300 font-semibold flex items-center gap-1 pt-1">
                <span>ℹ️</span>
                <span>تنبيه: تم اختيار نفس الطابعة لكلا الدورين (الفواتير والباركود).</span>
              </div>
            }
          </div>
        }
      </div>

      <!-- Modal Footer -->
      <div modal-footer class="flex items-center justify-between w-full">
        <button
          type="button"
          (click)="onClose()"
          class="px-4 py-2 rounded-xl bg-[#30213D] hover:bg-[#453157] text-[#B9AFC2] hover:text-white text-xs font-semibold transition-all border border-[#453157] cursor-pointer"
        >
          إلغاء / لاحقاً
        </button>

        <button
          type="button"
          id="btn-confirm-save-printers"
          (click)="onSave()"
          [disabled]="!canSave()"
          class="px-5 py-2.5 rounded-xl bg-[#16A34A] hover:bg-[#15803D] active:bg-[#166534] disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-bold transition-all shadow-md flex items-center gap-2 cursor-pointer"
        >
          @if (isSaving()) {
            <span class="animate-spin text-sm">⏳</span>
            <span>جاري حفظ وتأكيد الإعدادات...</span>
          } @else {
            <span>💾</span>
            <span>حفظ إعدادات الطابعات</span>
          }
        </button>
      </div>
    </app-modal>
  `
})
export class PrinterSetupModalComponent {
  private readonly configService = inject(PrintingConfigurationService);
  private readonly discoveryService = inject(PrinterDiscoveryService);
  private readonly qzTrayService = inject(QzTrayService);
  private readonly toastService = inject(ToastService);

  readonly isOpen = input<boolean>(false);
  readonly closed = output<void>();
  readonly confirmed = output<void>();

  readonly setupState = this.configService.setupState;
  readonly missingRole = this.configService.missingPrinterRole;
  readonly missingDetails = this.configService.missingPrinterDetails;
  readonly discoveredPrinters = this.discoveryService.printers;
  readonly qzStatus = this.qzTrayService.status;

  readonly selectedReceiptPrinter = signal<string | null>(null);
  readonly selectedBarcodePrinter = signal<string | null>(null);
  readonly selectedReceiptCopies = signal<number>(1);
  readonly selectedBarcodeCopies = signal<number>(1);
  readonly selectedBarcodeRollSize = signal<string>('38x25-double');

  readonly isSaving = signal<boolean>(false);
  readonly isRetrying = signal<boolean>(false);
  readonly isRefreshing = this.discoveryService.isLoading;

  readonly isReceiptVirtual = computed(() => {
    const name = this.selectedReceiptPrinter();
    return name ? this.discoveryService.isVirtualPrinterName(name) : false;
  });

  readonly isBarcodeVirtual = computed(() => {
    const name = this.selectedBarcodePrinter();
    return name ? this.discoveryService.isVirtualPrinterName(name) : false;
  });

  readonly canSave = computed(() =>
    !!this.selectedReceiptPrinter() &&
    !!this.selectedBarcodePrinter() &&
    !this.isSaving()
  );

  constructor() {
    effect(() => {
      const open = this.isOpen();
      if (open) {
        this.initializeSelections();
      }
    });
  }

  private initializeSelections(): void {
    const current = this.configService.settings();
    const printers = this.discoveryService.printers();

    // 1. Receipt selection initialization
    let receipt = current.receiptPrinterName;
    if (!receipt || !this.discoveryService.isPrinterAvailable(receipt)) {
      // Suggest matching candidate if available, but do not auto-save
      const candidate = printers.find(p => p.suggestedRole === 'receipt') || printers.find(p => p.isVirtual);
      receipt = candidate ? candidate.name : (printers[0]?.name || null);
    }
    this.selectedReceiptPrinter.set(receipt);
    this.selectedReceiptCopies.set(current.receiptCopies || 1);

    // 2. Barcode selection initialization
    let barcode = current.barcodePrinterName;
    if (!barcode || !this.discoveryService.isPrinterAvailable(barcode)) {
      const candidate = printers.find(p => p.suggestedRole === 'barcode') || printers.find(p => p.isVirtual);
      barcode = candidate ? candidate.name : (printers[1]?.name || printers[0]?.name || null);
    }
    this.selectedBarcodePrinter.set(barcode);
    this.selectedBarcodeCopies.set(current.barcodeCopies || 1);
    this.selectedBarcodeRollSize.set(current.barcodeRollSize || '38x25-double');
  }

  onReceiptChange(event: Event): void {
    const select = event.target as HTMLSelectElement;
    this.selectedReceiptPrinter.set(select.value || null);
  }

  onBarcodeChange(event: Event): void {
    const select = event.target as HTMLSelectElement;
    this.selectedBarcodePrinter.set(select.value || null);
  }

  onReceiptCopiesChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    const val = Math.max(1, Math.min(5, parseInt(input.value, 10) || 1));
    this.selectedReceiptCopies.set(val);
  }

  onBarcodeCopiesChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    const val = Math.max(1, Math.min(100, parseInt(input.value, 10) || 1));
    this.selectedBarcodeCopies.set(val);
  }

  onRollSizeChange(event: Event): void {
    const select = event.target as HTMLSelectElement;
    this.selectedBarcodeRollSize.set(select.value);
  }

  async onRetryConnection(): Promise<void> {
    this.isRetrying.set(true);
    try {
      await this.qzTrayService.reconnect();
      await this.configService.initializeSetupWorkflow(true);
      this.initializeSelections();
    } catch (e: any) {
      this.toastService.showError('تعذر الاتصال بخدمة الطباعة: ' + (e?.message || 'تأكد من تشغيل QZ Tray'));
    } finally {
      this.isRetrying.set(false);
    }
  }

  async onRefreshPrinters(): Promise<void> {
    try {
      await this.discoveryService.refreshPrinters();
      await this.configService.initializeSetupWorkflow(true);
      this.initializeSelections();
      this.toastService.showSuccess('تم تحديث قائمة الطابعات بنجاح');
    } catch {
      this.toastService.showError('فشل تحديث قائمة الطابعات');
    }
  }

  onSave(): void {
    const receipt = this.selectedReceiptPrinter();
    const barcode = this.selectedBarcodePrinter();

    if (!receipt || !barcode) {
      this.toastService.showWarning('يرجى تحديد كل من طابعة الفواتير وطابعة الباركود قبل الحفظ.');
      return;
    }

    this.isSaving.set(true);
    const success = this.configService.saveConfirmedConfiguration({
      receiptPrinterName: receipt,
      barcodePrinterName: barcode,
      receiptPaperWidthMm: 80,
      receiptCopies: this.selectedReceiptCopies(),
      barcodeRollSize: this.selectedBarcodeRollSize(),
      barcodeCopies: this.selectedBarcodeCopies()
    });

    this.isSaving.set(false);

    if (success) {
      this.toastService.showSuccess('تم حفظ وتأكيد إعدادات الطابعات بنجاح على هذا الجهاز');
      this.confirmed.emit();
      this.closed.emit();
    } else {
      this.toastService.showError('حدث خطأ أثناء حفظ إعدادات الطابعات. تأكد من تحديد طابعات مثبتة في النظام.');
    }
  }

  onClose(): void {
    this.configService.closeSetupModal();
    this.closed.emit();
  }
}
