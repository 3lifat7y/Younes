import { Component, inject, input, output, effect, signal, computed, ViewEncapsulation, OnDestroy } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ProductsService } from '../../core/services/products.service';
import { ToastService } from '../../core/services/toast.service';
import { PrintManagerService } from '../../core/services/print-manager.service';
import { PrintingConfigurationService } from '../../core/services/printing-configuration.service';
import { PrintAgentService } from '../../core/services/print-agent.service';
import { BarcodeLabelDto, formatBarcodeImageSrc } from '../../core/models/product.models';
import { ModalComponent } from '../../shared/components/modal/modal.component';
import { ButtonComponent } from '../../shared/components/button/button.component';
import { LoadingSpinnerComponent } from '../../shared/components/loading-spinner/loading-spinner.component';

/**
 * Barcode Thermal Label Print Modal Component
 * Previews and prints adhesive thermal barcode labels formatted for thermal label printers (38x25mm and 50x30mm).
 * Designed for MAXIMUM BARCODE READABILITY:
 * - Product Name, Brand Name, Store Name, and decorative borders are 100% removed.
 * - Displays ONLY: 1) Barcode Image (prominent), 2) Barcode Number, 3) Selling Price.
 * - Supports both:
 *     a) Two-Section Layout: Two identical 38x12.5mm sections stacked vertically.
 *     b) Single-Label Layout: One full 38x25mm label for maximum barcode size.
 *     c) Wide Layout: 50x30mm label for carton boxes.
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

            <!-- White Adhesive Label Mockup: 38mm x 25mm Double Stacked Sections -->
            @if (isDoubleLayout()) {
              <div
                id="thermal-label-preview"
                class="w-64 bg-white text-black rounded-lg shadow-xl border border-gray-300 overflow-hidden text-center flex flex-col justify-between transition-all"
                style="width: 256px; height: 168px; min-height: 168px; padding: 0;"
              >
                <!-- Top Half (38mm x 12.5mm) -->
                <div class="label-preview-half flex-1 flex flex-col justify-between px-2 py-1 overflow-hidden">
                  <div class="w-full px-3 flex items-center justify-between gap-1 text-[7.5px] font-bold text-black leading-none">
                    <span class="truncate">يونس للعطور ومستحضرات التجميل</span>
                    <span class="font-mono shrink-0 text-[8.5px]">{{ labelData()?.barcodeNumber }}</span>
                  </div>
                  <div class="my-0.5 w-full flex-1 flex items-center justify-center overflow-hidden">
                    @if (labelData()?.barcodeImageBase64) {
                      <img
                        [src]="formatBarcodeSrc(labelData()?.barcodeImageBase64)"
                        alt="Barcode"
                        class="h-10 w-full object-fill filter contrast-150"
                      />
                    }
                  </div>
                  <div class="w-full px-3 flex items-center justify-between gap-1 text-[9.5px] font-bold text-black leading-none">
                    <span class="truncate text-right">{{ labelData()?.productName }}</span>
                    <span class="shrink-0 font-extrabold">{{ labelData()?.sellingPrice | number: '1.0-2' }} ج.م</span>
                  </div>
                </div>

                <!-- Subtle Dividing Guide Line -->
                <div class="w-[90%] border-b border-dashed border-gray-400 mx-auto"></div>

                <!-- Bottom Half (38mm x 12.5mm) - Identical Duplicate -->
                <div class="label-preview-half flex-1 flex flex-col justify-between px-2 py-1 overflow-hidden">
                  <div class="w-full px-3 flex items-center justify-between gap-1 text-[7.5px] font-bold text-black leading-none">
                    <span class="truncate">يونس للعطور ومستحضرات التجميل</span>
                    <span class="font-mono shrink-0 text-[8.5px]">{{ labelData()?.barcodeNumber }}</span>
                  </div>
                  <div class="my-0.5 w-full flex-1 flex items-center justify-center overflow-hidden">
                    @if (labelData()?.barcodeImageBase64) {
                      <img
                        [src]="formatBarcodeSrc(labelData()?.barcodeImageBase64)"
                        alt="Barcode"
                        class="h-10 w-full object-fill filter contrast-150"
                      />
                    }
                  </div>
                  <div class="w-full px-3 flex items-center justify-between gap-1 text-[9.5px] font-bold text-black leading-none">
                    <span class="truncate text-right">{{ labelData()?.productName }}</span>
                    <span class="shrink-0 font-extrabold">{{ labelData()?.sellingPrice | number: '1.0-2' }} ج.م</span>
                  </div>
                </div>
              </div>
            } @else if (isSingleLayout()) {
              <!-- Single 38x25mm Label Mockup -->
              <div
                id="thermal-label-preview"
                class="w-64 bg-white text-black rounded-lg shadow-xl border border-gray-300 overflow-hidden flex flex-col justify-between p-2 transition-all"
                style="width: 256px; height: 168px; min-height: 168px;"
              >
                <div class="w-full px-3 flex items-center justify-between gap-1 text-[9.5px] font-bold text-black leading-none">
                  <span class="truncate">يونس للعطور ومستحضرات التجميل</span>
                  <span class="font-mono shrink-0 text-[11px]">{{ labelData()?.barcodeNumber }}</span>
                </div>
                <div class="w-full flex-1 flex items-center justify-center overflow-hidden my-1">
                  @if (labelData()?.barcodeImageBase64) {
                    <img
                      [src]="formatBarcodeSrc(labelData()?.barcodeImageBase64)"
                      alt="Barcode"
                      class="h-24 w-full object-fill filter contrast-150"
                    />
                  }
                </div>
                <div class="w-full px-3 flex items-center justify-between gap-2 text-xs font-bold text-black leading-none">
                  <span class="truncate text-right">{{ labelData()?.productName }}</span>
                  <span class="shrink-0 font-extrabold">{{ labelData()?.sellingPrice | number: '1.0-2' }} ج.م</span>
                </div>
              </div>
            } @else {
              <!-- Wide 50x30 Roll Mockup -->
              <div
                id="thermal-label-preview"
                class="w-64 p-3 bg-white text-black rounded-lg shadow-xl border border-gray-300 flex flex-col justify-between transition-all"
                style="width: 280px; min-height: 160px;"
              >
                <div class="w-full px-3 flex items-center justify-between gap-1 text-[10px] font-bold text-black leading-none">
                  <span class="truncate">يونس للعطور ومستحضرات التجميل</span>
                  <span class="font-mono shrink-0 text-xs">{{ labelData()?.barcodeNumber }}</span>
                </div>
                <div class="my-1.5 w-full flex-1 flex items-center justify-center">
                  @if (labelData()?.barcodeImageBase64) {
                    <img
                      [src]="formatBarcodeSrc(labelData()?.barcodeImageBase64)"
                      alt="Code 128 Barcode"
                      class="h-20 w-full object-fill filter contrast-150"
                    />
                  }
                </div>
                <div class="w-full px-3 flex items-center justify-between gap-2 text-[13px] font-bold text-black leading-none">
                  <span class="truncate text-right">{{ labelData()?.productName }}</span>
                  <span class="shrink-0 font-extrabold">{{ labelData()?.sellingPrice | number: '1.0-2' }} ج.م</span>
                </div>
              </div>
            }

            <!-- Design Note Box -->
            <div class="mt-3 p-2.5 rounded-lg bg-[#30213D] border border-[#453157] text-[11px] text-[#D99B32] text-center w-full">
              ℹ️ <strong>التصميم الموحد للملصق:</strong> اسم المحل (يونس) ورقم الباركود في الأعلى، الباركود بعرض الملصق، واسم المنتج والسعر في الأسفل.
            </div>
          </div>

          <!-- Print Configuration -->
          <div class="space-y-4">
            <!-- Copy Count Selector -->
            <div>
              <label class="block text-xs font-medium text-[#B9AFC2] mb-1.5">
                عدد النسخ المطلوبة للطباعة (ملصق فعلي):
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

            <!-- Thermal Roll Size / Layout Selector -->
            <div>
              <label class="block text-xs font-medium text-[#B9AFC2] mb-1.5">
                نمط ومقاس ملصق الباركود:
              </label>
              <select
                [(ngModel)]="selectedRollSize"
                class="w-full rounded-lg bg-[#1C1426] border border-[#453157] text-[#F4EFF8] px-3.5 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#F2BE45]"
              >
                <option value="38x25-double">38×25 مم (ملصقان مدمجان - 12.5 مم لكل قسم) [المعتمد للطابعة]</option>
                <option value="38x25-single">38×25 مم (ملصق فردي كامل - باركود كبير جداً)</option>
                <option value="50x30">50×30 مم (ملصق عريض للعلب الكرتونية)</option>
              </select>
            </div>
          </div>

          <!-- Real-Time Progress Banner -->
          @if (isPrinting()) {
            <div class="p-3.5 rounded-xl bg-[#30213D] border border-[#F2BE45]/40 flex items-center justify-between gap-3 text-xs" dir="rtl">
              <div class="flex items-center gap-2.5">
                <span class="inline-block w-4 h-4 border-2 border-[#F2BE45] border-t-transparent rounded-full animate-spin shrink-0"></span>
                <span class="text-[#F4EFF8] font-semibold">
                  {{ printStageMessage() || 'جاري فتح نافذة الطباعة...' }}
                </span>
              </div>
              <button
                type="button"
                id="btn-cancel-barcode-printing"
                (click)="cancelPrinting()"
                class="px-3 py-1.5 rounded-lg bg-[#EF4444] hover:bg-[#DC2626] text-white text-xs font-bold transition-all shadow cursor-pointer shrink-0"
              >
                إلغاء الطباعة
              </button>
            </div>
          }
        </div>
      }

      <div modal-footer class="flex items-center justify-between w-full">
        <div>
          <button
            type="button"
            id="manual-barcode-browser-print-btn"
            (click)="manualBrowserPrint()"
            title="طباعة ملصقات الباركود عبر المتصفح"
            class="px-3 py-2 rounded-xl text-[11px] font-semibold text-[#B9AFC2] hover:text-white bg-[#30213D] hover:bg-[#453157] transition-all border border-[#453157] cursor-pointer"
          >
            طباعة عبر المتصفح
          </button>
        </div>

        <div class="flex items-center gap-3">
          <app-button
            variant="secondary"
            size="md"
            (btnClick)="onClose()"
          >
            إلغاء
          </app-button>

          <app-button
            variant="print"
            size="md"
            [disabled]="isLoading() || !!error() || !labelData() || isPrinting()"
            (btnClick)="printLabels()"
          >
            <div class="flex items-center gap-2">
              @if (isPrinting()) {
                <span class="inline-block w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                <span>جاري فتح نافذة الطباعة...</span>
              } @else {
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4H7v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"/></svg>
                <span>
                  {{ 'طباعة الملصقات (' + copies() + ' ملصق)' }}
                </span>
              }
            </div>
          </app-button>
        </div>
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
        @for (i of copiesArray(); track i; let last = $last) {
          @if (isDoubleLayout()) {
            <!-- Physical 38mm x 25mm label with TWO stacked 38mm x 12.5mm sections -->
            <div class="thermal-label-page" [class.page-break]="!last">
              <!-- Top Half (38mm x 12.5mm) -->
              <div class="label-half top-half">
                <div class="label-top-row">
                  <span class="label-store-name">يونس للعطور ومستحضرات التجميل</span>
                  <span class="label-barcode-num">{{ labelData()?.barcodeNumber }}</span>
                </div>
                <div class="label-print-barcode-box">
                  @if (labelData()?.barcodeImageBase64) {
                    <img
                      [src]="formatBarcodeSrc(labelData()?.barcodeImageBase64)"
                      alt="Barcode"
                      class="label-print-barcode-img"
                    />
                  }
                </div>
                <div class="label-bottom-row">
                  <span class="label-product-name">{{ labelData()?.productName }}</span>
                  <span class="label-price-val">{{ labelData()?.sellingPrice | number: '1.0-2' }} ج.م</span>
                </div>
              </div>

              <!-- Thin Dividing Line between the two halves -->
              <div class="label-divider"></div>

              <!-- Bottom Half (38mm x 12.5mm) - Identical Duplicate -->
              <div class="label-half bottom-half">
                <div class="label-top-row">
                  <span class="label-store-name">يونس للعطور ومستحضرات التجميل</span>
                  <span class="label-barcode-num">{{ labelData()?.barcodeNumber }}</span>
                </div>
                <div class="label-print-barcode-box">
                  @if (labelData()?.barcodeImageBase64) {
                    <img
                      [src]="formatBarcodeSrc(labelData()?.barcodeImageBase64)"
                      alt="Barcode"
                      class="label-print-barcode-img"
                    />
                  }
                </div>
                <div class="label-bottom-row">
                  <span class="label-product-name">{{ labelData()?.productName }}</span>
                  <span class="label-price-val">{{ labelData()?.sellingPrice | number: '1.0-2' }} ج.م</span>
                </div>
              </div>
            </div>
          } @else if (isSingleLayout()) {
            <!-- Physical 38mm x 25mm label with ONE full-size section -->
            <div class="thermal-label-page label-single" [class.page-break]="!last">
              <div class="label-top-row">
                <span class="label-store-name">يونس للعطور ومستحضرات التجميل</span>
                <span class="label-barcode-num">{{ labelData()?.barcodeNumber }}</span>
              </div>
              <div class="label-print-barcode-box">
                @if (labelData()?.barcodeImageBase64) {
                  <img
                    [src]="formatBarcodeSrc(labelData()?.barcodeImageBase64)"
                    alt="Barcode"
                    class="label-print-barcode-img"
                  />
                }
              </div>
              <div class="label-bottom-row">
                <span class="label-product-name">{{ labelData()?.productName }}</span>
                <span class="label-price-val">{{ labelData()?.sellingPrice | number: '1.0-2' }} ج.م</span>
              </div>
            </div>
          } @else {
            <!-- 50x30 Wide Roll Layout -->
            <div class="thermal-label-page label-wide" [class.page-break]="!last">
              <div class="label-top-row">
                <span class="label-store-name">يونس للعطور ومستحضرات التجميل</span>
                <span class="label-barcode-num">{{ labelData()?.barcodeNumber }}</span>
              </div>
              <div class="label-print-barcode-box">
                @if (labelData()?.barcodeImageBase64) {
                  <img
                    [src]="formatBarcodeSrc(labelData()?.barcodeImageBase64)"
                    alt="Barcode"
                    class="label-print-barcode-img"
                  />
                }
              </div>
              <div class="label-bottom-row">
                <span class="label-product-name">{{ labelData()?.productName }}</span>
                <span class="label-price-val">{{ labelData()?.sellingPrice | number: '1.0-2' }} ج.م</span>
              </div>
            </div>
          }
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

      body.printing-barcode-labels #barcode-isolated-print-container {
        display: block !important;
        position: static !important;
        width: 100% !important;
        margin: 0 !important;
        padding: 0 !important;
        background: #ffffff !important;
        font-size: 0 !important;
        line-height: 0 !important;
      }

      /* 38mm x 25mm Double Stacked Layout */
      .print-roll-38x25 .thermal-label-page,
      .print-roll-38x25-double .thermal-label-page {
        width: 38mm !important;
        height: 25mm !important;
        max-width: 38mm !important;
        max-height: 25mm !important;
        padding: 0 !important;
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
        break-inside: avoid !important;
        page-break-inside: avoid !important;
      }

      .print-roll-38x25 .label-half,
      .print-roll-38x25-double .label-half {
        width: 38mm !important;
        height: 12.2mm !important;
        max-height: 12.2mm !important;
        box-sizing: border-box !important;
        padding: 0.4mm 1.2mm !important;
        display: flex !important;
        flex-direction: column !important;
        justify-content: space-between !important;
        align-items: stretch !important;
        overflow: hidden !important;
      }

      .print-roll-38x25 .label-divider,
      .print-roll-38x25-double .label-divider {
        width: 90% !important;
        height: 0 !important;
        border-bottom: 0.3pt dashed #777777 !important;
        margin: 0 auto !important;
        box-sizing: border-box !important;
      }

      .print-roll-38x25 .label-top-row,
      .print-roll-38x25-double .label-top-row {
        width: 100% !important;
        padding: 0 2.5mm !important;
        box-sizing: border-box !important;
        display: flex !important;
        align-items: center !important;
        justify-content: space-between !important;
        gap: 1mm !important;
        font-size: 4.3pt !important;
        font-weight: 800 !important;
        color: #000000 !important;
        line-height: 1 !important;
      }

      .print-roll-38x25 .label-store-name,
      .print-roll-38x25-double .label-store-name {
        overflow: hidden !important;
        text-overflow: ellipsis !important;
        white-space: nowrap !important;
      }

      .print-roll-38x25 .label-barcode-num,
      .print-roll-38x25-double .label-barcode-num {
        font-family: monospace, 'Courier New', Courier !important;
        font-size: 5pt !important;
        font-weight: 800 !important;
        flex-shrink: 0 !important;
      }

      .print-roll-38x25 .label-print-barcode-box,
      .print-roll-38x25-double .label-print-barcode-box {
        width: 100% !important;
        height: 6.2mm !important;
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
        margin: 0 !important;
        overflow: hidden !important;
      }

      .print-roll-38x25 .label-print-barcode-img,
      .print-roll-38x25-double .label-print-barcode-img {
        width: 35.5mm !important;
        height: 6.2mm !important;
        object-fit: fill !important;
        image-rendering: -webkit-optimize-contrast !important;
        image-rendering: crisp-edges !important;
        image-rendering: pixelated !important;
        filter: contrast(200%) !important;
      }

      .print-roll-38x25 .label-bottom-row,
      .print-roll-38x25-double .label-bottom-row {
        width: 100% !important;
        padding: 0 2.5mm !important;
        box-sizing: border-box !important;
        display: flex !important;
        align-items: center !important;
        justify-content: space-between !important;
        gap: 1.5mm !important;
        font-family: 'IBM Plex Sans Arabic', -apple-system, sans-serif !important;
        font-size: 5.6pt !important;
        font-weight: 700 !important;
        color: #000000 !important;
        line-height: 1.05 !important;
      }

      .print-roll-38x25 .label-product-name,
      .print-roll-38x25-double .label-product-name {
        overflow: hidden !important;
        text-overflow: ellipsis !important;
        white-space: nowrap !important;
        text-align: right !important;
      }

      .print-roll-38x25 .label-price-val,
      .print-roll-38x25-double .label-price-val {
        flex-shrink: 0 !important;
        font-weight: 900 !important;
      }

      /* 38mm x 25mm Single Label Layout */
      .print-roll-38x25-single .thermal-label-page {
        width: 38mm !important;
        height: 25mm !important;
        max-width: 38mm !important;
        max-height: 25mm !important;
        padding: 1mm 1.5mm !important;
        box-sizing: border-box !important;
        margin: 0 auto !important;
        display: flex !important;
        flex-direction: column !important;
        justify-content: space-between !important;
        align-items: stretch !important;
        background: #ffffff !important;
        color: #000000 !important;
        overflow: hidden !important;
        break-inside: avoid !important;
        page-break-inside: avoid !important;
      }

      .print-roll-38x25-single .label-top-row {
        width: 100% !important;
        padding: 0 3mm !important;
        box-sizing: border-box !important;
        display: flex !important;
        align-items: center !important;
        justify-content: space-between !important;
        font-size: 6.8pt !important;
        font-weight: 800 !important;
        color: #000000 !important;
        line-height: 1 !important;
      }

      .print-roll-38x25-single .label-barcode-num {
        font-family: monospace, 'Courier New', Courier !important;
        font-size: 7pt !important;
      }

      .print-roll-38x25-single .label-print-barcode-box {
        width: 100% !important;
        height: 14.5mm !important;
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
        margin: 0 !important;
        overflow: hidden !important;
      }

      .print-roll-38x25-single .label-print-barcode-img {
        width: 35mm !important;
        height: 14.5mm !important;
        object-fit: fill !important;
        image-rendering: -webkit-optimize-contrast !important;
        image-rendering: crisp-edges !important;
        image-rendering: pixelated !important;
        filter: contrast(200%) !important;
      }

      .print-roll-38x25-single .label-bottom-row {
        width: 100% !important;
        padding: 0 3mm !important;
        box-sizing: border-box !important;
        display: flex !important;
        align-items: center !important;
        justify-content: space-between !important;
        gap: 2mm !important;
        font-family: 'IBM Plex Sans Arabic', -apple-system, sans-serif !important;
        font-size: 6.5pt !important;
        font-weight: 700 !important;
        color: #000000 !important;
        line-height: 1.05 !important;
      }

      .print-roll-38x25-single .label-product-name {
        overflow: hidden !important;
        text-overflow: ellipsis !important;
        white-space: nowrap !important;
        text-align: right !important;
      }

      .print-roll-38x25-single .label-price-val {
        flex-shrink: 0 !important;
        font-weight: 900 !important;
      }

      /* 50mm x 30mm Wide Roll Layout */
      .print-roll-50x30 .thermal-label-page {
        width: 50mm !important;
        height: 29.5mm !important;
        max-width: 50mm !important;
        max-height: 29.5mm !important;
        padding: 1.2mm 2mm !important;
        box-sizing: border-box !important;
        margin: 0 auto !important;
        display: flex !important;
        flex-direction: column !important;
        justify-content: space-between !important;
        align-items: stretch !important;
        background: #ffffff !important;
        color: #000000 !important;
        overflow: hidden !important;
        break-inside: avoid !important;
        page-break-inside: avoid !important;
      }

      .print-roll-50x30 .label-top-row {
        width: 100% !important;
        padding: 0 4mm !important;
        box-sizing: border-box !important;
        display: flex !important;
        align-items: center !important;
        justify-content: space-between !important;
        font-size: 7.5pt !important;
        font-weight: 800 !important;
        color: #000000 !important;
        line-height: 1 !important;
      }

      .print-roll-50x30 .label-barcode-num {
        font-family: monospace, 'Courier New', Courier !important;
        font-size: 8pt !important;
      }

      .print-roll-50x30 .label-print-barcode-box {
        width: 100% !important;
        height: 17mm !important;
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
        margin: 0 !important;
        overflow: hidden !important;
      }

      .print-roll-50x30 .label-print-barcode-img {
        width: 46mm !important;
        height: 17mm !important;
        object-fit: fill !important;
        image-rendering: -webkit-optimize-contrast !important;
        image-rendering: crisp-edges !important;
        image-rendering: pixelated !important;
        filter: contrast(200%) !important;
      }

      .print-roll-50x30 .label-bottom-row {
        width: 100% !important;
        padding: 0 4mm !important;
        box-sizing: border-box !important;
        display: flex !important;
        align-items: center !important;
        justify-content: space-between !important;
        gap: 2mm !important;
        font-size: 7.2pt !important;
        font-weight: 700 !important;
        color: #000000 !important;
        line-height: 1.05 !important;
      }

      .print-roll-50x30 .label-product-name {
        overflow: hidden !important;
        text-overflow: ellipsis !important;
        white-space: nowrap !important;
        text-align: right !important;
      }

      .print-roll-50x30 .label-price-val {
        flex-shrink: 0 !important;
        font-weight: 900 !important;
      }

      /* Clean page breaks between consecutive sticker pages */
      .page-break {
        page-break-after: always !important;
        break-after: page !important;
      }

      .thermal-label-page:last-child {
        page-break-after: avoid !important;
        break-after: avoid !important;
      }
    }
  `]
})
export class BarcodeLabelPrintModalComponent implements OnDestroy {
  private readonly productsService = inject(ProductsService);
  private readonly toast = inject(ToastService);
  private readonly printManager = inject(PrintManagerService);
  private readonly printingConfig = inject(PrintingConfigurationService);
  private readonly printAgent = inject(PrintAgentService);

  readonly isOpen = input<boolean>(false);
  readonly productId = input<number | null>(null);

  readonly closed = output<void>();

  readonly labelData = signal<BarcodeLabelDto | null>(null);
  readonly isLoading = signal<boolean>(false);
  readonly error = signal<string | null>(null);

  readonly copies = signal<number>(10);
  readonly isPrinting = signal<boolean>(false);
  readonly printStageMessage = signal<string>('');
  selectedRollSize: string = '38x25-double';

  constructor() {
    effect(() => {
      const open = this.isOpen();
      const id = this.productId();

      if (open && id) {
        const cfg = this.printingConfig.settings();
        this.copies.set(Math.max(1, Math.min(100, cfg.barcodeCopies || 10)));
        this.selectedRollSize = cfg.barcodeRollSize || '38x25-double';
        this.fetchLabelData(id);
      } else {
        this.labelData.set(null);
        this.error.set(null);
      }
    });
  }

  ngOnDestroy(): void {
    this.isPrinting.set(false);
  }

  isDoubleLayout(): boolean {
    return this.selectedRollSize === '38x25' || this.selectedRollSize === '38x25-double';
  }

  isSingleLayout(): boolean {
    return this.selectedRollSize === '38x25-single';
  }

  formatBarcodeSrc(raw: string | null | undefined): string {
    return formatBarcodeImageSrc(raw);
  }

  readonly copiesArray = computed(() => {
    const count = Math.max(1, Math.min(100, this.copies() || 1));
    return Array.from({ length: count }, (_, i) => i);
  });

  getCopiesArray(): number[] {
    return this.copiesArray();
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

  cancelPrinting(): void {
    this.printManager.cancelActivePrint();
    this.isPrinting.set(false);
    this.printStageMessage.set('');
    this.toast.showWarning('تم إلغاء عملية الطباعة');
  }

  onClose(): void {
    if (this.isPrinting()) {
      this.cancelPrinting();
    }
    this.closed.emit();
  }

  async printLabels(): Promise<void> {
    if (this.isPrinting()) return;

    const data = this.labelData();
    if (!data) return;

    const count = this.copies();
    this.isPrinting.set(true);
    this.printStageMessage.set(`جاري تجهيز ${count} ملصق للطباعة...`);

    const cfg = this.printingConfig.settings();
    if (cfg.useDirectPrintAgent) {
      const agentAlive = this.printAgent.isAvailable() || (await this.printAgent.checkHealth(1200));
      if (agentAlive) {
        const res = await this.printAgent.printBarcode(
          cfg.barcodePrinterName,
          this.selectedRollSize,
          count,
          data.barcodeNumber,
          data.sellingPrice,
          data.barcodeImageBase64,
          data.productName,
          'يونس للعطور ومستحضرات التجميل'
        );
        if (res?.success) {
          this.isPrinting.set(false);
          this.printStageMessage.set('');
          this.toast.showSuccess(res.messageAr);
          return;
        }
        if (res && !res.success && res.errorCode !== 'PRINTER_NOT_CONFIGURED') {
          this.isPrinting.set(false);
          this.printStageMessage.set('');
          this.toast.showError(res.messageAr);
          return;
        }
      }
    }

    const executePrint = () => {
      this.printManager.printBarcodeLabels(this.selectedRollSize, () => {
        this.isPrinting.set(false);
        this.printStageMessage.set('');
      });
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

  manualBrowserPrint(): void {
    this.printLabels();
  }
}
