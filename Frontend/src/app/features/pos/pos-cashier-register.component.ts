import {
  Component,
  inject,
  OnInit,
  OnDestroy,
  signal,
  computed,
  HostListener,
  ElementRef,
  viewChild
} from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { PosService } from '../../core/services/pos.service';
import { ProductsService } from '../../core/services/products.service';
import { ToastService } from '../../core/services/toast.service';
import { SessionRestorationService } from '../../core/services/session-restoration.service';
import {
  CartLineItem,
  PaymentInput,
  SimpleSalesReceiptDto,
  CustomerLookupDto
} from '../../core/models/pos.models';
import { ProductDto } from '../../core/models/product.models';
import { ActiveDraftsDrawerComponent } from './active-drafts-drawer.component';
import { SimpleReceiptModalComponent } from './simple-receipt-modal.component';

/**
 * Cashier POS Register Screen Component
 * High-speed, single-screen sales register for Younes Perfumes & Cosmetics.
 * Implements instant Code 128 barcode scanning, line aggregation (DEC-05), zero sales tax (REQ-POS-04),
 * multi-tender split payments (Cash & Wallet), server draft persistence (DEC-04), and 9-field thermal receipt (DEC-07).
 * Reference: Implementation-Plans/Frontend/08-SALES/SCREENS/POS-CASHIER-REGISTER-SCREEN.md
 */
@Component({
  selector: 'app-pos-cashier-register',
  standalone: true,
  imports: [
    CommonModule,
    DecimalPipe,
    FormsModule,
    ActiveDraftsDrawerComponent,
    SimpleReceiptModalComponent
  ],
  template: `
    <div class="h-[calc(100vh-4.25rem)] flex flex-col gap-3 select-none overflow-hidden" dir="rtl">
      <!-- POS Top Status & Control Bar -->
      <div class="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-[#1C1426] border border-[#453157] shadow-md flex-shrink-0">
        <div class="flex items-center gap-3">
          <div class="flex items-center gap-2">
            <span class="text-xl">⚡</span>
            <span class="font-bold text-sm text-[#F4EFF8] tracking-wide">نقطة البيع السريعة</span>
          </div>

          <!-- Active Draft Indicator (DEC-04) -->
          @if (currentDraftId()) {
            <span class="px-2.5 py-1 rounded-md bg-[#78350F] text-[#FCD34D] text-xs font-mono font-bold border border-[#F59E0B]/50 animate-fade-in flex items-center gap-1.5">
              <span>💾</span>
              <span>مسودة رقم: {{ currentDraftInvoiceNumber() || currentDraftId() }}</span>
            </span>
          } @else if (cart().length > 0) {
            <span class="px-2.5 py-1 rounded-md bg-[#30213D] text-[#B9AFC2] text-xs font-mono">
              مسودة محلية غير محفوظة
            </span>
          }
        </div>

        <div class="flex items-center gap-2.5">
          <!-- Customer Selection Pill -->
          <div class="relative">
            @if (selectedCustomer()) {
              <div class="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#30213D] border border-[#F2BE45]/60 text-xs text-[#F4EFF8]">
                <span>👤</span>
                <span class="font-bold text-[#F2BE45]">{{ selectedCustomer()?.name }}</span>
                <span class="text-[10px] text-[#B9AFC2]">({{ selectedCustomer()?.phoneNumber }})</span>
                <button
                  type="button"
                  (click)="clearCustomer()"
                  class="text-[#EF4444] hover:text-white mr-1 text-xs font-bold"
                  title="إلغاء ربط العميل"
                >
                  ✕
                </button>
              </div>
            } @else {
              <div class="flex items-center gap-1.5">
                <input
                  type="text"
                  [ngModel]="customerSearchQuery()"
                  (ngModelChange)="onCustomerSearchChange($event)"
                  placeholder="ربط عميل بالهاتف أو الاسم..."
                  class="rounded-lg bg-[#30213D] border border-[#453157] text-[#F4EFF8] placeholder-[#8E829B] px-3 py-1.5 text-xs w-48 focus:outline-none focus:ring-1 focus:ring-[#F2BE45]"
                />
                @if (customerSearchResults().length > 0) {
                  <div class="absolute top-10 right-0 w-64 bg-[#1C1426] border border-[#453157] rounded-xl shadow-2xl p-1 z-50 space-y-1">
                    @for (c of customerSearchResults(); track c.id) {
                      <button
                        type="button"
                        (click)="selectCustomer(c)"
                        class="w-full text-right p-2 rounded-lg hover:bg-[#30213D] text-xs text-[#F4EFF8] flex items-center justify-between"
                      >
                        <div>
                          <p class="font-bold">{{ c.name }}</p>
                          <p class="text-[10px] text-[#B9AFC2]">{{ c.phoneNumber }}</p>
                        </div>
                        <span class="text-[10px] text-[#D99B32] font-mono">رصيد: {{ c.outstandingBalance | number:'1.2-2' }}</span>
                      </button>
                    }
                  </div>
                }
              </div>
            }
          </div>

          <!-- Active Drafts Drawer Button [F7] -->
          <button
            type="button"
            (click)="openDraftsDrawer()"
            class="px-3 py-1.5 rounded-lg bg-[#30213D] hover:bg-[#453157] text-[#F4EFF8] text-xs font-medium border border-[#453157] flex items-center gap-2 transition-colors cursor-pointer shadow-sm"
            title="فتح قائمة المسودات المفتوحة (F7)"
          >
            <span>📑 المسودات المعلقة</span>
            @if (activeDraftsCount() > 0) {
              <span class="px-1.5 py-0.2 rounded-full bg-[#F2BE45] text-[#1C1426] text-[10px] font-black">
                {{ activeDraftsCount() }}
              </span>
            }
            <span class="text-[10px] text-[#B9AFC2] font-mono">[F7]</span>
          </button>
        </div>
      </div>

      <!-- Main POS Workspace: Split 65% / 35% -->
      <div class="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-3 min-h-0 overflow-hidden">
        <!-- LEFT PANEL (Col 1-8): Barcode Input & Cart Line Items Table -->
        <div class="lg:col-span-8 flex flex-col gap-3 min-h-0">
          <!-- Rapid Barcode Scanner & Search Bar -->
          <div class="p-3 rounded-xl bg-[#1C1426] border border-[#453157] shadow-sm flex items-center gap-2 flex-shrink-0">
            <div class="relative flex-1">
              <span class="absolute inset-y-0 right-3.5 flex items-center text-[#F2BE45] pointer-events-none text-base">
                |||||
              </span>
              <input
                #barcodeInput
                type="text"
                [ngModel]="scannerQuery()"
                (ngModelChange)="onScannerQueryChange($event)"
                (keydown.enter)="handleScannerSubmit($event)"
                placeholder="امسح باركود العطر بالماسح الضوئي أو اكتب اسم المنتج... (F5)"
                class="w-full rounded-lg bg-[#30213D] border border-[#F2BE45]/60 text-[#F4EFF8] placeholder-[#8E829B] pr-12 pl-3 py-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#F2BE45] font-mono"
              />
            </div>

            <button
              type="button"
              (click)="handleScannerSubmit($event)"
              class="px-4 py-2.5 rounded-lg bg-[#F2BE45] hover:bg-[#D99B32] text-[#1C1426] text-xs font-bold transition-colors shadow-sm flex items-center gap-1.5 cursor-pointer flex-shrink-0"
            >
              <span>🔍 إضافة للصندوق</span>
            </button>
          </div>

          <!-- Autocomplete Results Dropdown if multiple products found -->
          @if (productSearchResults().length > 0) {
            <div class="p-2 rounded-xl bg-[#1C1426] border border-[#F2BE45]/50 shadow-2xl max-h-48 overflow-y-auto space-y-1 z-30">
              <p class="text-[11px] text-[#B9AFC2] px-2 py-1">اختر الصنف المطلوب إضافته لعربة الكاشير:</p>
              @for (p of productSearchResults(); track p.id) {
                <button
                  type="button"
                  (click)="addProductToCart(p)"
                  class="w-full text-right p-2 rounded-lg hover:bg-[#30213D] text-xs text-[#F4EFF8] flex items-center justify-between transition-colors cursor-pointer"
                >
                  <div class="flex items-center gap-2">
                    <span class="font-bold text-[#F4EFF8]">{{ p.name }}</span>
                    @if (p.barcodeNumber) {
                      <span class="text-[10px] text-[#F2BE45] font-mono">[{{ p.barcodeNumber }}]</span>
                    }
                  </div>
                  <span class="text-[#F2BE45] font-bold font-mono">{{ p.sellingPrice | number:'1.2-2' }} ج.م</span>
                </button>
              }
            </div>
          }

          <!-- Cart Line Items Table Card -->
          <div class="flex-1 rounded-xl bg-[#1C1426] border border-[#453157] shadow-md flex flex-col min-h-0 overflow-hidden">
            <div class="px-4 py-2.5 border-b border-[#453157] bg-[#30213D]/40 flex items-center justify-between flex-shrink-0">
              <span class="text-xs font-bold text-[#F4EFF8] flex items-center gap-1.5">
                <span>🛒</span>
                <span>أصناف سلة المبيعات (تجميع آلي للأصناف المكررة - DEC-05)</span>
              </span>
              <span class="text-xs text-[#B9AFC2]">
                البنود: <strong class="text-[#F2BE45] font-mono">{{ cart().length }}</strong> |
                العبوات: <strong class="text-[#F2BE45] font-mono">{{ totalUnitsCount() }}</strong>
              </span>
            </div>

            <!-- Table Body Viewport -->
            <div class="flex-1 overflow-y-auto p-2">
              @if (cart().length === 0) {
                <div class="h-full flex flex-col items-center justify-center text-center p-8 space-y-2 text-[#B9AFC2]">
                  <span class="text-4xl">🛍️</span>
                  <p class="text-sm font-bold text-[#F4EFF8]">سلة المبيعات فارغة حالياً</p>
                  <p class="text-xs max-w-sm">
                    استخدم الماسح الضوئي لمسح باركود العطر أو اكتب اسم الصنف في شريط البحث لبدء عملية البيع.
                  </p>
                </div>
              } @else {
                <table class="w-full text-right text-xs">
                  <thead class="bg-[#30213D] text-[#B9AFC2] font-semibold sticky top-0 z-10">
                    <tr>
                      <th class="px-3 py-2 w-10">#</th>
                      <th class="px-3 py-2">الصنف والباركود</th>
                      <th class="px-3 py-2 w-28 text-center">السعر</th>
                      <th class="px-3 py-2 w-36 text-center">الكمية</th>
                      <th class="px-3 py-2 w-28 text-center">الإجمالي</th>
                      <th class="px-3 py-2 w-12 text-center">حذف</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-[#453157]/40 bg-[#1C1426]">
                    @for (item of cart(); track item.productId; let idx = $index) {
                      <tr class="hover:bg-[#30213D]/30 transition-colors">
                        <td class="px-3 py-2.5 text-[#B9AFC2] font-mono">{{ idx + 1 }}</td>
                        <td class="px-3 py-2.5">
                          <p class="font-bold text-[#F4EFF8]">{{ item.productName }}</p>
                          @if (item.barcodeNumber) {
                            <p class="text-[10px] text-[#D99B32] font-mono">{{ item.barcodeNumber }}</p>
                          }
                        </td>
                        <td class="px-3 py-2.5 text-center font-mono font-bold text-[#F4EFF8]">
                          {{ item.sellingPrice | number:'1.2-2' }}
                        </td>
                        <!-- Quantity Increment / Decrement Controls -->
                        <td class="px-3 py-2.5 text-center">
                          <div class="inline-flex items-center gap-1 bg-[#30213D] border border-[#453157] rounded-lg p-0.5">
                            <button
                              type="button"
                              (click)="decrementItemQuantity(idx)"
                              class="w-6 h-6 rounded bg-[#1C1426] hover:bg-[#453157] text-[#F4EFF8] font-bold flex items-center justify-center cursor-pointer transition-colors"
                              title="تقليل الكمية"
                            >
                              -
                            </button>
                            <input
                              type="number"
                              min="1"
                              [value]="item.quantity"
                              (change)="onQuantityInputChange(idx, $event)"
                              class="w-12 text-center bg-transparent text-[#F2BE45] font-bold font-mono text-xs focus:outline-none"
                            />
                            <button
                              type="button"
                              (click)="incrementItemQuantity(idx)"
                              class="w-6 h-6 rounded bg-[#1C1426] hover:bg-[#453157] text-[#F4EFF8] font-bold flex items-center justify-center cursor-pointer transition-colors"
                              title="زيادة الكمية"
                            >
                              +
                            </button>
                          </div>
                        </td>
                        <td class="px-3 py-2.5 text-center font-mono font-bold text-[#F2BE45]">
                          {{ item.lineTotal | number:'1.2-2' }}
                        </td>
                        <td class="px-3 py-2.5 text-center">
                          <button
                            type="button"
                            (click)="removeCartItem(idx)"
                            class="p-1 rounded text-[#EF4444] hover:bg-[#7F1D1D]/40 transition-colors cursor-pointer"
                            title="حذف الصنف من السلة"
                          >
                            ✕
                          </button>
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              }
            </div>

            <!-- Bottom Cart Actions Bar -->
            <div class="p-2.5 border-t border-[#453157] bg-[#30213D]/40 flex items-center justify-between flex-shrink-0">
              <button
                type="button"
                (click)="clearCart()"
                [disabled]="cart().length === 0"
                class="px-3 py-1.5 rounded-lg bg-[#7F1D1D]/30 hover:bg-[#7F1D1D] text-[#EF4444] hover:text-white text-xs font-semibold transition-colors disabled:opacity-40 cursor-pointer"
              >
                إفراغ السلة
              </button>

              <div class="flex items-center gap-2">
                <button
                  type="button"
                  (click)="saveDraft()"
                  [disabled]="cart().length === 0 || isSavingDraft()"
                  class="px-4 py-1.5 rounded-lg bg-[#78350F] hover:bg-[#92400E] text-[#FCD34D] text-xs font-bold transition-colors shadow-sm disabled:opacity-40 cursor-pointer flex items-center gap-1.5"
                  title="حفظ المسودة في السيرفر دون خصم المخزون (F6)"
                >
                  @if (isSavingDraft()) {
                    <span class="inline-block w-3 h-3 border-2 border-[#FCD34D] border-t-transparent rounded-full animate-spin"></span>
                  } @else {
                    <span>💾</span>
                  }
                  <span>حفظ كمسودة [F6]</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- RIGHT PANEL (Col 9-12): Totals, Payment Tender Splitting & Complete Sale -->
        <div class="lg:col-span-4 flex flex-col gap-3 min-h-0">
          <div class="flex-1 rounded-xl bg-[#1C1426] border border-[#453157] shadow-xl p-5 flex flex-col justify-between overflow-y-auto">
            <!-- Financial Summary Header -->
            <div class="space-y-4">
              <div class="border-b border-[#453157] pb-3">
                <p class="text-xs text-[#B9AFC2] font-medium">المبلغ الإجمالي النهائي (Zero Tax - REQ-POS-04)</p>
                <div class="flex items-baseline justify-between mt-1">
                  <span class="text-3xl font-black text-[#F2BE45] font-mono tracking-tight">
                    {{ grandTotal() | number:'1.2-2' }}
                  </span>
                  <span class="text-sm font-bold text-[#D99B32]">ج.م</span>
                </div>
                <p class="text-[10px] text-[#4ADE80] mt-0.5">ضريبة المبيعات: 0.00 ج.م (0% معتمد)</p>
              </div>

              <!-- Multi-Tender Payment Inputs Form -->
              <div class="space-y-3">
                <h3 class="text-xs font-bold text-[#F4EFF8] flex items-center gap-1.5">
                  <span>💳</span>
                  <span>توزيع وسيلة الدفع (Multi-Tender)</span>
                </h3>

                <!-- Cash Tender Input -->
                <div>
                  <div class="flex items-center justify-between text-xs text-[#B9AFC2] mb-1">
                    <label for="cashAmount">الدفع نقداً (Cash):</label>
                    <button
                      type="button"
                      (click)="setFullCash()"
                      class="text-[10px] text-[#F2BE45] hover:underline"
                    >
                      كامل المبلغ نقداً
                    </button>
                  </div>
                  <div class="relative flex items-center">
                    <input
                      id="cashAmount"
                      type="number"
                      min="0"
                      step="0.01"
                      [ngModel]="cashAmount()"
                      (ngModelChange)="onCashAmountChange($event)"
                      class="w-full rounded-lg bg-[#30213D] border border-[#453157] text-[#F4EFF8] pl-3 pr-8 py-2 text-sm font-bold font-mono focus:outline-none focus:ring-2 focus:ring-[#F2BE45]"
                    />
                    <span class="absolute right-2.5 text-xs text-[#D99B32] font-semibold pointer-events-none">
                      ج.م
                    </span>
                  </div>
                </div>

                <!-- Electronic Wallet Tender Input -->
                <div>
                  <div class="flex items-center justify-between text-xs text-[#B9AFC2] mb-1">
                    <label for="walletAmount">محفظة إلكترونية (Wallet / InstaPay):</label>
                    <button
                      type="button"
                      (click)="setFullWallet()"
                      class="text-[10px] text-[#60A5FA] hover:underline"
                    >
                      كامل المبلغ محفظة
                    </button>
                  </div>
                  <div class="relative flex items-center">
                    <input
                      id="walletAmount"
                      type="number"
                      min="0"
                      step="0.01"
                      [ngModel]="walletAmount()"
                      (ngModelChange)="onWalletAmountChange($event)"
                      class="w-full rounded-lg bg-[#30213D] border border-[#453157] text-[#F4EFF8] pl-3 pr-8 py-2 text-sm font-bold font-mono focus:outline-none focus:ring-2 focus:ring-[#60A5FA]"
                    />
                    <span class="absolute right-2.5 text-xs text-[#60A5FA] font-semibold pointer-events-none">
                      ج.م
                    </span>
                  </div>
                </div>

                <!-- Real-time Paid vs Remaining Calculation -->
                <div class="p-3 rounded-xl bg-[#30213D]/60 border border-[#453157] space-y-1.5 text-xs">
                  <div class="flex items-center justify-between">
                    <span class="text-[#B9AFC2]">إجمالي المدفوع:</span>
                    <span class="font-bold font-mono text-[#F4EFF8]">{{ paidAmount() | number:'1.2-2' }} ج.م</span>
                  </div>
                  <div class="flex items-center justify-between">
                    <span class="text-[#B9AFC2]">المتبقي (آجل):</span>
                    <span
                      [ngClass]="remainingAmount() > 0 ? 'text-[#F59E0B] font-bold' : 'text-[#4ADE80] font-bold'"
                      class="font-mono text-sm"
                    >
                      {{ remainingAmount() | number:'1.2-2' }} ج.م
                    </span>
                  </div>
                </div>

                <!-- Overpayment Error Alert -->
                @if (isOverpaid()) {
                  <div class="p-2.5 rounded-lg bg-[#7F1D1D]/50 border border-[#EF4444] text-xs text-[#FCA5A5] flex items-center gap-2">
                    <span>⚠️</span>
                    <span>المبلغ المدفوع يتجاوز إجمالي الفاتورة!</span>
                  </div>
                }
              </div>
            </div>

            <!-- Complete Sale Checkout Button [F10] -->
            <div class="pt-4 border-t border-[#453157] space-y-2">
              <button
                type="button"
                (click)="completeCheckout()"
                [disabled]="isCheckoutDisabled()"
                class="w-full py-4 rounded-xl text-sm font-black text-[#1C1426] bg-[#F2BE45] hover:bg-[#D99B32] disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-xl flex items-center justify-center gap-2 cursor-pointer"
              >
                @if (isCompletingSale()) {
                  <span class="inline-block w-4 h-4 border-2 border-[#1C1426] border-t-transparent rounded-full animate-spin"></span>
                  <span>جاري إتمام البيع وخصم المخزون...</span>
                } @else {
                  <span>✅ إتمام البيع وطباعة الإيصال [F10]</span>
                }
              </button>

              <div class="flex items-center justify-between text-[11px] text-[#B9AFC2] px-1">
                <span>يخصم المخزون ذرياً</span>
                <span class="text-[#4ADE80]">إيصال حراري 80مم معتمد</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Active Drafts Drawer Component -->
      <app-active-drafts-drawer
        [isOpen]="draftsDrawerOpen()"
        (closed)="closeDraftsDrawer()"
        (selectDraft)="resumeDraft($event)"
      />

      <!-- Simple Receipt Modal Component (DEC-07) -->
      <app-simple-receipt-modal
        [isOpen]="receiptModalOpen()"
        [receipt]="completedReceipt()"
        (closed)="closeReceiptModal()"
      />
    </div>
  `
})
export class PosCashierRegisterComponent implements OnInit, OnDestroy {
  private readonly posService = inject(PosService);
  private readonly productsService = inject(ProductsService);
  private readonly toastService = inject(ToastService);
  private readonly sessionRestoration = inject(SessionRestorationService);

  readonly barcodeInputRef = viewChild<ElementRef<HTMLInputElement>>('barcodeInput');

  // Terminal State Signals
  readonly cart = signal<CartLineItem[]>([]);
  readonly currentDraftId = signal<number | null>(null);
  readonly currentDraftInvoiceNumber = signal<string | null>(null);
  readonly selectedCustomer = signal<CustomerLookupDto | null>(null);

  // Search & Scanner Signals
  readonly scannerQuery = signal<string>('');
  readonly productSearchResults = signal<ProductDto[]>([]);
  readonly customerSearchQuery = signal<string>('');
  readonly customerSearchResults = signal<CustomerLookupDto[]>([]);

  // Multi-Tender Payment Signals
  readonly cashAmount = signal<number>(0);
  readonly walletAmount = signal<number>(0);

  // Processing & Modal Signals
  readonly isSavingDraft = signal<boolean>(false);
  readonly isCompletingSale = this.posService.isCompletingSale;
  readonly activeDraftsCount = this.posService.activeDraftsCount;
  readonly draftsDrawerOpen = signal<boolean>(false);
  readonly receiptModalOpen = signal<boolean>(false);
  readonly completedReceipt = signal<SimpleSalesReceiptDto | null>(null);

  // Computed Financial Metrics
  readonly grandTotal = computed(() => {
    return this.cart().reduce((acc, curr) => acc + curr.lineTotal, 0);
  });

  readonly totalUnitsCount = computed(() => {
    return this.cart().reduce((acc, curr) => acc + curr.quantity, 0);
  });

  readonly paidAmount = computed(() => {
    return (this.cashAmount() || 0) + (this.walletAmount() || 0);
  });

  readonly remainingAmount = computed(() => {
    const rem = this.grandTotal() - this.paidAmount();
    return rem > 0 ? rem : 0;
  });

  readonly isOverpaid = computed(() => {
    return this.paidAmount() > this.grandTotal();
  });

  ngOnInit(): void {
    this.posService.getActiveDrafts().subscribe();
    this.restoreSessionDraftIfAny();
  }

  ngOnDestroy(): void {
    // Save temporary recovery cart if non-empty and unsaved
    if (this.cart().length > 0) {
      this.sessionRestoration.saveTemporaryCart({
        draftId: this.currentDraftId(),
        cart: this.cart(),
        customer: this.selectedCustomer()
      });
    }
  }

  // Global Keyboard Shortcuts (F5: Focus Scanner, F6: Save Draft, F7: Toggle Drafts, F10: Checkout)
  @HostListener('window:keydown', ['$event'])
  handleGlobalShortcuts(event: KeyboardEvent): void {
    if (event.key === 'F5') {
      event.preventDefault();
      this.focusScannerInput();
    } else if (event.key === 'F6') {
      event.preventDefault();
      this.saveDraft();
    } else if (event.key === 'F7') {
      event.preventDefault();
      this.openDraftsDrawer();
    } else if (event.key === 'F10') {
      event.preventDefault();
      this.completeCheckout();
    }
  }

  focusScannerInput(): void {
    const el = this.barcodeInputRef()?.nativeElement;
    if (el) el.focus();
  }

  onScannerQueryChange(value: string): void {
    this.scannerQuery.set(value);
  }

  handleScannerSubmit(event?: Event): void {
    if (event) event.preventDefault();
    const query = this.scannerQuery().trim();
    if (!query) return;

    // Fast check if exact numeric barcode
    this.posService.lookupBarcode(query).subscribe({
      next: (barcodeMatch) => {
        this.addProductByBarcode(barcodeMatch);
        this.scannerQuery.set('');
        this.productSearchResults.set([]);
      },
      error: () => {
        // Fallback to product name search in catalog
        this.productsService.getProducts(query).subscribe({
          next: (products) => {
            if (products.length === 0) {
              this.toastService.showError(`لم يتم العثور على أي عطر يطابق "${query}"`);
              this.productSearchResults.set([]);
            } else if (products.length === 1) {
              this.addProductToCart(products[0]);
              this.scannerQuery.set('');
              this.productSearchResults.set([]);
            } else {
              this.productSearchResults.set(products);
            }
          },
          error: () => this.toastService.showError('فشل في استعلام المنتج')
        });
      }
    });
  }

  addProductByBarcode(b: { productId: number; productName: string; barcodeNumber: string; sellingPrice: number }): void {
    this.addProductDetails(b.productId, b.productName, b.barcodeNumber, b.sellingPrice);
  }

  addProductToCart(product: ProductDto): void {
    this.addProductDetails(product.id, product.name, product.barcodeNumber, product.sellingPrice);
    this.scannerQuery.set('');
    this.productSearchResults.set([]);
  }

  private addProductDetails(id: number, name: string, barcode: string | null, price: number): void {
    const existingIndex = this.cart().findIndex((i) => i.productId === id);

    if (existingIndex >= 0) {
      // Duplicate Line Item Aggregation (DEC-05 / REQ-POS-03)
      this.cart.update((items) => {
        const copy = [...items];
        const existing = copy[existingIndex];
        const updatedQty = existing.quantity + 1;
        copy[existingIndex] = {
          ...existing,
          quantity: updatedQty,
          lineTotal: updatedQty * existing.sellingPrice
        };
        return copy;
      });
      this.toastService.showInfo(`تمت زيادة كمية "${name}" في السلة (${this.cart()[existingIndex].quantity})`);
    } else {
      // Append new line with unit selling price
      const newLine: CartLineItem = {
        productId: id,
        productName: name,
        barcodeNumber: barcode,
        sellingPrice: price,
        quantity: 1,
        lineTotal: price
      };
      this.cart.update((items) => [newLine, ...items]);
      this.toastService.showSuccess(`تمت إضافة "${name}" إلى السلة`);
    }

    this.playChirpSound();
    this.focusScannerInput();
  }

  incrementItemQuantity(index: number): void {
    this.cart.update((items) => {
      const copy = [...items];
      const item = copy[index];
      const newQty = item.quantity + 1;
      copy[index] = { ...item, quantity: newQty, lineTotal: newQty * item.sellingPrice };
      return copy;
    });
  }

  decrementItemQuantity(index: number): void {
    const item = this.cart()[index];
    if (item.quantity <= 1) {
      this.removeCartItem(index);
    } else {
      this.cart.update((items) => {
        const copy = [...items];
        const newQty = item.quantity - 1;
        copy[index] = { ...item, quantity: newQty, lineTotal: newQty * item.sellingPrice };
        return copy;
      });
    }
  }

  onQuantityInputChange(index: number, event: Event): void {
    const input = event.target as HTMLInputElement;
    const qty = parseInt(input.value, 10);
    if (isNaN(qty) || qty <= 0) {
      this.removeCartItem(index);
    } else {
      this.cart.update((items) => {
        const copy = [...items];
        const item = copy[index];
        copy[index] = { ...item, quantity: qty, lineTotal: qty * item.sellingPrice };
        return copy;
      });
    }
  }

  removeCartItem(index: number): void {
    this.cart.update((items) => items.filter((_, i) => i !== index));
  }

  clearCart(): void {
    this.cart.set([]);
    this.currentDraftId.set(null);
    this.currentDraftInvoiceNumber.set(null);
    this.cashAmount.set(0);
    this.walletAmount.set(0);
    this.sessionRestoration.clearTemporaryCart();
    this.toastService.showInfo('تم تفريغ سلة المبيعات');
  }

  // Multi-Tender Controls
  setFullCash(): void {
    this.cashAmount.set(this.grandTotal());
    this.walletAmount.set(0);
  }

  setFullWallet(): void {
    this.walletAmount.set(this.grandTotal());
    this.cashAmount.set(0);
  }

  onCashAmountChange(val: number): void {
    this.cashAmount.set(isNaN(val) || val < 0 ? 0 : val);
  }

  onWalletAmountChange(val: number): void {
    this.walletAmount.set(isNaN(val) || val < 0 ? 0 : val);
  }

  // Customer Association (DEC-08)
  onCustomerSearchChange(query: string): void {
    this.customerSearchQuery.set(query);
    if (!query || query.trim().length < 2) {
      this.customerSearchResults.set([]);
      return;
    }

    this.posService.lookupCustomers(query).subscribe({
      next: (results) => this.customerSearchResults.set(results),
      error: () => this.customerSearchResults.set([])
    });
  }

  selectCustomer(customer: CustomerLookupDto): void {
    this.selectedCustomer.set(customer);
    this.customerSearchQuery.set('');
    this.customerSearchResults.set([]);
    this.toastService.showSuccess(`تم ربط العميل "${customer.name}" بالفاتورة`);
  }

  clearCustomer(): void {
    this.selectedCustomer.set(null);
  }

  // Draft Operations (DEC-04)
  saveDraft(): void {
    if (this.cart().length === 0 || this.isSavingDraft()) return;

    this.isSavingDraft.set(true);
    const draftItems = this.cart().map((i) => ({ productId: i.productId, quantitySold: i.quantity }));
    const draftId = this.currentDraftId();

    if (draftId) {
      this.posService.updateDraft(draftId, { customerId: this.selectedCustomer()?.id, items: draftItems }).subscribe({
        next: (updated) => {
          this.isSavingDraft.set(false);
          this.currentDraftInvoiceNumber.set(updated.invoiceNumber);
          this.toastService.showSuccess(`تم تحديث المسودة (${updated.invoiceNumber}) في السيرفر`);
        },
        error: (err) => {
          this.isSavingDraft.set(false);
          this.toastService.showError(err.parsedError?.detail || 'فشل في تحديث المسودة');
        }
      });
    } else {
      this.posService.createDraft({ customerId: this.selectedCustomer()?.id, items: draftItems }).subscribe({
        next: (created) => {
          this.isSavingDraft.set(false);
          this.currentDraftId.set(created.id);
          this.currentDraftInvoiceNumber.set(created.invoiceNumber);
          this.sessionRestoration.saveSnapshot('/pos', undefined, created.id);
          this.toastService.showSuccess(`تم حفظ المسودة (${created.invoiceNumber}) في السيرفر`);
        },
        error: (err) => {
          this.isSavingDraft.set(false);
          this.toastService.showError(err.parsedError?.detail || 'فشل في حفظ المسودة');
        }
      });
    }
  }

  openDraftsDrawer(): void {
    this.draftsDrawerOpen.set(true);
  }

  closeDraftsDrawer(): void {
    this.draftsDrawerOpen.set(false);
  }

  resumeDraft(draftId: number): void {
    this.posService.getDraftById(draftId).subscribe({
      next: (draft) => {
        this.currentDraftId.set(draft.id);
        this.currentDraftInvoiceNumber.set(draft.invoiceNumber);

        if (draft.customerId && draft.customerName) {
          this.selectedCustomer.set({
            id: draft.customerId,
            name: draft.customerName,
            phoneNumber: '',
            outstandingBalance: 0
          });
        } else {
          this.selectedCustomer.set(null);
        }

        const lines: CartLineItem[] = draft.items.map((i) => ({
          productId: i.productId,
          productName: i.productName,
          sellingPrice: i.sellingPricePerUnit,
          quantity: i.quantitySold,
          lineTotal: i.lineTotal
        }));

        this.cart.set(lines);
        this.setFullCash();
        this.toastService.showSuccess(`تم استئناف المسودة ${draft.invoiceNumber}`);
      },
      error: () => this.toastService.showError('فشل في تحميل المسودة المحددة')
    });
  }

  // Complete Sale Checkout
  isCheckoutDisabled(): boolean {
    return this.cart().length === 0 || this.isOverpaid() || this.isCompletingSale();
  }

  completeCheckout(): void {
    if (this.isCheckoutDisabled()) return;

    // Build multi-tender payments list
    const payments: PaymentInput[] = [];
    if (this.cashAmount() > 0) {
      payments.push({ amount: this.cashAmount(), paymentMethod: 'Cash' });
    }
    if (this.walletAmount() > 0) {
      payments.push({ amount: this.walletAmount(), paymentMethod: 'ElectronicWallet' });
    }

    const draftItems = this.cart().map((i) => ({ productId: i.productId, quantitySold: i.quantity }));
    const draftId = this.currentDraftId();

    if (draftId) {
      // Update draft items first then complete
      this.posService.updateDraft(draftId, { customerId: this.selectedCustomer()?.id, items: draftItems }).subscribe({
        next: () => this.executeSaleCompletion(draftId, payments),
        error: (err) => this.toastService.showError(err.parsedError?.detail || 'فشل في تحديث بيانات البيع')
      });
    } else {
      // Create draft first then complete
      this.posService.createDraft({ customerId: this.selectedCustomer()?.id, items: draftItems }).subscribe({
        next: (created) => this.executeSaleCompletion(created.id, payments),
        error: (err) => this.toastService.showError(err.parsedError?.detail || 'فشل في تسجيل عملية البيع')
      });
    }
  }

  private executeSaleCompletion(draftId: number, payments: PaymentInput[]): void {
    this.posService.completeSale(draftId, { payments }).subscribe({
      next: (completed) => {
        // Fetch 9-field simple receipt (DEC-07)
        this.posService.getSimpleReceipt(completed.id).subscribe({
          next: (receipt) => {
            this.completedReceipt.set(receipt);
            this.receiptModalOpen.set(true);
            this.resetPosAfterSale();
          },
          error: () => {
            this.toastService.showSuccess(`تمت عملية البيع بنجاح (رقم الفاتورة: ${completed.invoiceNumber})`);
            this.resetPosAfterSale();
          }
        });
      },
      error: (err) => {
        const detail = err.parsedError?.detail || 'فشل في إتمام عملية البيع وخصم المخزون';
        this.toastService.showError(detail);
      }
    });
  }

  private resetPosAfterSale(): void {
    this.cart.set([]);
    this.currentDraftId.set(null);
    this.currentDraftInvoiceNumber.set(null);
    this.cashAmount.set(0);
    this.walletAmount.set(0);
    this.selectedCustomer.set(null);
    this.sessionRestoration.clearTemporaryCart();
  }

  closeReceiptModal(): void {
    this.receiptModalOpen.set(false);
    this.completedReceipt.set(null);
    this.focusScannerInput();
  }

  private restoreSessionDraftIfAny(): void {
    const activeDraftId = this.sessionRestoration.activeDraftId();
    if (activeDraftId) {
      this.resumeDraft(activeDraftId);
    }
  }

  private playChirpSound(): void {
    try {
      const audioCtx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, audioCtx.currentTime); // A5 note
      gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.1);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.1);
    } catch {
      // Audio not supported or allowed without interaction
    }
  }
}
