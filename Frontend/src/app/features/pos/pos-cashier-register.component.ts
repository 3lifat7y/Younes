import {
  Component,
  inject,
  OnInit,
  OnDestroy,
  signal,
  computed,
  effect,
  HostListener,
  ElementRef,
  viewChild,
  ChangeDetectionStrategy,
  ChangeDetectorRef
} from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription, combineLatest } from 'rxjs';
import { PosService } from '../../core/services/pos.service';
import { ProductsService } from '../../core/services/products.service';
import { InventoryService } from '../../core/services/inventory.service';
import { ToastService } from '../../core/services/toast.service';
import { ConfirmationService } from '../../core/services/confirmation.service';
import { SessionRestorationService } from '../../core/services/session-restoration.service';
import { PwaService } from '../../core/services/pwa.service';
import { PrintManagerService } from '../../core/services/print-manager.service';
import { PrintingConfigurationService } from '../../core/services/printing-configuration.service';
import { PrintAgentService } from '../../core/services/print-agent.service';
import {
  CartLineItem,
  PaymentInput,
  SimpleSalesReceiptDto,
  CustomerLookupDto
} from '../../core/models/pos.models';
import { CustomerDto } from '../../core/models/customer.models';
import { ProductDto } from '../../core/models/product.models';
import { ActiveDraftsDrawerComponent } from './active-drafts-drawer.component';
import { SimpleReceiptModalComponent } from './simple-receipt-modal.component';
import { CustomerCreateEditModalComponent } from '../customers/customer-create-edit-modal.component';
import { ProductSearchComponent } from '../../shared/components/product-search/product-search.component';
import { CopyInvoiceButtonComponent } from '../../shared/components/copy-invoice-button/copy-invoice-button.component';

/**
 * Cashier POS Register Screen Component
 * High-speed, single-screen sales register for Younes Perfumes & Cosmetics.
 * Implements instant Code 128 barcode scanning, line aggregation (DEC-05), zero sales tax (REQ-POS-04),
 * multi-tender split payments (Cash & Wallet), credit checkout for customers, server draft persistence (DEC-04), and 80mm thermal receipt (DEC-07).
 * Reference: Implementation-Plans/Frontend/08-SALES/SCREENS/POS-CASHIER-REGISTER-SCREEN.md
 */
export type PaymentMode = 'Cash' | 'ElectronicWallet' | 'Split' | 'Credit';
export type PosMode = 'PriceLookup' | 'Invoice';

export interface LookupProductDisplay {
  productId: number;
  productName: string;
  barcodeNumber?: string | null;
  sellingPrice: number;
  categoryName?: string | null;
  supplierName?: string | null;
}

@Component({
  selector: 'app-pos-cashier-register',
  standalone: true,
  imports: [
    CommonModule,
    DecimalPipe,
    FormsModule,
    ActiveDraftsDrawerComponent,
    SimpleReceiptModalComponent,
    CustomerCreateEditModalComponent,
    ProductSearchComponent,
    CopyInvoiceButtonComponent
  ],
  host: {
    class: 'block lg:h-full'
  },
  template: `
    <div class="lg:h-full min-h-full flex flex-col gap-3 select-none max-w-full overflow-x-hidden" dir="rtl">
      <!-- POS Top Status & Control Bar -->
      <div class="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3 p-2.5 sm:p-3.5 rounded-xl bg-[#1C1426] border border-[#453157] shadow-md flex-shrink-0">
        <div class="flex flex-wrap items-center gap-2 sm:gap-3">
          <div class="flex items-center gap-2">
            
            <span class="font-bold text-sm text-[#F4EFF8] tracking-wide">نقطة البيع</span>
          </div>

          <!-- Mode Status Badge & Start New Invoice Button -->
          @if (posMode() === 'PriceLookup') {
            <span class="min-h-[38px] px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-lg bg-[#30213D] border border-[#F2BE45]/60 text-xs font-bold text-[#F2BE45] flex items-center gap-1.5 shadow-sm">
              
              <span class="hidden sm:inline">وضع فحص الأسعار (الافتراضي)</span>
              <span class="sm:hidden">فحص الأسعار</span>
            </span>

            <button
              type="button"
              (click)="startNewInvoice()"
              class="min-h-[40px] px-4 py-2 rounded-xl bg-[#F2BE45] hover:bg-[#D99B32] active:bg-[#C68923] text-[#1C1426] text-xs sm:text-sm font-bold shadow-sm transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              title="بدء فاتورة بيع جديدة (F2)"
            >
              <span>بدء فاتورة جديدة</span>
            </button>

            @if (cart().length > 0) {
              <button
                type="button"
                (click)="posMode.set('Invoice')"
                class="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#30213D] border border-[#453157] text-xs sm:text-sm font-semibold text-[#FCD34D] hover:bg-[#453157] flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                title="متابعة الفاتورة الحالية"
              >
                <span>متابعة الفاتورة ({{ cart().length }})</span>
              </button>
            }
          } @else {
            <span class="min-h-[40px] px-3 py-2 rounded-xl bg-[#22C55E]/15 border border-[#22C55E]/50 text-xs font-bold text-[#4ADE80] flex items-center gap-1.5 shadow-sm whitespace-nowrap">
              
              <span class="hidden sm:inline">وضع الفاتورة النشطة</span>
              <span class="sm:hidden">فاتورة نشطة</span>
            </span>

            <!-- Active Draft Indicator (DEC-04) -->
            @if (currentDraftId()) {
              <span class="min-h-[40px] px-2.5 py-1.5 rounded-lg bg-[#78350F] text-[#FCD34D] text-xs font-mono font-bold border border-[#F59E0B]/50 animate-fade-in flex items-center gap-1">
                <span class="truncate max-w-[120px] sm:max-w-none">مسودة: {{ currentDraftInvoiceNumber() || currentDraftId() }}</span>
                @if (currentDraftInvoiceNumber()) {
                  <app-copy-invoice-button [invoiceNumber]="currentDraftInvoiceNumber()!" />
                }
              </span>
            }

            <button
              type="button"
              (click)="switchToPriceLookup()"
              class="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#30213D] hover:bg-[#453157] text-[#B9AFC2] hover:text-[#F4EFF8] text-xs sm:text-sm font-semibold border border-[#453157] flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              title="التبديل إلى فحص الأسعار (F2)"
            >
              <span class="hidden sm:inline">وضع فحص الأسعار</span>
              <span class="sm:hidden">فحص الأسعار</span>
            </button>
          }
        </div>

        <div class="flex flex-wrap items-center gap-2 sm:gap-2.5 w-full sm:w-auto justify-between sm:justify-end">
          <!-- Customer Selection Pill & Quick Add Customer Button -->
          <div class="flex items-center gap-1.5 flex-1 sm:flex-none max-w-full">
            <div class="relative flex-1 sm:flex-none min-w-[140px] max-w-full">
              @if (selectedCustomer()) {
                <div class="min-h-[40px] flex items-center justify-between gap-1.5 px-3 py-1.5 rounded-xl bg-[#30213D] border border-[#F2BE45]/60 text-xs text-[#F4EFF8]">
                  <div class="flex items-center gap-1.5 min-w-0">
                    <span class="font-bold text-[#F2BE45] truncate max-w-[100px] sm:max-w-[120px]">{{ selectedCustomer()?.name }}</span>
                    <span class="text-[10px] text-[#B9AFC2] truncate">({{ selectedCustomer()?.phoneNumber }})</span>
                  </div>
                  <button
                    type="button"
                    (click)="clearCustomer()"
                    class="min-w-[28px] min-h-[28px] flex items-center justify-center text-[#EF4444] hover:text-white mr-1 text-xs font-bold cursor-pointer rounded-lg hover:bg-[#7F1D1D]/30"
                    title="إلغاء ربط العميل"
                    aria-label="إلغاء ربط العميل"
                  >
                    <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              } @else {
                <div class="flex items-center gap-1.5 w-full">
                  <input
                    type="text"
                    [ngModel]="customerSearchQuery()"
                    (ngModelChange)="onCustomerSearchChange($event)"
                    placeholder="ربط عميل..."
                    class="min-h-[40px] rounded-xl bg-[#30213D] border border-[#453157] text-[#F4EFF8] placeholder-[#8E829B] px-3.5 py-2 text-xs sm:text-sm w-full sm:w-48 focus:outline-none focus:ring-1 focus:ring-[#F2BE45]"
                  />
                  @if (customerSearchResults().length > 0) {
                    <div class="absolute top-11 right-0 w-64 max-w-[calc(100vw-2rem)] bg-[#1C1426] border border-[#453157] rounded-xl shadow-2xl p-1 z-50 space-y-1">
                      @for (c of customerSearchResults(); track c.id) {
                        <button
                          type="button"
                          (click)="selectCustomer(c)"
                          class="w-full text-right p-2 rounded-lg hover:bg-[#30213D] text-xs text-[#F4EFF8] flex items-center justify-between"
                        >
                          <div class="min-w-0">
                            <p class="font-bold truncate">{{ c.name }}</p>
                            <p class="text-[10px] text-[#B9AFC2] truncate">{{ c.phoneNumber }}</p>
                          </div>
                          <span class="text-[10px] text-[#D99B32] font-mono flex-shrink-0 mr-2">رصيد: {{ c.outstandingBalance | number:'1.2-2' }}</span>
                        </button>
                      }
                    </div>
                  }
                </div>
              }
            </div>

            <button
              type="button"
              id="add-pos-customer-btn"
              (click)="openAddCustomerModal()"
              class="min-h-[40px] px-3 py-2 rounded-xl bg-[#30213D] hover:bg-[#453157] text-[#F2BE45] text-xs font-bold border border-[#F2BE45]/40 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap flex-shrink-0"
              title="إضافة عميل جديد"
            >
              <svg class="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
              </svg>
              <span>إضافة عميل</span>
            </button>
          </div>

          <!-- Active Drafts Drawer Button -->
          <button
            type="button"
            (click)="openDraftsDrawer()"
            class="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#30213D] hover:bg-[#453157] text-[#F4EFF8] text-xs sm:text-sm font-semibold border border-[#453157] flex items-center gap-2 transition-colors cursor-pointer shadow-sm flex-shrink-0 whitespace-nowrap"
            title="فتح قائمة المسودات المفتوحة (F7)"
          >
            <span>المسودات المعلقة</span>
            @if (activeDraftsCount() > 0) {
              <span class="px-1.5 py-0.5 rounded-full bg-[#F2BE45] text-[#1C1426] text-[10px] font-black">
                {{ activeDraftsCount() }}
              </span>
            }
          </button>
        </div>
      </div>

      <!-- Main POS Workspace: Conditional on posMode() -->
      @if (posMode() === 'PriceLookup') {
        <!-- ============================================== -->
        <!-- 1. PRICE LOOKUP MODE VIEW (Default Mode)       -->
        <!-- ============================================== -->
        <div class="flex-1 flex flex-col gap-3 min-h-0 overflow-y-auto">
          <!-- Unified Barcode Scanner & Product Search (Price Lookup Mode) -->
          <div class="p-3.5 rounded-xl bg-[#1C1426] border border-[#453157] shadow-sm flex items-center gap-3 flex-shrink-0">
            <app-product-search
              #lookupSearch
              placeholder="امسح باركود العطر بالماسح الضوئي أو اكتب اسمه لمعاينة السعر والمواصفات..."
              [autoClearOnSelect]="true"
              [priceType]="'selling'"
              [enableGlobalScanner]="posMode() === 'PriceLookup'"
              (productSelect)="selectLookupProduct($event)"
              (unknownBarcode)="onUnknownBarcode($event)"
            />
          </div>

          <!-- Center Stage Display -->
          <div class="flex-1 flex flex-col items-center justify-center p-4">
            @if (!scannedLookupItem()) {
              <!-- Idle State: Waiting for Scan -->
              <div class="w-full max-w-xl p-8 rounded-2xl bg-[#1C1426] border border-[#453157] text-center space-y-5 shadow-sm animate-fade-in">
                <div class="w-16 h-16 sm:w-20 sm:h-20 mx-auto rounded-2xl bg-[#30213D] border border-[#F2BE45]/40 flex items-center justify-center text-[#F2BE45] shadow-sm">
                  <svg class="w-8 h-8 sm:w-10 sm:h-10 text-[#F2BE45]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                  </svg>
                </div>
                <div class="space-y-2">
                  <h2 class="text-xl font-black text-[#F4EFF8]">ماسح الأسعار جاهز للاستعلام</h2>
                  <p class="text-xs text-[#B9AFC2] max-w-md mx-auto leading-relaxed">
                    وجه قارئ الباركود نحو أي عبوة عطر أو مستحضر تجميل لمعاينة سعر البيع الرسمي واسم الصنف فوراً دون تسجيل فاتورة أو تغيير المخزون.
                  </p>
                </div>
                <div class="pt-3 border-t border-[#453157]/50 flex flex-col sm:flex-row items-center justify-center gap-3">
                  <button
                    type="button"
                    (click)="startNewInvoice()"
                    class="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-[#F2BE45] hover:bg-[#D99B32] active:bg-[#C68923] text-[#1C1426] text-xs font-black shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>بدء فاتورة جديدة</span>
                  </button>
                </div>
              </div>
            } @else {
              <!-- Scanned Product Luxury Price Card -->
              <div class="w-full max-w-xl p-6 sm:p-8 rounded-2xl bg-[#1C1426] border-2 border-[#F2BE45]/60 shadow-[0_0_30px_rgba(242,190,69,0.2)] space-y-5 animate-fade-in">
                <div class="flex items-center justify-between pb-3 border-b border-[#453157]">
                  <span class="px-2.5 py-1 rounded-md bg-[#22C55E]/15 border border-[#22C55E]/40 text-[#4ADE80] text-xs font-bold flex items-center gap-1.5">
                    <svg class="w-3.5 h-3.5 text-[#4ADE80]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
                    </svg>
                    <span>تم استعلام السعر بنجاح</span>
                  </span>
                  <span class="text-xs text-[#B9AFC2] font-mono">وضع الاستعلام (لا يُخصم المخزون)</span>
                </div>

                <!-- Product Name -->
                <div class="space-y-1">
                  <p class="text-xs text-[#D99B32] font-bold">اسم الصنف:</p>
                  <h3 class="text-2xl font-black text-[#F4EFF8] leading-tight">
                    {{ scannedLookupItem()?.productName }}
                  </h3>
                </div>

                <!-- Price Showcase Box -->
                <div class="p-5 rounded-xl bg-[#171020] border border-[#F2BE45]/40 text-center space-y-1 shadow-inner">
                  <p class="text-xs text-[#B9AFC2] font-medium">سعر البيع المعتمد للمستهلك (Zero Tax)</p>
                  <div class="flex items-baseline justify-center gap-2">
                    <span class="text-4xl sm:text-5xl font-black text-[#F2BE45] font-mono tracking-tight drop-shadow-md">
                      {{ scannedLookupItem()?.sellingPrice | number:'1.2-2' }}
                    </span>
                    <span class="text-lg font-bold text-[#D99B32]">ج.م</span>
                  </div>
                </div>

                <!-- Metadata Grid -->
                <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                  <div class="p-3 rounded-lg bg-[#30213D]/60 border border-[#453157]">
                    <p class="text-[10px] text-[#B9AFC2] mb-0.5">رقم الباركود</p>
                    <p class="font-mono font-bold text-[#F4EFF8] truncate">
                      {{ scannedLookupItem()?.barcodeNumber || 'بدون باركود' }}
                    </p>
                  </div>
                  <div class="p-3 rounded-lg bg-[#30213D]/60 border border-[#453157]">
                    <p class="text-[10px] text-[#B9AFC2] mb-0.5">التصنيف</p>
                    <p class="font-bold text-[#F4EFF8] truncate">
                      {{ scannedLookupItem()?.categoryName || 'عام' }}
                    </p>
                  </div>
                  <div class="p-3 rounded-lg bg-[#30213D]/60 border border-[#453157]">
                    <p class="text-[10px] text-[#B9AFC2] mb-0.5">المورّد</p>
                    <p class="font-bold text-[#F4EFF8] truncate">
                      {{ scannedLookupItem()?.supplierName || '-' }}
                    </p>
                  </div>
                </div>

                <!-- Actions -->
                <div class="pt-4 border-t border-[#453157] flex flex-col sm:flex-row items-center gap-3">
                  <button
                    type="button"
                    (click)="startNewInvoice(scannedLookupItem()!)"
                    class="w-full sm:flex-1 py-3 px-4 rounded-xl bg-[#F2BE45] hover:bg-[#D99B32] text-[#1C1426] text-xs font-black transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>بدء فاتورة بهذا الصنف</span>
                  </button>
                  <button
                    type="button"
                    (click)="scannedLookupItem.set(null); focusScannerInput()"
                    class="w-full sm:w-auto py-3 px-4 rounded-xl bg-[#30213D] hover:bg-[#453157] text-[#B9AFC2] hover:text-[#F4EFF8] text-xs font-bold transition-colors cursor-pointer"
                  >
                    <span>فحص صنف آخر</span>
                  </button>
                </div>
              </div>
            }
          </div>
        </div>
      } @else {
        <!-- ============================================== -->
        <!-- 2. INVOICE MODE VIEW (Split 65% / 35%)         -->
        <!-- ============================================== -->
        <div class="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-3 min-h-0">
          <!-- LEFT PANEL (Col 1-8): Barcode Input & Cart Line Items Table/Cards -->
          <div class="lg:col-span-8 flex flex-col gap-3 min-h-0">
            <!-- Unified Barcode Scanner & Product Search (Invoice Mode: Automatic Product Addition) -->
            <div class="relative z-20 p-2.5 sm:p-3 rounded-xl bg-[#1C1426] border border-[#453157] shadow-sm flex items-center gap-2 flex-shrink-0">
              <app-product-search
                #invoiceSearch
                placeholder="امسح باركود العطر أو ابحث باسمه (إضافة فورية للسلة)..."
                [autoClearOnSelect]="true"
                [priceType]="'selling'"
                [enableGlobalScanner]="posMode() === 'Invoice'"
                (productSelect)="addProductToCart($event)"
                (unknownBarcode)="onUnknownBarcode($event)"
              />
            </div>

            <!-- Cart Line Items Container Card -->
            <div class="flex-1 rounded-xl bg-[#1C1426] border border-[#453157] shadow-md flex flex-col min-h-0 overflow-hidden">
              <div class="px-3 sm:px-4 py-2.5 border-b border-[#453157] bg-[#30213D]/40 flex flex-wrap items-center justify-between gap-1.5 flex-shrink-0">
                <span class="text-xs font-bold text-[#F4EFF8] flex items-center gap-1.5">
                  <span class="hidden sm:inline">أصناف الفاتورة النشطة (تجميع آلي للأصناف المكررة - DEC-05)</span>
                  <span class="sm:hidden">أصناف الفاتورة النشطة</span>
                </span>
                <span class="text-xs text-[#B9AFC2]">
                  البنود: <strong class="text-[#F2BE45] font-mono">{{ cart().length }}</strong> |
                  العبوات: <strong class="text-[#F2BE45] font-mono">{{ totalUnitsCount() }}</strong>
                </span>
              </div>

              <!-- Unified Responsive Cart Product Cards Viewport -->
              <div class="flex-1 min-h-0 overflow-y-auto p-3 sm:p-4">
                @if (cart().length === 0) {
                  <div class="h-full min-h-[160px] flex flex-col items-center justify-center text-center p-6 sm:p-8 space-y-2 text-[#B9AFC2]">
                    <p class="text-sm font-bold text-[#F4EFF8]">سلة الفاتورة فارغة حالياً</p>
                    <p class="text-xs max-w-sm">
                      مرر باركود العطور بالماسح الضوئي لتضاف تلقائياً إلى الفاتورة بدون أي نقرات إضافية.
                    </p>
                  </div>
                } @else {
                  <div
                    id="pos-cart-table"
                    class="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-3.5 items-stretch"
                  >
                    @for (item of displayCartItems(); track item.productId + '-' + (item.unitType || 'Piece'); let idx = $index) {
                      <div
                        class="pos-mobile-card rounded-2xl border p-4 flex flex-col justify-between gap-3.5 shadow-md transition-all"
                        [ngClass]="getExpectedStock(item) < 0
                          ? 'bg-[#211524] border-[#EF4444]/60 hover:border-[#EF4444]'
                          : 'bg-[#171020] border-[#453157] hover:border-[#F2BE45]/50'"
                      >
                        <!-- Top Section -->
                        <div class="space-y-3">
                          <!-- Card Header: Index + Product Name & Barcode + Remove Action -->
                          <div class="flex items-start justify-between gap-2.5 pb-2.5 border-b border-[#453157]/60">
                            <div class="flex items-start gap-2.5 min-w-0">
                              <span class="text-xs font-mono font-bold text-[#F2BE45] bg-[#30213D] border border-[#453157] px-2 py-0.5 rounded-lg flex-shrink-0">
                                #{{ idx + 1 }}
                              </span>
                              <div class="min-w-0">
                                <h4 class="font-bold text-sm text-[#F4EFF8] leading-snug truncate" [title]="item.productName">
                                  {{ item.productName }}
                                </h4>
                                @if (item.barcodeNumber) {
                                  <p class="text-[11px] text-[#D99B32] font-mono mt-0.5">{{ item.barcodeNumber }}</p>
                                }
                              </div>
                            </div>
                            <button
                              type="button"
                              (click)="removeCartCard(item)"
                              class="mobile-remove-btn min-w-[34px] min-h-[34px] p-1.5 rounded-lg text-[#EF4444] hover:bg-[#7F1D1D]/35 active:bg-[#7F1D1D]/55 flex items-center justify-center flex-shrink-0 transition-colors cursor-pointer"
                              title="حذف الصنف من السلة"
                              aria-label="حذف الصنف من السلة"
                            >
                              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                              </svg>
                            </button>
                          </div>

                          <!-- Unit Type Selector (Default: Piece | Toggle: Carton) -->
                          <div class="flex flex-wrap items-center justify-between gap-2">
                            <div class="inline-flex rounded-lg bg-[#1C1426] border border-[#453157] p-0.5">
                              <button
                                type="button"
                                (click)="setCartItemUnitType(getCartIndex(item), 'Piece')"
                                [ngClass]="(item.unitType || 'Piece') === 'Piece' ? 'bg-[#F2BE45] text-[#1C1426] font-bold shadow-sm' : 'text-[#B9AFC2] hover:text-[#F4EFF8]'"
                                class="px-3 py-1 rounded-md text-xs cursor-pointer transition-colors"
                              >
                                قطعة
                              </button>
                              <button
                                type="button"
                                (click)="setCartItemUnitType(getCartIndex(item), 'Carton')"
                                [ngClass]="item.unitType === 'Carton' ? 'bg-[#F2BE45] text-[#1C1426] font-bold shadow-sm' : 'text-[#B9AFC2] hover:text-[#F4EFF8]'"
                                class="px-3 py-1 rounded-md text-xs cursor-pointer transition-colors"
                              >
                                كرتونة
                              </button>
                            </div>
                            @if (item.unitType === 'Carton') {
                              <span class="text-[11px] text-[#FCD34D] font-mono font-bold bg-[#F2BE45]/10 border border-[#F2BE45]/30 px-2 py-0.5 rounded-lg">
                                الإجمالي: {{ getTotalCardPieces(item) }} قطعة
                              </span>
                            }
                          </div>

                          <!-- Carton Details: Units/Carton + Optional Extra Loose Pieces -->
                          @if (item.unitType === 'Carton') {
                            <div class="p-2.5 rounded-xl bg-[#1C1426] border border-[#453157]/70 space-y-2">
                              <div class="flex items-center justify-between gap-2 text-[11px]">
                                <span class="text-[#B9AFC2] font-medium">العدد في الكرتونة:</span>
                                <input
                                  type="number"
                                  min="2"
                                  step="1"
                                  [value]="item.unitsPerPack || 12"
                                  (input)="onCartItemUnitsPerPackChange(getCartIndex(item), $event)"
                                  (change)="onCartItemUnitsPerPackChange(getCartIndex(item), $event)"
                                  class="w-16 h-8 text-center rounded-lg bg-[#30213D] border border-[#453157] text-[#F2BE45] font-mono font-bold focus:outline-none focus:ring-1 focus:ring-[#F2BE45]"
                                />
                              </div>
                              <div class="flex items-center justify-between gap-2 pt-2 border-t border-[#453157]/50 text-[11px]">
                                <span class="text-[#B9AFC2] font-medium">قطع إضافية (+):</span>
                                <div class="inline-flex items-center bg-[#30213D] border border-[#453157] rounded-lg p-0.5 gap-0.5">
                                  <button
                                    type="button"
                                    (click)="decrementExtraPieces(item.productId)"
                                    [disabled]="getExtraPiecesCount(item.productId) === 0"
                                    class="extra-pieces-dec min-w-[28px] min-h-[28px] rounded-md bg-[#1C1426] hover:bg-[#453157] text-[#F4EFF8] font-bold flex items-center justify-center cursor-pointer disabled:opacity-35 transition-colors"
                                    title="تقليل القطع الإضافية"
                                    aria-label="تقليل القطع الإضافية"
                                  >
                                    -
                                  </button>
                                  <input
                                    type="number"
                                    min="0"
                                    step="1"
                                    [value]="getExtraPiecesCount(item.productId)"
                                    (input)="onExtraPiecesInputChange(item.productId, $event)"
                                    (change)="onExtraPiecesInputChange(item.productId, $event)"
                                    class="extra-pieces-input w-11 text-center bg-transparent text-[#F4EFF8] font-bold font-mono text-xs focus:outline-none"
                                    aria-label="عدد القطع الإضافية"
                                  />
                                  <button
                                    type="button"
                                    (click)="incrementExtraPieces(item.productId)"
                                    class="extra-pieces-inc min-w-[28px] min-h-[28px] rounded-md bg-[#1C1426] hover:bg-[#453157] text-[#F4EFF8] font-bold flex items-center justify-center cursor-pointer transition-colors"
                                    title="إضافة قطعة"
                                    aria-label="إضافة قطعة"
                                  >
                                    +
                                  </button>
                                </div>
                              </div>
                            </div>
                          }

                          <!-- Real-Time Stock Status & Expected Remaining Box -->
                          <div class="grid grid-cols-3 gap-2 p-2.5 rounded-xl bg-[#1C1426] border border-[#453157]/70 text-center select-none">
                            <div class="space-y-0.5">
                              <span class="block text-[10px] text-[#B9AFC2]">المخزون الحالي:</span>
                              <strong class="block font-mono text-xs font-bold text-[#F4EFF8]">{{ item.availableStock ?? 0 }}</strong>
                            </div>
                            <div class="space-y-0.5 border-x border-[#453157]/60 px-1">
                              <span class="block text-[10px] text-[#B9AFC2]">كمية البيع:</span>
                              <strong class="block font-mono text-[11px] font-bold text-[#F2BE45] leading-snug">
                                {{ item.quantity }} {{ item.unitType === 'Carton' ? 'كرتونة' : 'قطعة' }}@if (item.unitType === 'Carton' && getExtraPiecesCount(item.productId) > 0) { + {{ getExtraPiecesCount(item.productId) }} قطعة}
                              </strong>
                            </div>
                            <div class="space-y-0.5">
                              <span class="block text-[10px]" [ngClass]="getExpectedStock(item) < 0 ? 'text-[#FCA5A5]' : 'text-[#86EFAC]'">
                                المتبقي بعد البيع:
                              </span>
                              <strong
                                dir="ltr"
                                class="inline-block font-mono px-2 py-0.5 rounded-md text-xs font-bold"
                                [ngClass]="getExpectedStock(item) < 0 ? 'bg-[#7F1D1D]/60 text-[#FCA5A5] border border-[#EF4444]/60' : 'bg-[#14532D]/40 text-[#86EFAC] border border-[#22C55E]/40'"
                              >
                                {{ getExpectedStock(item) }}
                              </strong>
                            </div>
                          </div>

                          <!-- Negative Stock Warning (Critical Business Rule) -->
                          @if (getExpectedStock(item) < 0) {
                            <div class="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#7F1D1D]/40 border border-[#EF4444]/50 text-[#FCA5A5] text-[11px] font-semibold">
                              <svg class="w-4 h-4 text-[#EF4444] flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                              </svg>
                              <span>تحذير: الكمية المطلوبة أكبر من المخزون المتاح بـ {{ getShortageQuantity(item) }} قطع.</span>
                            </div>
                          }
                        </div>

                        <!-- Card Footer: Prices & Quantity Stepper -->
                        <div class="pt-3 border-t border-[#453157]/60 flex items-center justify-between gap-3">
                          <div class="space-y-1 min-w-0">
                            <div class="flex items-baseline flex-wrap gap-1 text-[11px] text-[#B9AFC2]">
                              <span>{{ item.unitType === 'Carton' ? 'سعر الكرتونة:' : 'سعر الوحدة:' }}</span>
                              <span dir="ltr" class="font-mono font-bold text-[#F4EFF8]">{{ item.sellingPrice | number:'1.2-2' }}</span>
                              <span class="text-[#D99B32]">ج.م</span>
                            </div>
                            <div class="flex items-baseline flex-wrap gap-1 text-xs text-[#B9AFC2]">
                              <span>الإجمالي:</span>
                              <strong dir="ltr" class="font-mono font-black text-base text-[#F2BE45]">{{ getCombinedLineTotal(item) | number:'1.2-2' }}</strong>
                              <span class="text-[11px] text-[#D99B32] font-bold">ج.م</span>
                            </div>
                          </div>

                          <div class="inline-flex items-center bg-[#30213D] border border-[#453157] rounded-xl p-1 gap-0.5 shadow-sm flex-shrink-0">
                            <button
                              type="button"
                              (click)="decrementItemQuantity(getCartIndex(item))"
                              class="mobile-qty-dec min-w-[36px] min-h-[36px] rounded-lg bg-[#1C1426] hover:bg-[#453157] active:bg-[#453157] text-[#F4EFF8] text-base font-bold flex items-center justify-center cursor-pointer transition-colors shadow-sm select-none"
                              title="تقليل الكمية"
                              aria-label="تقليل الكمية"
                            >
                              -
                            </button>
                            <input
                              type="number"
                              min="1"
                              [value]="item.quantity"
                              (input)="onQuantityInputChange(getCartIndex(item), $event)"
                              (change)="onQuantityInputChange(getCartIndex(item), $event)"
                              class="mobile-qty-input w-12 text-center bg-transparent text-[#F2BE45] font-black font-mono text-sm focus:outline-none"
                              aria-label="كمية البيع"
                            />
                            <button
                              type="button"
                              (click)="incrementItemQuantity(getCartIndex(item))"
                              class="mobile-qty-inc min-w-[36px] min-h-[36px] rounded-lg bg-[#1C1426] hover:bg-[#453157] active:bg-[#453157] text-[#F4EFF8] text-base font-bold flex items-center justify-center cursor-pointer transition-colors shadow-sm select-none"
                              title="زيادة الكمية"
                              aria-label="زيادة الكمية"
                            >
                              +
                            </button>
                          </div>
                        </div>
                      </div>
                    }
                  </div>
                }
              </div>

              <!-- Bottom Cart Actions Bar -->
              <div class="p-2.5 border-t border-[#453157] bg-[#30213D]/40 flex flex-wrap items-center justify-between gap-2 flex-shrink-0">
                <button
                  type="button"
                  (click)="confirmClearCart()"
                  [disabled]="cart().length === 0"
                  class="flex-1 sm:flex-none min-h-[40px] px-3.5 py-2 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-bold transition-colors disabled:opacity-40 cursor-pointer shadow-sm text-center"
                >
                  إفراغ السلة
                </button>

                <div class="flex flex-wrap items-center gap-2 flex-1 sm:flex-none justify-end">
                  <button
                    type="button"
                    (click)="saveDraft()"
                    [disabled]="cart().length === 0 || isSavingDraft() || isSaleCompleted()"
                    class="flex-1 sm:flex-none min-h-[40px] px-3.5 sm:px-4 py-2 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white text-xs font-bold transition-colors shadow-sm disabled:opacity-40 cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap"
                    title="حفظ المسودة في السيرفر دون خصم المخزون (F6)"
                  >
                    @if (isSavingDraft()) {
                      <span class="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                    } @else {
                      <svg class="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7H5a2 2 0 00-2 2v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
                      </svg>
                    }
                    <span>حفظ كمسودة</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          <!-- RIGHT PANEL (Col 9-12): Totals, Payment Tender Splitting & Complete Sale -->
          <div class="lg:col-span-4 flex flex-col gap-3 min-h-0 lg:overflow-y-auto">
            <div class="flex-1 rounded-xl bg-[#1C1426] border border-[#453157] shadow-xl p-3.5 sm:p-5 flex flex-col justify-between lg:overflow-y-auto">
              <!-- Financial Summary Header -->
              <div class="space-y-4">
                <div class="border-b border-[#453157] pb-3 space-y-2.5">
                  <div>
                    <p class="text-xs text-[#B9AFC2] font-medium">المبلغ الإجمالي النهائي (Zero Tax - REQ-POS-04)</p>
                    <div class="flex items-baseline justify-between mt-1">
                      <span class="text-3xl sm:text-4xl font-black text-[#F2BE45] font-mono tracking-tight">
                        {{ grandTotal() | number:'1.2-2' }}
                      </span>
                      <span class="text-sm font-bold text-[#D99B32]">ج.م</span>
                    </div>
                    <p class="text-[10px] text-[#4ADE80] mt-0.5">ضريبة المبيعات: 0.00 ج.م (0% معتمد)</p>
                  </div>

                  <!-- Discount Input (EGP - internal only, not shown on customer receipt) -->
                  <div class="p-2.5 rounded-xl bg-[#171020]/70 border border-[#453157] space-y-1.5">
                    <div class="flex items-center justify-between gap-2">
                      <label for="pos-discount-input" class="text-xs font-bold text-[#F4EFF8] whitespace-nowrap">
                        الخصم (ج.م):
                      </label>
                      <div class="relative flex items-center w-36">
                        <input
                          id="pos-discount-input"
                          type="number"
                          min="0"
                          step="0.01"
                          [ngModel]="discountInput()"
                          (ngModelChange)="onDiscountChange($event)"
                          (input)="onDiscountChange($any($event.target).value)"
                          [disabled]="isSaleCompleted()"
                          placeholder="0.00"
                          class="w-full min-h-[36px] rounded-lg bg-[#30213D] border border-[#453157] text-[#F4EFF8] pl-3 pr-9 py-1 text-sm font-bold font-mono focus:outline-none focus:ring-2 focus:ring-[#F2BE45] disabled:opacity-50"
                        />
                        <span class="absolute right-2.5 text-[11px] text-[#D99B32] font-semibold pointer-events-none">ج.م</span>
                      </div>
                    </div>
                    @if (discountAmount() > 0 && !isDiscountInvalid()) {
                      <div class="flex items-center justify-between text-[11px] text-[#B9AFC2] pt-1 border-t border-[#453157]/50">
                        <span>قبل الخصم: <strong class="font-mono text-[#F4EFF8]">{{ subtotalAmount() | number:'1.2-2' }}</strong> ج.م</span>
                        <span class="text-[#FCA5A5] font-mono font-bold">-{{ discountAmount() | number:'1.2-2' }} ج.م</span>
                      </div>
                    }
                    @if (isDiscountInvalid()) {
                      <p class="text-[11px] text-[#FCA5A5] font-semibold">
                        قيمة الخصم لا يمكن أن تكون سالبة أو تتجاوز إجمالي الأصناف ({{ subtotalAmount() | number:'1.2-2' }} ج.م).
                      </p>
                    } @else if (subtotalAmount() > 0 && discountAmount() === subtotalAmount()) {
                      <p class="text-[11px] text-[#FCD34D] font-semibold">
                        الخصم يساوي إجمالي الفاتورة بالكامل (الصافي 0.00 ج.م).
                      </p>
                    }
                  </div>
                </div>

                <!-- Payment Method Selector & Tender Splitting Form (UX Redesign) -->
                <div class="space-y-3 my-3">
                  <!-- Segmented Payment Method Selector -->
                  <div>
                    <label class="text-xs font-bold text-[#F4EFF8] mb-1.5 flex items-center justify-between">
                      <span class="flex items-center gap-1.5">
                        <span>طريقة السداد:</span>
                      </span>
                      <span class="text-[10px] font-semibold text-[#D99B32]">
                        {{ paymentMode() === 'Cash' ? 'سداد فوري نقداً' : paymentMode() === 'ElectronicWallet' ? 'سداد فوري محفظة' : paymentMode() === 'Credit' ? 'تسجيل آجل على العميل' : 'دفع مجزأ' }}
                      </span>
                    </label>

                    <div class="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#171020] border border-[#453157]">
                      <!-- Cash (نقداً) -->
                      <button
                        type="button"
                        (click)="selectPaymentMode('Cash')"
                        [ngClass]="paymentMode() === 'Cash' ? 'bg-[#F2BE45] text-[#1C1426] font-bold shadow-md' : 'text-[#B9AFC2] hover:text-[#F4EFF8] hover:bg-[#30213D]'"
                        class="min-h-[44px] py-2 px-1 rounded-lg text-xs transition-all flex flex-col sm:flex-row items-center justify-center gap-1 cursor-pointer select-none text-center"
                      >
                        <span class="truncate">نقداً</span>
                      </button>

                      <!-- Electronic Wallet (محفظة إلكترونية) -->
                      <button
                        type="button"
                        (click)="selectPaymentMode('ElectronicWallet')"
                        [ngClass]="paymentMode() === 'ElectronicWallet' ? 'bg-[#3B82F6] text-white font-bold shadow-md' : 'text-[#B9AFC2] hover:text-[#F4EFF8] hover:bg-[#30213D]'"
                        class="min-h-[44px] py-2 px-1 rounded-lg text-xs transition-all flex flex-col sm:flex-row items-center justify-center gap-1 cursor-pointer select-none text-center"
                      >
                        <span class="truncate text-[11px] sm:text-xs">محفظة إلكترونية</span>
                      </button>

                      @if (selectedCustomer()) {
                        <!-- Credit / Deferred (آجل) -->
                        <button
                          type="button"
                          (click)="selectPaymentMode('Credit')"
                          [ngClass]="paymentMode() === 'Credit' ? 'bg-[#F59E0B] text-[#1C1426] font-bold shadow-md' : 'text-[#B9AFC2] hover:text-[#F4EFF8] hover:bg-[#30213D]'"
                          class="min-h-[44px] py-2 px-1 rounded-lg text-xs transition-all flex flex-col sm:flex-row items-center justify-center gap-1 cursor-pointer select-none text-center"
                        >
                          <span class="truncate text-[11px] sm:text-xs">آجل</span>
                        </button>
                      } @else {
                        <!-- Split Payment (دفع مختلط) -->
                        <button
                          type="button"
                          (click)="selectPaymentMode('Split')"
                          [ngClass]="paymentMode() === 'Split' ? 'bg-[#A855F7] text-white font-bold shadow-md' : 'text-[#B9AFC2] hover:text-[#F4EFF8] hover:bg-[#30213D]'"
                          class="min-h-[44px] py-2 px-1 rounded-lg text-xs transition-all flex flex-col sm:flex-row items-center justify-center gap-1 cursor-pointer select-none text-center"
                        >
                          <span class="truncate text-[11px] sm:text-xs">دفع مختلط</span>
                        </button>
                      }
                    </div>
                  </div>

                  <!-- Single Payment Mode: Cash (Automatic - No Manual Entry) -->
                  @if (paymentMode() === 'Cash') {
                    <div class="p-3 rounded-xl bg-[#22C55E]/10 border border-[#22C55E]/30 flex items-center justify-between text-xs animate-fade-in">
                      <div class="flex items-center gap-2 text-[#4ADE80]">
                        <div>
                          <p class="font-bold text-[#F4EFF8]">سداد نقدي كامل (تلقائي)</p>
                          <p class="text-[10px] text-[#B9AFC2]">يُسجل كامل المبلغ نقداً عند الحفظ دون إدخال يدوي</p>
                        </div>
                      </div>
                      <div class="text-left font-mono font-bold text-[#4ADE80] text-sm">
                        {{ grandTotal() | number:'1.2-2' }} ج.م
                      </div>
                    </div>
                  }

                  <!-- Single Payment Mode: Electronic Wallet (Automatic - No Manual Entry) -->
                  @if (paymentMode() === 'ElectronicWallet') {
                    <div class="p-3 rounded-xl bg-[#3B82F6]/10 border border-[#3B82F6]/30 flex items-center justify-between text-xs animate-fade-in">
                      <div class="flex items-center gap-2 text-[#60A5FA]">
                        <div>
                          <p class="font-bold text-[#F4EFF8]">سداد فودافون كاش / محفظة (تلقائي)</p>
                          <p class="text-[10px] text-[#B9AFC2]">يُسجل كامل المبلغ بالمحفظة دون إدخال يدوي</p>
                        </div>
                      </div>
                      <div class="text-left font-mono font-bold text-[#60A5FA] text-sm">
                        {{ grandTotal() | number:'1.2-2' }} ج.م
                      </div>
                    </div>
                  }

                  <!-- Single Payment Mode: Credit / Deferred (آجل) -->
                  @if (paymentMode() === 'Credit') {
                    <div class="space-y-2.5 p-3 rounded-xl bg-[#F59E0B]/10 border border-[#F59E0B]/40 text-xs animate-fade-in">
                      <div class="flex items-center justify-between">
                        <div class="flex items-center gap-2 text-[#FCD34D]">
                          <div>
                            <p class="font-bold text-[#F4EFF8]">بيع آجل على العميل: {{ selectedCustomer()?.name }}</p>
                            <p class="text-[10px] text-[#B9AFC2]">يمكنك ترك المبلغ المدفوع فارغاً لتسجيل كامل الفاتورة آجلاً، أو إدخال جزء مدفوع مقدماً</p>
                          </div>
                        </div>
                        <div class="text-left font-mono font-bold text-[#FCD34D] text-sm">
                          {{ remainingAmount() | number:'1.2-2' }} ج.م
                        </div>
                      </div>

                      <!-- Optional Partial Payment Input inside Credit Mode -->
                      <div class="pt-2 border-t border-[#F59E0B]/25 space-y-2">
                        <label for="creditPaidInput" class="block text-xs text-[#F4EFF8] font-medium">
                          المبلغ المدفوع مقدماً (اختياري):
                        </label>
                        <div class="relative flex items-center">
                          <input
                            id="creditPaidInput"
                            type="number"
                            min="0"
                            step="0.01"
                            [ngModel]="creditPaidInput()"
                            (ngModelChange)="onCreditPaidChange($event)"
                            (input)="onCreditPaidChange($any($event.target).value)"
                            placeholder="0.00"
                            class="w-full min-h-[42px] rounded-lg bg-[#30213D] border border-[#F59E0B]/50 text-[#F4EFF8] pl-3 pr-9 py-2 text-sm font-bold font-mono focus:outline-none focus:ring-2 focus:ring-[#F59E0B]"
                          />
                          <span class="absolute right-2.5 text-xs text-[#F59E0B] font-semibold pointer-events-none">ج.م</span>
                        </div>

                        <!-- Tender Method for Partial Payment -->
                        <div class="flex items-center justify-between gap-2 pt-0.5">
                          <span class="text-[11px] text-[#B9AFC2]">وسيلة دفع المقدم:</span>
                          <div class="grid grid-cols-2 gap-1.5">
                            <button
                              type="button"
                              id="credit-method-cash-btn"
                              (click)="selectCreditPaymentMethod('Cash')"
                              [ngClass]="creditPaymentMethod() === 'Cash' ? 'bg-[#F2BE45] text-[#1C1426] font-bold shadow-sm' : 'bg-[#30213D] text-[#B9AFC2] hover:text-[#F4EFF8]'"
                              class="px-2.5 py-1.5 rounded-lg text-[11px] transition-all cursor-pointer select-none"
                            >
                              نقداً
                            </button>
                            <button
                              type="button"
                              id="credit-method-wallet-btn"
                              (click)="selectCreditPaymentMethod('ElectronicWallet')"
                              [ngClass]="creditPaymentMethod() === 'ElectronicWallet' ? 'bg-[#3B82F6] text-white font-bold shadow-sm' : 'bg-[#30213D] text-[#B9AFC2] hover:text-[#F4EFF8]'"
                              class="px-2.5 py-1.5 rounded-lg text-[11px] transition-all cursor-pointer select-none"
                            >
                              محفظة
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  }

                  <!-- Split Payment Mode: Manual Amount Entry -->
                  @if (paymentMode() === 'Split') {
                    <div class="space-y-2.5 p-3 rounded-xl bg-[#171020]/70 border border-[#453157] animate-fade-in">
                      <!-- Cash Split Input -->
                      <div>
                        <label for="splitCashInput" class="block text-xs text-[#B9AFC2] mb-1 font-medium">
                          المبلغ المدفوع نقداً (Cash):
                        </label>
                        <div class="relative flex items-center">
                          <input
                            id="splitCashInput"
                            type="number"
                            min="0"
                            step="0.01"
                            [ngModel]="splitCashInput()"
                            (ngModelChange)="onSplitCashChange($event)"
                            (input)="onSplitCashChange($any($event.target).value)"
                            placeholder="0.00"
                            class="w-full min-h-[42px] rounded-lg bg-[#30213D] border border-[#453157] text-[#F4EFF8] pl-3 pr-9 py-2 text-sm font-bold font-mono focus:outline-none focus:ring-2 focus:ring-[#F2BE45]"
                          />
                          <span class="absolute right-2.5 text-xs text-[#D99B32] font-semibold pointer-events-none">ج.م</span>
                        </div>
                      </div>

                      <!-- Electronic Wallet Split Input -->
                      <div>
                        <label for="splitWalletInput" class="block text-xs text-[#B9AFC2] mb-1 font-medium">
                          المبلغ المدفوع فودافون كاش (Wallet):
                        </label>
                        <div class="relative flex items-center">
                          <input
                            id="splitWalletInput"
                            type="number"
                            min="0"
                            step="0.01"
                            [ngModel]="splitWalletInput()"
                            (ngModelChange)="onSplitWalletChange($event)"
                            (input)="onSplitWalletChange($any($event.target).value)"
                            placeholder="0.00"
                            class="w-full min-h-[42px] rounded-lg bg-[#30213D] border border-[#453157] text-[#F4EFF8] pl-3 pr-9 py-2 text-sm font-bold font-mono focus:outline-none focus:ring-2 focus:ring-[#60A5FA]"
                          />
                          <span class="absolute right-2.5 text-xs text-[#60A5FA] font-semibold pointer-events-none">ج.م</span>
                        </div>
                      </div>
                    </div>
                  }

                  <!-- Real-time Dynamic Payment Summary -->
                  <div class="p-3 rounded-xl bg-[#30213D]/60 border border-[#453157] space-y-2 text-xs">
                    <div class="flex items-center justify-between">
                      <span class="text-[#B9AFC2]">إجمالي الفاتورة:</span>
                      <span class="font-bold font-mono text-[#F4EFF8]">{{ grandTotal() | number:'1.2-2' }} ج.م</span>
                    </div>
                    <div class="flex items-center justify-between">
                      <span class="text-[#B9AFC2]">إجمالي المدفوع:</span>
                      <span class="font-bold font-mono text-[#F4EFF8]">{{ paidAmount() | number:'1.2-2' }} ج.م</span>
                    </div>
                    <div class="flex items-center justify-between pt-1.5 border-t border-[#453157]/50">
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
                    <div class="p-2.5 rounded-lg bg-[#7F1D1D]/50 border border-[#EF4444] text-xs text-[#FCA5A5] flex items-center gap-2 animate-fade-in">
                      <svg class="w-4 h-4 text-[#EF4444] flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                      </svg>
                      <span>المبلغ المدفوع يتجاوز إجمالي الفاتورة! يرجى تصحيح المبالغ.</span>
                    </div>
                  }

                  <!-- Split Validation Hint -->
                  @if (paymentMode() === 'Split' && paidAmount() === 0 && grandTotal() > 0) {
                    <div class="p-2 rounded-lg bg-[#78350F]/40 border border-[#D99B32] text-xs text-[#FCD34D] flex items-center gap-2">
                      <svg class="w-4 h-4 text-[#D99B32] flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                      </svg>
                      <span>يرجى إدخال مبلغ مدفوع موجب لوسيلة واحدة على الأقل.</span>
                    </div>
                  }
                </div>
              </div>

              <!-- Complete Sale Checkout Buttons: Without Receipt (Green) & With Receipt (Blue) [F10] -->
              <div class="pt-4 border-t border-[#453157] space-y-2.5">
                <!-- 1. Complete Sale WITHOUT Receipt (Green) -->
                <button
                  type="button"
                  id="complete-sale-btn"
                  (click)="completeCheckout(false)"
                  [disabled]="isCheckoutDisabled() || isSaleCompleted()"
                  class="w-full min-h-[50px] py-3.5 px-4 rounded-xl text-sm sm:text-base font-black text-white bg-[#16A34A] hover:bg-[#15803D] active:bg-[#166534] disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-lg flex items-center justify-center gap-2 cursor-pointer text-center"
                >
                  @if (!pwaService.isOnline()) {
                    <span class="inline-flex items-center gap-1.5">
                      <svg class="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                      </svg>
                      <span>غير متصل بالإنترنت - إتمام البيع معطل</span>
                    </span>
                  } @else if (isCompletingSale() && !completingWithPrint()) {
                    <span class="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                    <span>جاري إتمام البيع وخصم المخزون...</span>
                  } @else if (isSaleCompleted()) {
                    <span class="inline-flex items-center gap-1.5">
                      <svg class="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
                      </svg>
                      <span>تم إتمام البيع بنجاح</span>
                    </span>
                  } @else {
                    <span>إتمام البيع بدون إيصال</span>
                  }
                </button>

                <!-- 2. Complete Sale WITH Receipt Printing (Blue) -->
                <button
                  type="button"
                  id="complete-sale-print-btn"
                  (click)="completeCheckout(true)"
                  [disabled]="isCheckoutDisabled()"
                  class="w-full min-h-[46px] py-3 px-4 rounded-xl text-xs sm:text-sm font-bold text-white bg-[#2563EB] hover:bg-[#1D4ED8] active:bg-[#1E40AF] border border-[#60A5FA]/40 disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer text-center"
                >
                  @if (isCompletingSale() && completingWithPrint()) {
                    <span class="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                    <span>جاري إتمام البيع وطباعة الإيصال...</span>
                  } @else if (isSaleCompleted()) {
                    <svg class="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4H7v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"/>
                    </svg>
                    <span>{{ completedReceipt() ? 'إعادة طباعة الإيصال' : 'طباعة إيصال الفاتورة المكتملة' }}</span>
                  } @else {
                    <svg class="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4H7v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"/>
                    </svg>
                    <span>إتمام البيع مع طباعة الإيصال</span>
                  }
                </button>

                @if (isSaleCompleted()) {
                  @if (lastCompletedInvoiceNumber()) {
                    <div class="p-2.5 rounded-lg bg-[#14532D]/40 border border-[#22C55E]/50 text-xs text-[#BBF7D0] flex items-center justify-between">
                      <span class="font-bold">رقم الفاتورة المكتملة:</span>
                      <div class="inline-flex items-center gap-1 font-mono text-[#F2BE45]">
                        <span>{{ lastCompletedInvoiceNumber() }}</span>
                        <app-copy-invoice-button [invoiceNumber]="lastCompletedInvoiceNumber()!" />
                      </div>
                    </div>
                  }

                  <button
                    type="button"
                    id="new-sale-transaction-btn"
                    (click)="startNewSaleTransaction()"
                    class="w-full min-h-[44px] py-2.5 rounded-xl text-xs sm:text-sm font-bold text-[#F4EFF8] bg-[#30213D] hover:bg-[#453157] border border-[#F2BE45]/40 transition-all flex items-center justify-center gap-2 cursor-pointer shadow-md"
                  >
                    <svg class="w-4 h-4 flex-shrink-0 text-[#F2BE45]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
                    </svg>
                    <span>بدء معاملة بيع جديدة</span>
                  </button>
                }

                <div class="flex items-center justify-between text-[11px] text-[#B9AFC2] px-1">
                  <span>يخصم المخزون ذرياً</span>
                  <span class="text-[#4ADE80]">إيصال حراري 80مم معتمد</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      }

      <!-- Active Drafts Drawer Component -->
      <app-active-drafts-drawer
        [isOpen]="draftsDrawerOpen()"
        (closed)="closeDraftsDrawer()"
        (selectDraft)="resumeDraft($event)"
      />

      <!-- Simple Receipt Modal Component (DEC-07) - Kept for isolated print rendering without intermediate modal -->
      <app-simple-receipt-modal
        #receiptModalRef
        [isOpen]="false"
        [receipt]="completedReceipt()"
        [isCompletedSale]="isSaleCompleted()"
        (closed)="closeReceiptModal()"
        (newSale)="startNewSaleTransaction()"
      />

      <!-- Quick Add Customer Modal -->
      <app-customer-create-edit-modal
        [isOpen]="addCustomerModalOpen()"
        [customer]="null"
        (closed)="closeAddCustomerModal()"
        (saved)="onCustomerCreated($event)"
      />
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PosCashierRegisterComponent implements OnInit, OnDestroy {
  private readonly posService = inject(PosService);
  private readonly productsService = inject(ProductsService);
  private readonly inventoryService = inject(InventoryService);
  private readonly toastService = inject(ToastService);
  private readonly confirmationService = inject(ConfirmationService);
  private readonly sessionRestoration = inject(SessionRestorationService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  readonly pwaService = inject(PwaService);
  private readonly printManager = inject(PrintManagerService);
  private readonly printingConfig = inject(PrintingConfigurationService);
  private readonly printAgent = inject(PrintAgentService);
  private readonly cdr = inject(ChangeDetectorRef);

  private readonly productStockCache = new Map<number, number>();

  private routeSubscription?: Subscription;
  readonly isLoadingDraft = signal<boolean>(false);

  readonly barcodeInputRef = viewChild<ElementRef<HTMLInputElement>>('barcodeInput');
  readonly lookupSearchRef = viewChild<ProductSearchComponent>('lookupSearch');
  readonly invoiceSearchRef = viewChild<ProductSearchComponent>('invoiceSearch');
  readonly receiptModalRef = viewChild<SimpleReceiptModalComponent>('receiptModalRef');

  // Sale Completion State (Preserves Completed Sale Without Duplicate Submissions)
  readonly isSaleCompleted = signal<boolean>(false);
  readonly lastCompletedInvoiceId = signal<number | null>(null);
  readonly lastCompletedInvoiceNumber = signal<string | null>(null);

  onUnknownBarcode(code: string): void {
    // Invariant: Never create a product on unknown barcode
  }

  // Terminal State Signals
  readonly posMode = signal<PosMode>('PriceLookup');
  readonly scannedLookupItem = signal<LookupProductDisplay | null>(null);
  readonly isProcessingScan = signal<boolean>(false);
  readonly cart = signal<CartLineItem[]>([]);
  readonly currentDraftId = signal<number | null>(null);
  readonly currentDraftInvoiceNumber = signal<string | null>(null);
  readonly selectedCustomer = signal<CustomerLookupDto | null>(null);

  // Search & Scanner Signals
  readonly scannerQuery = signal<string>('');
  readonly productSearchResults = signal<ProductDto[]>([]);
  readonly customerSearchQuery = signal<string>('');
  readonly customerSearchResults = signal<CustomerLookupDto[]>([]);

  // Discount State (EGP, internal only - not printed on receipt)
  readonly discountInput = signal<string>('');

  // Payment Mode and Tender State (Section 3 Redesign)
  readonly paymentMode = signal<PaymentMode>('Cash');
  readonly splitCashInput = signal<string>('');
  readonly splitWalletInput = signal<string>('');
  readonly creditPaidInput = signal<string>('');
  readonly creditPaymentMethod = signal<'Cash' | 'ElectronicWallet'>('Cash');

  readonly splitCashAmount = computed(() => {
    const raw = this.splitCashInput().trim();
    if (!raw) return 0;
    const num = parseFloat(raw);
    return isNaN(num) || num < 0 ? 0 : Math.round(num * 100) / 100;
  });

  readonly splitWalletAmount = computed(() => {
    const raw = this.splitWalletInput().trim();
    if (!raw) return 0;
    const num = parseFloat(raw);
    return isNaN(num) || num < 0 ? 0 : Math.round(num * 100) / 100;
  });

  readonly creditPaidAmount = computed(() => {
    const raw = this.creditPaidInput().trim();
    if (!raw) return 0;
    const num = parseFloat(raw);
    return isNaN(num) || num < 0 ? 0 : Math.round(num * 100) / 100;
  });

  // Backward-compatible computed signals for cashAmount and walletAmount
  readonly cashAmount = computed(() => {
    if (this.paymentMode() === 'Cash') return this.grandTotal();
    if (this.paymentMode() === 'Split') return this.splitCashAmount();
    if (this.paymentMode() === 'Credit' && this.creditPaymentMethod() === 'Cash') {
      return this.creditPaidAmount();
    }
    return 0;
  });

  readonly walletAmount = computed(() => {
    if (this.paymentMode() === 'ElectronicWallet') return this.grandTotal();
    if (this.paymentMode() === 'Split') return this.splitWalletAmount();
    if (this.paymentMode() === 'Credit' && this.creditPaymentMethod() === 'ElectronicWallet') {
      return this.creditPaidAmount();
    }
    return 0;
  });

  // Processing & Modal Signals
  readonly isSavingDraft = signal<boolean>(false);
  readonly isCompletingSale = this.posService.isCompletingSale;
  readonly completingWithPrint = signal<boolean>(false);
  readonly activeDraftsCount = this.posService.activeDraftsCount;
  readonly draftsDrawerOpen = signal<boolean>(false);
  readonly receiptModalOpen = signal<boolean>(false);
  readonly addCustomerModalOpen = signal<boolean>(false);
  readonly completedReceipt = signal<SimpleSalesReceiptDto | null>(null);
  readonly isPrintingReceipt = signal<boolean>(false);

  // Computed Financial Metrics
  readonly subtotalAmount = computed(() => {
    return Math.round(this.cart().reduce((acc, curr) => acc + curr.lineTotal, 0) * 100) / 100;
  });

  readonly discountAmount = computed(() => {
    const raw = this.discountInput().trim();
    if (!raw) return 0;
    const num = parseFloat(raw);
    return isNaN(num) || num < 0 ? 0 : Math.round(num * 100) / 100;
  });

  readonly isDiscountInvalid = computed(() => {
    const raw = this.discountInput().trim();
    if (raw) {
      const num = parseFloat(raw);
      if (!isNaN(num) && num < 0) return true;
    }
    return this.discountAmount() > this.subtotalAmount();
  });

  readonly grandTotal = computed(() => {
    const net = this.subtotalAmount() - this.discountAmount();
    return net > 0 ? Math.round(net * 100) / 100 : 0;
  });

  readonly displayCartItems = computed(() => {
    const items = this.cart();
    const cartonProductIds = new Set(items.filter((i) => i.unitType === 'Carton').map((i) => i.productId));
    return items.filter((i) => !(i.unitType !== 'Carton' && cartonProductIds.has(i.productId)));
  });

  readonly totalUnitsCount = computed(() => {
    return this.cart().reduce((acc, curr) => acc + curr.quantity, 0);
  });

  readonly paidAmount = computed(() => {
    if (this.paymentMode() === 'Cash' || this.paymentMode() === 'ElectronicWallet') {
      return this.grandTotal();
    }
    if (this.paymentMode() === 'Credit') {
      return this.creditPaidAmount();
    }
    return Math.round((this.splitCashAmount() + this.splitWalletAmount()) * 100) / 100;
  });

  readonly remainingAmount = computed(() => {
    const rem = this.grandTotal() - this.paidAmount();
    return rem > 0 ? Math.round(rem * 100) / 100 : 0;
  });

  readonly isOverpaid = computed(() => {
    if (this.paymentMode() === 'Split' || this.paymentMode() === 'Credit') {
      return this.paidAmount() > this.grandTotal();
    }
    return false;
  });

  /**
   * Calculate expected remaining stock after completing the current invoice.
   * Sums base pieces across ALL cart lines sharing the same productId (Piece + Carton).
   */
  getExpectedStock(item: CartLineItem): number {
    const currentStock = typeof item.availableStock === 'number' ? item.availableStock : 0;
    const totalRequestedPieces = this.cart()
      .filter((l) => l.productId === item.productId)
      .reduce((sum, l) => {
        const qty = typeof l.quantity === 'number' && !isNaN(l.quantity) && l.quantity > 0 ? l.quantity : 0;
        const factor = l.unitType === 'Carton' ? (l.unitsPerPack || 1) : 1;
        return sum + (qty * factor);
      }, 0);
    return currentStock - totalRequestedPieces;
  }

  /**
   * Calculate shortage quantity when expected remaining stock drops below zero.
   */
  getShortageQuantity(item: CartLineItem): number {
    const expected = this.getExpectedStock(item);
    return expected < 0 ? Math.abs(expected) : 0;
  }

  /**
   * Fetches and updates physical stock for a specific product ID.
   * Reuses existing inventory API endpoint (/api/v1/inventory/by-product/{id}).
   * Unreceived catalog products (DEC-11 404) are treated as 0 physical stock.
   */
  fetchStockForProduct(productId: number): void {
    if (this.productStockCache.has(productId)) {
      const cachedStock = this.productStockCache.get(productId)!;
      this.updateCartItemStock(productId, cachedStock);
      return;
    }

    this.inventoryService.getStockByProductId(productId).subscribe({
      next: (stock) => {
        const qty = stock.availableQuantity;
        this.productStockCache.set(productId, qty);
        this.updateCartItemStock(productId, qty);
      },
      error: () => {
        this.productStockCache.set(productId, 0);
        this.updateCartItemStock(productId, 0);
      }
    });
  }

  private updateCartItemStock(productId: number, stock: number): void {
    this.cart.update((items) =>
      items.map((item) =>
        item.productId === productId ? { ...item, availableStock: stock } : item
      )
    );
  }

  constructor() {
    effect(() => {
      const currentCart = this.cart();
      const currentCustomer = this.selectedCustomer();
      const draftId = this.currentDraftId();
      const draftInvoiceNumber = this.currentDraftInvoiceNumber();
      const discountAmount = this.discountAmount();
      if (this.isSaleCompleted()) {
        return;
      }
      if (currentCart.length > 0) {
        this.sessionRestoration.saveTemporaryCart({
          draftId: draftId,
          draftInvoiceNumber: draftInvoiceNumber,
          cart: currentCart,
          customer: currentCustomer,
          discountAmount: discountAmount
        });
      } else {
        if (!this.isCompletingSale()) {
          this.sessionRestoration.clearTemporaryCart();
        }
      }
    });
  }

  ngOnInit(): void {
    this.posService.getActiveDrafts().subscribe();
    this.setupRouteDraftListener();
    const rawDraftId = this.route.snapshot.paramMap.get('draftId') || this.route.snapshot.queryParamMap.get('draftId');
    const wantsNewInvoice = this.route.snapshot.queryParamMap.get('newInvoice') === 'true';
    if (!rawDraftId) {
      if (wantsNewInvoice) {
        this.startNewInvoice();
      } else {
        const restored = this.restoreTemporaryCartIfAny();
        if (!restored) {
          this.restoreSessionDraftIfAny();
        }
      }
    }
  }

  @HostListener('window:beforeunload')
  @HostListener('window:pagehide')
  persistCartOnUnload(): void {
    if (this.cart().length > 0 && !this.isSaleCompleted()) {
      this.sessionRestoration.saveTemporaryCart({
        draftId: this.currentDraftId(),
        draftInvoiceNumber: this.currentDraftInvoiceNumber(),
        cart: this.cart(),
        customer: this.selectedCustomer(),
        discountAmount: this.discountAmount()
      });
    }
  }

  ngOnDestroy(): void {
    if (this.routeSubscription) {
      this.routeSubscription.unsubscribe();
    }
    // Save temporary recovery cart if non-empty and not completed
    if (this.cart().length > 0 && !this.isSaleCompleted()) {
      this.sessionRestoration.saveTemporaryCart({
        draftId: this.currentDraftId(),
        draftInvoiceNumber: this.currentDraftInvoiceNumber(),
        cart: this.cart(),
        customer: this.selectedCustomer(),
        discountAmount: this.discountAmount()
      });
    }
  }

  // Global Keyboard Shortcuts (F2: New Invoice/Toggle Mode, F6: Save Draft, F7: Toggle Drafts, F10: Checkout)
  @HostListener('window:keydown', ['$event'])
  handleGlobalShortcuts(event: KeyboardEvent): void {
    if (event.key === 'F2') {
      event.preventDefault();
      if (this.posMode() === 'PriceLookup') {
        if (this.scannedLookupItem()) {
          this.startNewInvoice(this.scannedLookupItem()!);
        } else {
          this.startNewInvoice();
        }
      } else {
        this.switchToPriceLookup();
      }
    } else if (event.key === 'F6') {
      event.preventDefault();
      this.saveDraft();
    } else if (event.key === 'F7') {
      event.preventDefault();
      this.openDraftsDrawer();
    } else if (event.key === 'F10') {
      event.preventDefault();
      this.completeCheckout(false);
    }
  }

  focusScannerInput(): void {
    setTimeout(() => {
      if (this.posMode() === 'PriceLookup') {
        this.lookupSearchRef()?.focusInput();
      } else {
        this.invoiceSearchRef()?.focusInput();
      }
      const el = this.barcodeInputRef()?.nativeElement;
      if (el) el.focus();
    }, 0);
  }

  onScannerQueryChange(value: string): void {
    this.scannerQuery.set(value);
  }

  handleScannerSubmit(event?: Event): void {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }
    if (this.isProcessingScan()) return;

    const query = this.scannerQuery().trim();
    if (!query) return;

    this.isProcessingScan.set(true);

    if (this.posMode() === 'PriceLookup') {
      this.executePriceLookup(query);
    } else {
      this.executeInvoiceScan(query);
    }
  }

  private executePriceLookup(query: string): void {
    this.posService.lookupBarcode(query).subscribe({
      next: (barcodeMatch) => {
        this.scannedLookupItem.set({
          productId: barcodeMatch.productId,
          productName: barcodeMatch.productName,
          barcodeNumber: barcodeMatch.barcodeNumber,
          sellingPrice: barcodeMatch.sellingPrice,
          categoryName: barcodeMatch.categoryName,
          supplierName: barcodeMatch.supplierName
        });
        this.playChirpSound();
        this.scannerQuery.set('');
        this.productSearchResults.set([]);
        this.isProcessingScan.set(false);
        this.focusScannerInput();
      },
      error: () => {
        // Fallback to name search in catalog
        this.productsService.getProducts(query).subscribe({
          next: (products) => {
            if (products.length === 0) {
              this.toastService.showError(`لم يتم العثور على أي عطر يطابق "${query}"`);
              this.scannedLookupItem.set(null);
              this.scannerQuery.set('');
              this.productSearchResults.set([]);
            } else if (products.length === 1) {
              const p = products[0];
              this.scannedLookupItem.set({
                productId: p.id,
                productName: p.name,
                barcodeNumber: p.barcodeNumber,
                sellingPrice: p.sellingPrice,
                categoryName: p.categoryName,
                supplierName: p.supplierName
              });
              this.playChirpSound();
              this.scannerQuery.set('');
              this.productSearchResults.set([]);
            } else {
              this.productSearchResults.set(products);
            }
            this.isProcessingScan.set(false);
            this.focusScannerInput();
          },
          error: () => {
            this.toastService.showError('فشل في استعلام سعر المنتج');
            this.isProcessingScan.set(false);
            this.focusScannerInput();
          }
        });
      }
    });
  }

  private executeInvoiceScan(query: string): void {
    this.posService.lookupBarcode(query).subscribe({
      next: (barcodeMatch) => {
        this.addProductByBarcode(barcodeMatch);
        this.scannerQuery.set('');
        this.productSearchResults.set([]);
        this.isProcessingScan.set(false);
        this.focusScannerInput();
      },
      error: () => {
        // Fallback to product name search in catalog
        this.productsService.getProducts(query).subscribe({
          next: (products) => {
            if (products.length === 0) {
              this.toastService.showError(`لم يتم العثور على أي عطر يطابق "${query}"`);
              this.scannerQuery.set('');
              this.productSearchResults.set([]);
            } else if (products.length === 1) {
              this.addProductToCart(products[0]);
              this.scannerQuery.set('');
              this.productSearchResults.set([]);
            } else {
              this.productSearchResults.set(products);
            }
            this.isProcessingScan.set(false);
            this.focusScannerInput();
          },
          error: () => {
            this.toastService.showError('فشل في استعلام المنتج');
            this.isProcessingScan.set(false);
            this.focusScannerInput();
          }
        });
      }
    });
  }

  selectLookupProduct(p: ProductDto): void {
    this.scannedLookupItem.set({
      productId: p.id,
      productName: p.name,
      barcodeNumber: p.barcodeNumber,
      sellingPrice: p.sellingPrice,
      categoryName: p.categoryName,
      supplierName: p.supplierName
    });
    this.playChirpSound();
    this.scannerQuery.set('');
    this.productSearchResults.set([]);
    this.focusScannerInput();
  }

  startNewInvoice(initialProduct?: LookupProductDisplay): void {
    this.posMode.set('Invoice');
    this.currentDraftId.set(null);
    this.currentDraftInvoiceNumber.set(null);
    this.isSaleCompleted.set(false);
    this.lastCompletedInvoiceId.set(null);
    this.lastCompletedInvoiceNumber.set(null);
    this.completedReceipt.set(null);
    this.selectedCustomer.set(null);
    this.cart.set([]);
    this.discountInput.set('');
    this.resetPaymentInputs();
    this.setFullCash();
    this.sessionRestoration.clearActiveDraft();
    this.sessionRestoration.clearTemporaryCart();
    this.router.navigate(['/pos'], { replaceUrl: true });
    this.scannedLookupItem.set(null);
    this.scannerQuery.set('');
    this.productSearchResults.set([]);

    if (initialProduct) {
      this.addProductDetails(
        initialProduct.productId,
        initialProduct.productName,
        initialProduct.barcodeNumber || null,
        initialProduct.sellingPrice
      );
    }

    this.toastService.showSuccess('تم بدء فاتورة جديدة بنجاح. الماسح الضوئي جاهز للإضافة التلقائية');
    this.focusScannerInput();
  }

  switchToPriceLookup(): void {
    this.posMode.set('PriceLookup');
    this.scannedLookupItem.set(null);
    this.scannerQuery.set('');
    this.productSearchResults.set([]);
    this.focusScannerInput();
  }

  addProductByBarcode(b: {
    productId: number;
    productName: string;
    barcodeNumber: string;
    sellingPrice: number;
    unitsPerCarton?: number | null;
    cartonSellingPrice?: number | null;
  }): void {
    this.addProductDetails(
      b.productId,
      b.productName,
      b.barcodeNumber,
      b.sellingPrice,
      b.unitsPerCarton ?? null,
      b.cartonSellingPrice ?? null
    );
  }

  addProductToCart(product: ProductDto): void {
    this.addProductDetails(
      product.id,
      product.name,
      product.barcodeNumber,
      product.sellingPrice,
      product.unitsPerCarton ?? null,
      product.cartonSellingPrice ?? null
    );
    this.scannerQuery.set('');
    this.productSearchResults.set([]);
  }

  private buildDraftItemsPayload(): Array<{ productId: number; quantitySold: number; unitType?: 'Piece' | 'Carton'; unitsPerPack?: number | null }> {
    return this.cart().map((i) =>
      i.unitType === 'Carton'
        ? { productId: i.productId, quantitySold: i.quantity, unitType: 'Carton' as const, unitsPerPack: i.unitsPerPack || 12 }
        : { productId: i.productId, quantitySold: i.quantity }
    );
  }

  private clearCompletedSaleStateIfAny(): void {
    if (this.isSaleCompleted()) {
      this.isSaleCompleted.set(false);
      this.lastCompletedInvoiceId.set(null);
      this.lastCompletedInvoiceNumber.set(null);
      this.completedReceipt.set(null);
      this.isPrintingReceipt.set(false);
      this.currentDraftId.set(null);
      this.currentDraftInvoiceNumber.set(null);
      this.sessionRestoration.clearActiveDraft();
      this.sessionRestoration.clearTemporaryCart();
    }
  }

  private addProductDetails(
    id: number,
    name: string,
    barcode: string | null,
    price: number,
    unitsPerCarton: number | null = null,
    cartonSellingPrice: number | null = null
  ): void {
    if (this.isSaleCompleted()) {
      // Prior sale was completed; starting a new sale transaction automatically
      this.isSaleCompleted.set(false);
      this.lastCompletedInvoiceId.set(null);
      this.lastCompletedInvoiceNumber.set(null);
      this.completedReceipt.set(null);
      this.isPrintingReceipt.set(false);
      this.currentDraftId.set(null);
      this.currentDraftInvoiceNumber.set(null);
      this.cart.set([]);
      this.discountInput.set('');
      this.selectedCustomer.set(null);
      this.resetPaymentInputs();
      this.setFullCash();
      this.sessionRestoration.clearActiveDraft();
      this.sessionRestoration.clearTemporaryCart();
      this.router.navigate(['/pos'], { replaceUrl: true });
    }

    // Default unit when scanning/adding is always Piece (aggregate by productId + unitType)
    const existingIndex = this.cart().findIndex((i) => i.productId === id && (i.unitType || 'Piece') === 'Piece');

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
      // Append new line with unit selling price and initial stock (default unit: Piece)
      const initialStock = this.productStockCache.get(id);
      const newLine: CartLineItem = {
        productId: id,
        productName: name,
        barcodeNumber: barcode,
        sellingPrice: price,
        pieceSellingPrice: price,
        quantity: 1,
        lineTotal: price,
        availableStock: initialStock,
        unitType: 'Piece',
        unitsPerPack: 1,
        unitsPerCarton: unitsPerCarton,
        cartonSellingPrice: cartonSellingPrice
      };
      this.cart.update((items) => [newLine, ...items]);
      this.toastService.showSuccess(`تمت إضافة "${name}" إلى السلة`);

      if (initialStock === undefined) {
        this.fetchStockForProduct(id);
      }
    }

    this.playChirpSound();
    this.focusScannerInput();
  }

  setCartItemUnitType(index: number, unitType: 'Piece' | 'Carton'): void {
    this.clearCompletedSaleStateIfAny();
    this.cart.update((items) => {
      const copy = [...items];
      const item = copy[index];
      if (!item || (item.unitType || 'Piece') === unitType) return items;

      const piecePrice = item.pieceSellingPrice ?? item.sellingPrice;

      // If another line already exists with same productId + target unitType, merge quantities
      const existingTargetIdx = copy.findIndex(
        (other, i) => i !== index && other.productId === item.productId && (other.unitType || 'Piece') === unitType
      );
      if (existingTargetIdx >= 0) {
        const target = copy[existingTargetIdx];
        const mergedQty = target.quantity + item.quantity;
        copy[existingTargetIdx] = {
          ...target,
          quantity: mergedQty,
          lineTotal: mergedQty * target.sellingPrice
        };
        copy.splice(index, 1);
        return copy;
      }

      if (unitType === 'Carton') {
        const units = item.unitsPerCarton && item.unitsPerCarton >= 2 ? item.unitsPerCarton : 12;
        const cartonPrice = item.cartonSellingPrice != null
          ? item.cartonSellingPrice
          : Math.round(piecePrice * units * 100) / 100;
        copy[index] = {
          ...item,
          unitType: 'Carton',
          unitsPerPack: units,
          pieceSellingPrice: piecePrice,
          sellingPrice: cartonPrice,
          lineTotal: item.quantity * cartonPrice
        };
      } else {
        copy[index] = {
          ...item,
          unitType: 'Piece',
          unitsPerPack: 1,
          sellingPrice: piecePrice,
          lineTotal: item.quantity * piecePrice
        };
      }
      return copy;
    });
  }

  onCartItemUnitsPerPackChange(index: number, event: Event): void {
    this.clearCompletedSaleStateIfAny();
    const input = event.target as HTMLInputElement;
    const raw = parseInt(input.value, 10);
    if (isNaN(raw) || raw < 2) return;

    this.cart.update((items) => {
      const copy = [...items];
      const item = copy[index];
      if (!item || item.unitType !== 'Carton') return items;
      const piecePrice = item.pieceSellingPrice ?? item.sellingPrice;
      const cartonPrice = item.cartonSellingPrice != null
        ? item.cartonSellingPrice
        : Math.round(piecePrice * raw * 100) / 100;
      copy[index] = {
        ...item,
        unitsPerPack: raw,
        sellingPrice: cartonPrice,
        lineTotal: item.quantity * cartonPrice
      };
      return copy;
    });
  }

  incrementItemQuantity(index: number): void {
    this.clearCompletedSaleStateIfAny();
    this.cart.update((items) => {
      const copy = [...items];
      const item = copy[index];
      const newQty = item.quantity + 1;
      copy[index] = { ...item, quantity: newQty, lineTotal: newQty * item.sellingPrice };
      return copy;
    });
  }

  decrementItemQuantity(index: number): void {
    this.clearCompletedSaleStateIfAny();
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
    this.clearCompletedSaleStateIfAny();
    const input = event.target as HTMLInputElement;
    const qty = parseInt(input.value, 10);
    if (!isNaN(qty) && qty > 0) {
      this.cart.update((items) => {
        const copy = [...items];
        const item = copy[index];
        copy[index] = { ...item, quantity: qty, lineTotal: qty * item.sellingPrice };
        return copy;
      });
    } else if (event.type === 'change') {
      this.removeCartItem(index);
    }
  }

  getCartIndex(item: CartLineItem): number {
    return this.cart().findIndex(
      (i) => i.productId === item.productId && (i.unitType || 'Piece') === (item.unitType || 'Piece')
    );
  }

  getExtraPiecesCount(productId: number): number {
    const pieceLine = this.cart().find(
      (i) => i.productId === productId && (i.unitType || 'Piece') === 'Piece'
    );
    return pieceLine?.quantity ?? 0;
  }

  getTotalCardPieces(item: CartLineItem): number {
    const cartonPieces = item.unitType === 'Carton'
      ? item.quantity * (item.unitsPerPack || 1)
      : item.quantity;
    const extra = item.unitType === 'Carton' ? this.getExtraPiecesCount(item.productId) : 0;
    return cartonPieces + extra;
  }

  getCombinedLineTotal(item: CartLineItem): number {
    if (item.unitType !== 'Carton') return item.lineTotal;
    const pieceLine = this.cart().find(
      (i) => i.productId === item.productId && (i.unitType || 'Piece') === 'Piece'
    );
    return item.lineTotal + (pieceLine?.lineTotal ?? 0);
  }

  incrementExtraPieces(productId: number): void {
    this.setCartonExtraPieces(productId, this.getExtraPiecesCount(productId) + 1);
  }

  decrementExtraPieces(productId: number): void {
    const next = Math.max(0, this.getExtraPiecesCount(productId) - 1);
    this.setCartonExtraPieces(productId, next);
  }

  onExtraPiecesInputChange(productId: number, event: Event): void {
    const input = event.target as HTMLInputElement;
    const parsed = parseInt(input.value, 10);
    if (isNaN(parsed)) {
      if (event.type === 'change') {
        this.setCartonExtraPieces(productId, 0);
      }
      return;
    }
    this.setCartonExtraPieces(productId, Math.max(0, parsed));
  }

  setCartonExtraPieces(productId: number, extraQty: number): void {
    this.clearCompletedSaleStateIfAny();
    this.cart.update((items) => {
      const copy = [...items];
      const pieceIdx = copy.findIndex(
        (i) => i.productId === productId && (i.unitType || 'Piece') === 'Piece'
      );

      if (extraQty <= 0) {
        if (pieceIdx >= 0) copy.splice(pieceIdx, 1);
        return copy;
      }

      if (pieceIdx >= 0) {
        const existing = copy[pieceIdx];
        copy[pieceIdx] = {
          ...existing,
          quantity: extraQty,
          lineTotal: extraQty * existing.sellingPrice
        };
        return copy;
      }

      const cartonLine = copy.find((i) => i.productId === productId && i.unitType === 'Carton');
      if (!cartonLine) return items;

      const piecePrice = cartonLine.pieceSellingPrice ?? Math.round((cartonLine.sellingPrice / (cartonLine.unitsPerPack || 1)) * 100) / 100;
      copy.push({
        productId: cartonLine.productId,
        productName: cartonLine.productName,
        barcodeNumber: cartonLine.barcodeNumber,
        sellingPrice: piecePrice,
        pieceSellingPrice: piecePrice,
        quantity: extraQty,
        lineTotal: extraQty * piecePrice,
        availableStock: cartonLine.availableStock,
        unitType: 'Piece',
        unitsPerPack: 1,
        unitsPerCarton: cartonLine.unitsPerCarton,
        cartonSellingPrice: cartonLine.cartonSellingPrice
      });
      return copy;
    });
  }

  removeCartCard(item: CartLineItem): void {
    this.clearCompletedSaleStateIfAny();
    if (item.unitType === 'Carton') {
      this.cart.update((items) => items.filter((i) => i.productId !== item.productId));
    } else {
      const idx = this.getCartIndex(item);
      if (idx >= 0) this.removeCartItem(idx);
    }
  }

  removeCartItem(index: number): void {
    this.clearCompletedSaleStateIfAny();
    this.cart.update((items) => items.filter((_, i) => i !== index));
  }

  async confirmClearCart(): Promise<void> {
    if (this.cart().length > 0) {
      const confirmed = await this.confirmationService.confirm({
        title: 'تأكيد إفراغ السلة',
        message: 'هل أنت متأكد من رغبتك في تفريغ سلة المبيعات الحالية بالكامل؟',
        confirmText: 'نعم، أفرغ السلة',
        cancelText: 'تراجع',
        variant: 'warning'
      });
      if (!confirmed) return;
    }
    this.clearCart();
  }

  clearCart(): void {
    this.cart.set([]);
    this.discountInput.set('');
    this.currentDraftId.set(null);
    this.currentDraftInvoiceNumber.set(null);
    this.isSaleCompleted.set(false);
    this.lastCompletedInvoiceId.set(null);
    this.lastCompletedInvoiceNumber.set(null);
    this.completedReceipt.set(null);
    this.isPrintingReceipt.set(false);
    this.router.navigate(['/pos'], { replaceUrl: true });
    this.paymentMode.set('Cash');
    this.resetPaymentInputs();
    this.selectedCustomer.set(null);
    this.sessionRestoration.clearActiveDraft();
    this.sessionRestoration.clearTemporaryCart();
    this.toastService.showInfo('تم تفريغ سلة المبيعات');
    this.focusScannerInput();
  }

  private resetPaymentInputs(): void {
    this.splitCashInput.set('');
    this.splitWalletInput.set('');
    this.creditPaidInput.set('');
    this.creditPaymentMethod.set('Cash');
  }

  // Payment Mode & Tender Splitting Controls
  selectPaymentMode(mode: PaymentMode): void {
    this.paymentMode.set(mode);
  }

  setFullCash(): void {
    this.selectPaymentMode('Cash');
  }

  setFullWallet(): void {
    this.selectPaymentMode('ElectronicWallet');
  }

  onDiscountChange(val: string | number): void {
    this.clearCompletedSaleStateIfAny();
    this.discountInput.set(val !== null && val !== undefined ? String(val) : '');
  }

  onSplitCashChange(val: string): void {
    this.splitCashInput.set(val || '');
  }

  onSplitWalletChange(val: string): void {
    this.splitWalletInput.set(val || '');
  }

  onCreditPaidChange(val: string | number): void {
    this.creditPaidInput.set(val !== null && val !== undefined ? String(val) : '');
  }

  selectCreditPaymentMethod(method: 'Cash' | 'ElectronicWallet'): void {
    this.creditPaymentMethod.set(method);
  }

  onCashAmountChange(val: number): void {
    this.paymentMode.set('Split');
    this.splitCashInput.set(val != null && val > 0 ? val.toString() : '');
  }

  onWalletAmountChange(val: number): void {
    this.paymentMode.set('Split');
    this.splitWalletInput.set(val != null && val > 0 ? val.toString() : '');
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
    this.resetPaymentInputs();
    this.paymentMode.set('Credit');
    this.toastService.showSuccess(`تم ربط العميل "${customer.name}" بالفاتورة (آجل)`);
  }

  clearCustomer(): void {
    this.selectedCustomer.set(null);
    this.creditPaidInput.set('');
    this.creditPaymentMethod.set('Cash');
    if (this.paymentMode() === 'Credit') {
      this.paymentMode.set('Cash');
    }
  }

  openAddCustomerModal(): void {
    this.addCustomerModalOpen.set(true);
  }

  closeAddCustomerModal(): void {
    this.addCustomerModalOpen.set(false);
    this.focusScannerInput();
  }

  onCustomerCreated(customer: CustomerDto): void {
    this.selectCustomer({
      id: customer.id,
      name: customer.name,
      phoneNumber: customer.phoneNumber,
      outstandingBalance: customer.outstandingBalance
    });
  }

  // Draft Operations (DEC-04)
  saveDraft(): void {
    if (this.cart().length === 0 || this.isSavingDraft()) return;
    if (this.isDiscountInvalid()) {
      this.toastService.showError('يرجى تصحيح قيمة الخصم قبل حفظ المسودة');
      return;
    }

    this.isSavingDraft.set(true);
    const draftItems = this.buildDraftItemsPayload();
    const draftId = this.currentDraftId();
    const discountAmount = this.discountAmount();

    if (draftId) {
      this.posService.updateDraft(draftId, { customerId: this.selectedCustomer()?.id, items: draftItems, discountAmount }).subscribe({
        next: (updated) => {
          this.isSavingDraft.set(false);
          this.currentDraftInvoiceNumber.set(updated.invoiceNumber);
          this.sessionRestoration.saveSnapshot('/pos', undefined, updated.id);
          this.toastService.showSuccess(`تم تحديث المسودة (${updated.invoiceNumber}) في السيرفر`);
        },
        error: (err) => {
          this.isSavingDraft.set(false);
          this.toastService.showError(err.parsedError?.detail || 'فشل في تحديث المسودة');
        }
      });
    } else {
      this.posService.createDraft({ customerId: this.selectedCustomer()?.id, items: draftItems, discountAmount }).subscribe({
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
    this.isLoadingDraft.set(true);
    this.posService.getDraftById(draftId).subscribe({
      next: (draft) => {
        this.isLoadingDraft.set(false);
        this.currentDraftId.set(draft.id);
        this.currentDraftInvoiceNumber.set(draft.invoiceNumber);

        if (draft.customerId && draft.customerName) {
          this.selectedCustomer.set({
            id: draft.customerId,
            name: draft.customerName,
            phoneNumber: draft.customerPhoneNumber || '',
            outstandingBalance: 0
          });
        } else {
          this.selectedCustomer.set(null);
        }

        const lines: CartLineItem[] = draft.items.map((i) => ({
          productId: i.productId,
          productName: i.productName,
          barcodeNumber: i.barcodeNumber || null,
          sellingPrice: i.sellingPricePerUnit,
          pieceSellingPrice: (i.unitType === 'Carton' && (i.unitsPerPack || 1) > 1)
            ? Math.round((i.sellingPricePerUnit / (i.unitsPerPack || 1)) * 100) / 100
            : i.sellingPricePerUnit,
          quantity: i.quantitySold,
          lineTotal: i.lineTotal,
          availableStock: this.productStockCache.get(i.productId),
          unitType: i.unitType || 'Piece',
          unitsPerPack: i.unitsPerPack || 1
        }));

        this.cart.set(lines);
        this.discountInput.set(draft.discountAmount && draft.discountAmount > 0 ? String(draft.discountAmount) : '');
        for (const item of lines) {
          if (item.availableStock === undefined) {
            this.fetchStockForProduct(item.productId);
          }
        }
        this.resetPaymentInputs();
        if (draft.customerId && draft.customerName) {
          this.selectPaymentMode('Credit');
        } else {
          this.setFullCash();
        }
        this.posMode.set('Invoice');
        this.closeDraftsDrawer();
        this.sessionRestoration.saveSnapshot('/pos', undefined, draft.id);

        const currentUrl = this.router.url;
        if (!currentUrl.includes('/pos/' + draft.id) && !currentUrl.includes('draftId=' + draft.id)) {
          this.router.navigate(['/pos', draft.id], { replaceUrl: true });
        }

        this.toastService.showSuccess('تم استئناف المسودة ' + draft.invoiceNumber);
        this.focusScannerInput();
      },
      error: (err) => {
        this.isLoadingDraft.set(false);
        const detail = err?.parsedError?.detail || 'فشل في تحميل المسودة المحددة';
        this.toastService.showError(detail);
        this.router.navigate(['/pos'], { replaceUrl: true });
      }
    });
  }

  // Complete Sale Checkout
  isCheckoutDisabled(): boolean {
    if (!this.pwaService.isOnline()) {
      return true;
    }
    if (this.cart().length === 0 || this.isCompletingSale() || this.isPrintingReceipt()) {
      return true;
    }
    if (this.isSaleCompleted()) {
      return false;
    }
    if (this.isDiscountInvalid()) {
      return true;
    }
    if (this.paymentMode() === 'Split') {
      return this.isOverpaid() || this.paidAmount() <= 0;
    }
    if (this.paymentMode() === 'Credit') {
      return !this.selectedCustomer() || this.grandTotal() <= 0 || this.isOverpaid();
    }
    return this.grandTotal() <= 0;
  }

  printCurrentReceipt(): void {
    if (this.cart().length === 0) return;

    const receipt: SimpleSalesReceiptDto = {
      storeName: 'يونس للعطور ومستحضرات التجميل',
      invoiceNumber: this.currentDraftInvoiceNumber() || (this.currentDraftId() ? `DFT-${this.currentDraftId()}` : 'فاتورة مبيعات جديدة'),
      dateTimeLocal: this.getCairoNowFormatted(),
      items: this.cart().map((item) => ({
        productName: item.unitType === 'Carton' && (item.unitsPerPack || 1) > 1
          ? `${item.productName} (كرتونة ×${item.unitsPerPack})`
          : item.productName,
        quantity: item.quantity,
        unitSellingPrice: item.sellingPrice
      })),
      totalAmount: this.grandTotal(),
      paidAmount: this.paidAmount(),
      remainingAmount: this.remainingAmount(),
      customerName: this.selectedCustomer()?.name ?? null
    };

    this.completedReceipt.set(receipt);
    this.receiptModalOpen.set(false);
    this.triggerDirectThermalPrint();
  }

  completeCheckout(shouldPrint = false): void {
    if (!this.pwaService.isOnline()) {
      this.toastService.showError('تعذر إتمام عملية البيع: لا يوجد اتصال بالإنترنت. لحماية سلامة المخزون والعمليات المالية، يتطلب إتمام الدفع اتصالاً نشطاً.');
      return;
    }
    if (this.isCheckoutDisabled()) return;

    // Prevent duplicate sale submissions if already completed; print/reprint only if requested
    if (this.isSaleCompleted()) {
      if (!shouldPrint || this.isPrintingReceipt()) {
        return;
      }
      if (this.completedReceipt()) {
        this.triggerDirectThermalPrint();
      } else if (this.lastCompletedInvoiceId()) {
        this.fetchAndPrintReceipt(this.lastCompletedInvoiceId()!);
      }
      return;
    }

    // Build multi-tender payments list strictly according to contract
    const payments: PaymentInput[] = [];

    if (this.paymentMode() === 'Cash') {
      const fullAmount = this.grandTotal();
      if (fullAmount > 0) {
        payments.push({ amount: fullAmount, paymentMethod: 'Cash' });
      }
    } else if (this.paymentMode() === 'ElectronicWallet') {
      const fullAmount = this.grandTotal();
      if (fullAmount > 0) {
        payments.push({ amount: fullAmount, paymentMethod: 'ElectronicWallet' });
      }
    } else if (this.paymentMode() === 'Credit') {
      if (!this.selectedCustomer()) {
        this.toastService.showError('يرجى ربط الفاتورة بعميل لإتمام البيع الآجل');
        return;
      }
      if (this.creditPaidAmount() > 0) {
        payments.push({
          amount: this.creditPaidAmount(),
          paymentMethod: this.creditPaymentMethod()
        });
      }
    } else {
      // Split payment mode: ONLY positive amounts are added!
      if (this.splitCashAmount() > 0) {
        payments.push({ amount: this.splitCashAmount(), paymentMethod: 'Cash' });
      }
      if (this.splitWalletAmount() > 0) {
        payments.push({ amount: this.splitWalletAmount(), paymentMethod: 'ElectronicWallet' });
      }
    }

    this.completingWithPrint.set(shouldPrint);
    const draftItems = this.buildDraftItemsPayload();
    const draftId = this.currentDraftId();
    const discountAmount = this.discountAmount();

    if (draftId) {
      // Update draft items first then complete
      this.posService.updateDraft(draftId, { customerId: this.selectedCustomer()?.id, items: draftItems, discountAmount }).subscribe({
        next: () => this.executeSaleCompletion(draftId, payments, shouldPrint, discountAmount),
        error: (err) => {
          this.completingWithPrint.set(false);
          this.toastService.showError(err.parsedError?.detail || 'فشل في تحديث بيانات البيع');
        }
      });
    } else {
      // Create draft first then complete
      this.posService.createDraft({ customerId: this.selectedCustomer()?.id, items: draftItems, discountAmount }).subscribe({
        next: (created) => {
          this.currentDraftId.set(created.id);
          this.executeSaleCompletion(created.id, payments, shouldPrint, discountAmount);
        },
        error: (err) => {
          this.completingWithPrint.set(false);
          this.toastService.showError(err.parsedError?.detail || 'فشل في تسجيل عملية البيع');
        }
      });
    }
  }

  private executeSaleCompletion(draftId: number, payments: PaymentInput[], shouldPrint: boolean, discountAmount: number): void {
    this.posService.completeSale(draftId, { payments, discountAmount }).subscribe({
      next: (completed) => {
        this.completingWithPrint.set(false);
        this.isSaleCompleted.set(true);
        this.lastCompletedInvoiceId.set(completed.id);
        this.lastCompletedInvoiceNumber.set(completed.invoiceNumber);

        // Draft is completed into an official sales invoice; clear active draft references
        this.currentDraftId.set(null);
        this.currentDraftInvoiceNumber.set(null);
        this.sessionRestoration.clearActiveDraft();
        this.sessionRestoration.clearTemporaryCart();

        // Lightweight success notification without displaying intermediate receipt modal
        this.toastService.showSuccess(`تمت عملية البيع بنجاح (رقم الفاتورة: ${completed.invoiceNumber})`);

        if (shouldPrint) {
          this.fetchAndPrintReceipt(completed.id);
        } else {
          this.focusScannerInput();
        }
      },
      error: (err) => {
        this.completingWithPrint.set(false);
        const detail = err.parsedError?.detail || 'فشل في إتمام عملية البيع وخصم المخزون';
        this.toastService.showError(detail);
      }
    });
  }

  private fetchAndPrintReceipt(invoiceId: number): void {
    // Fetch 9-field simple receipt (DEC-07) and trigger direct thermal printing immediately
    this.posService.getSimpleReceipt(invoiceId).subscribe({
      next: (receipt) => {
        this.completedReceipt.set(receipt);
        this.receiptModalOpen.set(false);
        this.triggerDirectThermalPrint();
      },
      error: () => {
        // Receipt preparation failed after successful sale; do NOT repeat or resubmit the sale
        this.toastService.showError('تعذر جلب بيانات الإيصال للطباعة التلقائية، ولكن تم حفظ الفاتورة بنجاح.');
      }
    });
  }

  async triggerDirectThermalPrint(): Promise<void> {
    if (this.isPrintingReceipt()) {
      return;
    }

    const receiptData = this.completedReceipt();
    const cfg = this.printingConfig.settings();
    if (receiptData && cfg.useDirectPrintAgent) {
      this.isPrintingReceipt.set(true);
      const agentAlive = this.printAgent.isAvailable() || (await this.printAgent.checkHealth(1200));
      if (agentAlive) {
        const res = await this.printAgent.printReceipt(
          cfg.receiptPrinterName,
          cfg.receiptCopies || 1,
          receiptData
        );
        if (res?.success) {
          this.isPrintingReceipt.set(false);
          this.focusScannerInput();
          this.toastService.showSuccess(res.messageAr);
          return;
        }
        if (res && !res.success && res.errorCode !== 'PRINTER_NOT_CONFIGURED') {
          this.isPrintingReceipt.set(false);
          this.focusScannerInput();
          this.toastService.showError(res.messageAr);
          return;
        }
      }
      this.isPrintingReceipt.set(false);
    }

    this.isPrintingReceipt.set(true);
    this.cdr.detectChanges();

    const executePrint = () => {
      try {
        this.printManager.printThermalReceipt('thermal-receipt-isolated-container', () => {
          this.isPrintingReceipt.set(false);
          this.focusScannerInput();
        });
      } catch (err) {
        console.error('Direct receipt printing failed:', err);
        this.isPrintingReceipt.set(false);
        this.focusScannerInput();
      }
    };

    if (typeof document !== 'undefined' && document.getElementById('thermal-receipt-isolated-container')) {
      executePrint();
    } else {
      setTimeout(executePrint, 0);
    }
  }

  private resetPosAfterSale(): void {
    this.cart.set([]);
    this.discountInput.set('');
    this.currentDraftId.set(null);
    this.currentDraftInvoiceNumber.set(null);
    this.paymentMode.set('Cash');
    this.resetPaymentInputs();
    this.selectedCustomer.set(null);
    this.sessionRestoration.clearActiveDraft();
    this.sessionRestoration.clearTemporaryCart();
    this.scannedLookupItem.set(null);
    this.scannerQuery.set('');
    this.productSearchResults.set([]);
    // Return automatically to Price Lookup Mode (Section 6)
    this.posMode.set('PriceLookup');
  }

  startNewSaleTransaction(): void {
    this.resetPosAfterSale();
    this.isSaleCompleted.set(false);
    this.lastCompletedInvoiceId.set(null);
    this.lastCompletedInvoiceNumber.set(null);
    this.receiptModalOpen.set(false);
    this.completedReceipt.set(null);
    this.isPrintingReceipt.set(false);
    this.router.navigate(['/pos'], { replaceUrl: true });
    this.focusScannerInput();
  }

  closeReceiptModal(): void {
    this.receiptModalOpen.set(false);
    // DO NOT navigate away! Never redirect or reload route.
    // DO NOT clear cart or payments!
    this.focusScannerInput();
  }

  getCairoNowFormatted(): string {
    try {
      return new Date().toLocaleString('ar-EG', {
        timeZone: 'Africa/Cairo',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      });
    } catch {
      return new Date().toISOString();
    }
  }

  private setupRouteDraftListener(): void {
    this.routeSubscription = combineLatest([this.route.paramMap, this.route.queryParamMap]).subscribe(
      ([params, queryParams]) => {
        const rawDraftId = params.get('draftId') || queryParams.get('draftId');
        if (rawDraftId) {
          const draftId = Number(rawDraftId);
          if (!isNaN(draftId) && draftId > 0) {
            if (this.currentDraftId() !== draftId) {
              this.resumeDraft(draftId);
            }
          }
        }
      }
    );
  }

  private restoreTemporaryCartIfAny(): boolean {
    const temp = this.sessionRestoration.getTemporaryCart();
    if (temp && Array.isArray(temp.cart) && temp.cart.length > 0) {
      this.posMode.set('Invoice');
      this.cart.set(temp.cart);
      for (const item of temp.cart) {
        if (typeof item.availableStock !== 'number') {
          this.fetchStockForProduct(item.productId);
        }
      }
      if (temp.customer) {
        this.selectedCustomer.set(temp.customer);
        this.paymentMode.set('Credit');
      }
      if (temp.draftId) {
        this.currentDraftId.set(temp.draftId);
      }
      if (temp.draftInvoiceNumber) {
        this.currentDraftInvoiceNumber.set(temp.draftInvoiceNumber);
      }
      if (typeof temp.discountAmount === 'number' && temp.discountAmount > 0) {
        this.discountInput.set(String(temp.discountAmount));
      }
      this.toastService.showInfo('تم استعادة سلة المبيعات تلقائياً بعد التحديث');
      return true;
    }
    return false;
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
