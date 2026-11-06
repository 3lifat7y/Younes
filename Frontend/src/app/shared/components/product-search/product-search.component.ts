import {
  Component,
  Input,
  Output,
  EventEmitter,
  OnInit,
  OnDestroy,
  ElementRef,
  ViewChild,
  HostListener,
  inject,
  signal
} from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subject, Subscription, Observable, debounceTime, distinctUntilChanged, switchMap, of, catchError, map } from 'rxjs';
import { ProductsService } from '../../../core/services/products.service';
import { BarcodeScannerService } from '../../../core/services/barcode-scanner.service';
import { ToastService } from '../../../core/services/toast.service';
import { ProductDto } from '../../../core/models/product.models';
import { BarcodeLookupDto } from '../../../core/models/pos.models';

/**
 * Convert BarcodeLookupDto to standard ProductDto
 */
export function barcodeLookupToProductDto(lookup: BarcodeLookupDto): ProductDto {
  return {
    id: lookup.productId,
    name: lookup.productName,
    categoryId: lookup.categoryId,
    categoryName: lookup.categoryName,
    supplierId: lookup.supplierId,
    supplierName: lookup.supplierName,
    sellingPrice: lookup.sellingPrice,
    defaultPurchasePrice: lookup.defaultPurchasePrice,
    barcodeNumber: lookup.barcodeNumber,
    createdAtUtc: new Date().toISOString(),
    lastModifiedAtUtc: null
  };
}

/**
 * Unified Product Search & Barcode Scanning Component
 * Provides seamless, high-speed product selection via:
 * 1. Hardware/CCD laser barcode scanning with keyboard-wedge emulation.
 * 2. Debounced real-time autocomplete product name search (partial & exact).
 * 3. Keyboard navigation (Up/Down/Enter/Escape).
 * 4. Automatic consecutive scanning without requiring manual mouse clicks.
 * 5. Strict rejection of unknown barcodes (never creates products automatically).
 */
@Component({
  selector: 'app-product-search',
  standalone: true,
  imports: [CommonModule, FormsModule, DecimalPipe],
  template: `
    <div class="relative w-full select-none" dir="rtl" #containerRef>
      <!-- Unified Input Container -->
      <div
        class="relative flex items-center w-full rounded-xl bg-[#30213D] border transition-all duration-200 shadow-sm"
        [ngClass]="{
          'border-[#F2BE45] ring-2 ring-[#F2BE45]/30': isFocused() || isOpen(),
          'border-[#EF4444] ring-2 ring-[#EF4444]/30': unknownBarcodeError(),
          'border-[#453157] hover:border-[#F2BE45]/60': !isFocused() && !isOpen() && !unknownBarcodeError()
        }"
      >
        <!-- Barcode / Search Leading Icon -->
        <div class="pr-3.5 pl-2 flex items-center justify-center pointer-events-none text-[#F2BE45] flex-shrink-0">
          @if (isLoading()) {
            <svg class="animate-spin w-4 h-4 text-[#F2BE45]" fill="none" viewBox="0 0 24 24">
              <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
              <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
          } @else {
            <span class="text-sm font-mono tracking-tighter" title="امسح الباركود أو ابحث بالاسم">|||||</span>
          }
        </div>

        <!-- Text / Barcode Input -->
        <input
          #searchInput
          type="text"
          [value]="searchQuery()"
          (input)="onInputChange($event)"
          (keydown)="onKeydown($event)"
          (focus)="onInputFocus()"
          (blur)="onInputBlur()"
          [placeholder]="placeholder"
          [disabled]="disabled"
          class="w-full bg-transparent text-[#F4EFF8] placeholder-[#8E829B] py-2.5 px-1 text-xs sm:text-sm focus:outline-none font-['Cairo',sans-serif]"
          [ngClass]="{ 'font-mono': isNumericQuery() }"
          autocomplete="off"
          spellcheck="false"
        />

        <!-- Scanner Active Indicator Badge (Desktop) -->
        <div class="hidden sm:flex items-center px-2 pointer-events-none flex-shrink-0">
          <span class="text-[10px] px-2 py-0.5 rounded bg-[#1C1426] border border-[#453157] text-[#D99B32] font-mono flex items-center gap-1">
            <span class="w-1.5 h-1.5 rounded-full bg-[#22C55E] animate-pulse"></span>
            <span>الماسح متصل</span>
          </span>
        </div>

        <!-- Clear Button -->
        @if (searchQuery().length > 0) {
          <button
            type="button"
            (click)="clearSearch()"
            class="px-2.5 py-1 text-[#B9AFC2] hover:text-[#EF4444] transition-colors focus:outline-none flex-shrink-0 cursor-pointer"
            title="مسح البحث"
            aria-label="مسح البحث"
          >
            ✕
          </button>
        }
      </div>

      <!-- Unknown Barcode Error Notification Banner -->
      @if (unknownBarcodeError(); as errCode) {
        <div class="absolute top-full right-0 left-0 mt-1.5 p-2.5 rounded-xl bg-[#7F1D1D]/90 border border-[#EF4444] text-xs text-[#FCA5A5] shadow-xl z-50 flex items-center justify-between animate-fade-in">
          <div class="flex items-center gap-2">
            <span class="text-base">⚠️</span>
            <span>الباركود <strong class="font-mono text-white">[{{ errCode }}]</strong> غير مسجل في النظام.</span>
          </div>
          <button
            type="button"
            (click)="unknownBarcodeError.set(null)"
            class="text-[11px] text-white/80 hover:text-white px-2 py-0.5 rounded bg-black/20"
          >
            إغلاق
          </button>
        </div>
      }

      <!-- Autocomplete Results Dropdown -->
      @if (isOpen() && !unknownBarcodeError()) {
        <div
          class="absolute top-full right-0 left-0 mt-1.5 bg-[#1C1426] border border-[#F2BE45]/50 rounded-xl shadow-2xl z-50 overflow-hidden max-h-72 flex flex-col animate-fade-in"
        >
          <!-- Results Header -->
          <div class="px-3 py-1.5 bg-[#171020] border-b border-[#453157] flex items-center justify-between text-[11px] text-[#B9AFC2] flex-shrink-0">
            <span>نتائج البحث ({{ searchResults().length }} صنف)</span>
            <span class="text-[10px] text-[#8E829B]">استخدم [↑ / ↓] للتنقل و [Enter] للاختيار</span>
          </div>

          <!-- Results List -->
          @if (searchResults().length > 0) {
            <div class="overflow-y-auto divide-y divide-[#453157]/40 flex-1 hide-scrollbar">
              @for (item of searchResults(); track item.id; let idx = $index) {
                <div
                  (click)="selectProduct(item)"
                  (mouseenter)="activeIndex.set(idx)"
                  class="p-2.5 flex items-center justify-between transition-colors cursor-pointer"
                  [ngClass]="{
                    'bg-[#30213D] border-r-4 border-[#F2BE45] text-[#F4EFF8]': activeIndex() === idx,
                    'hover:bg-[#30213D]/70 text-[#E5DEEC]': activeIndex() !== idx
                  }"
                >
                  <!-- Product Identity Info -->
                  <div class="flex flex-col gap-0.5 overflow-hidden pr-1">
                    <div class="flex items-center gap-2">
                      <span class="font-bold text-xs sm:text-sm truncate">{{ item.name }}</span>
                      @if (item.barcodeNumber) {
                        <span class="text-[10px] font-mono px-1.5 py-0.2 rounded bg-[#1C1426] border border-[#F2BE45]/40 text-[#F2BE45] flex-shrink-0">
                          {{ item.barcodeNumber }}
                        </span>
                      }
                    </div>
                    <div class="flex items-center gap-2 text-[10px] text-[#B9AFC2]">
                      @if (item.categoryName) {
                        <span>التصنيف: <strong class="text-[#D99B32]">{{ item.categoryName }}</strong></span>
                      }
                      @if (item.supplierName) {
                        <span>• المورد: <strong>{{ item.supplierName }}</strong></span>
                      }
                    </div>
                  </div>

                  <!-- Price Display -->
                  <div class="text-left flex-shrink-0 pl-1">
                    @if (priceType === 'purchase') {
                      <div class="text-xs font-mono font-bold text-[#D99B32]">
                        {{ item.defaultPurchasePrice | number:'1.2-2' }} <span class="text-[10px]">ج.م</span>
                      </div>
                      <span class="text-[9px] text-[#8E829B]">سعر الشراء</span>
                    } @else if (priceType === 'selling') {
                      <div class="text-xs sm:text-sm font-mono font-black text-[#F2BE45]">
                        {{ item.sellingPrice | number:'1.2-2' }} <span class="text-[10px] font-normal">ج.م</span>
                      </div>
                      <span class="text-[9px] text-[#8E829B]">سعر البيع</span>
                    }
                  </div>
                </div>
              }
            </div>
          } @else if (!isLoading() && hasSearched()) {
            <!-- Empty Results State -->
            <div class="p-6 text-center space-y-1.5 text-xs text-[#B9AFC2]">
              <span class="text-2xl block mb-1">🏷️</span>
              <p class="font-bold text-[#F4EFF8]">لم يتم العثور على أي عطر يطابق "{{ searchQuery() }}"</p>
              <p class="text-[11px] text-[#8E829B]">
                تأكد من كتابة اسم الصنف أو مسح رمز الباركود المعتمد بشكل صحيح.
              </p>
            </div>
          }
        </div>
      }
    </div>
  `,
  styles: [`
    :host {
      display: block;
      width: 100%;
    }
  `]
})
export class ProductSearchComponent implements OnInit, OnDestroy {
  @Input() placeholder: string = 'امسح باركود العطر أو اكتب اسمه للبحث والإضافة الفورية...';
  @Input() autoClearOnSelect: boolean = true;
  @Input() priceType: 'selling' | 'purchase' | 'none' = 'selling';
  @Input() enableGlobalScanner: boolean = true;
  @Input() playAudioFeedback: boolean = true;
  @Input() autofocus: boolean = false;
  @Input() disabled: boolean = false;

  @Output() productSelect = new EventEmitter<ProductDto>();
  @Output() unknownBarcode = new EventEmitter<string>();
  @Output() searchQueryChange = new EventEmitter<string>();
  @Output() searchCleared = new EventEmitter<void>();

  @ViewChild('searchInput') searchInputRef?: ElementRef<HTMLInputElement>;
  @ViewChild('containerRef') containerRef?: ElementRef<HTMLDivElement>;

  private readonly productsService = inject(ProductsService, { optional: true });
  private readonly barcodeScannerService = inject(BarcodeScannerService, { optional: true });
  private readonly toastService = inject(ToastService, { optional: true });

  readonly searchQuery = signal<string>('');
  readonly searchResults = signal<ProductDto[]>([]);
  readonly isLoading = signal<boolean>(false);
  readonly isOpen = signal<boolean>(false);
  readonly isFocused = signal<boolean>(false);
  readonly activeIndex = signal<number>(-1);
  readonly hasSearched = signal<boolean>(false);
  readonly unknownBarcodeError = signal<string | null>(null);

  private readonly searchSubject = new Subject<string>();
  private searchSubscription?: Subscription;
  private scannerSubscription?: Subscription;

  ngOnInit(): void {
    // Setup debounced real-time autocomplete search pipeline
    this.searchSubscription = this.searchSubject.pipe(
      debounceTime(220),
      distinctUntilChanged(),
      switchMap((term) => {
        const trimmed = term.trim();
        if (trimmed.length < 2) {
          this.searchResults.set([]);
          this.isOpen.set(false);
          this.isLoading.set(false);
          this.hasSearched.set(false);
          return of([]);
        }

        this.isLoading.set(true);
        this.unknownBarcodeError.set(null);

        if (!this.productsService) return of([]);
        return this.productsService.getProducts(trimmed).pipe(
          catchError(() => {
            this.isLoading.set(false);
            return of([]);
          })
        );
      })
    ).subscribe((products) => {
      this.searchResults.set(products);
      this.isLoading.set(false);
      this.hasSearched.set(true);
      this.activeIndex.set(products.length > 0 ? 0 : -1);
      this.isOpen.set(this.searchQuery().trim().length >= 2);
    });

    // Listen to hardware barcode scanner events globally if enabled
    if (this.enableGlobalScanner && this.barcodeScannerService) {
      this.scannerSubscription = this.barcodeScannerService.scannedBarcode$.subscribe((barcode) => {
        this.handleHardwareBarcodeScan(barcode);
      });
    }

    if (this.autofocus) {
      setTimeout(() => this.focusInput(), 100);
    }
  }

  ngOnDestroy(): void {
    this.searchSubscription?.unsubscribe();
    this.scannerSubscription?.unsubscribe();
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (this.containerRef && !this.containerRef.nativeElement.contains(event.target as Node)) {
      this.closeDropdown();
    }
  }

  onInputChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    const value = input.value;
    this.searchQuery.set(value);
    this.searchQueryChange.emit(value);
    this.unknownBarcodeError.set(null);
    this.searchSubject.next(value);
  }

  onInputFocus(): void {
    this.isFocused.set(true);
    if (this.searchQuery().trim().length >= 2 && this.searchResults().length > 0) {
      this.isOpen.set(true);
    }
  }

  onInputBlur(): void {
    this.isFocused.set(false);
  }

  isNumericQuery(): boolean {
    const q = this.searchQuery().trim();
    return q.length > 0 && /^[0-9]+$/.test(q);
  }

  onKeydown(event: KeyboardEvent): void {
    const key = event.key;

    if (key === 'ArrowDown') {
      event.preventDefault();
      const results = this.searchResults();
      if (results.length > 0) {
        this.isOpen.set(true);
        const nextIdx = (this.activeIndex() + 1) % results.length;
        this.activeIndex.set(nextIdx);
      }
      return;
    }

    if (key === 'ArrowUp') {
      event.preventDefault();
      const results = this.searchResults();
      if (results.length > 0) {
        this.isOpen.set(true);
        const prevIdx = (this.activeIndex() - 1 + results.length) % results.length;
        this.activeIndex.set(prevIdx);
      }
      return;
    }

    if (key === 'Enter') {
      event.preventDefault();
      this.handleEnterSubmit();
      return;
    }

    if (key === 'Escape') {
      event.preventDefault();
      this.closeDropdown();
      return;
    }
  }

  /**
   * Handle Enter key pressed in search input
   */
  handleEnterSubmit(): void {
    const results = this.searchResults();
    const idx = this.activeIndex();

    // 1. If an item in dropdown is actively highlighted, select it
    if (this.isOpen() && idx >= 0 && idx < results.length) {
      this.selectProduct(results[idx]);
      return;
    }

    // 2. If results have exactly 1 item, select it directly
    if (results.length === 1) {
      this.selectProduct(results[0]);
      return;
    }

    const query = this.searchQuery().trim();
    if (!query) return;

    // 3. Lookup barcode or exact product match
    this.isLoading.set(true);
    this.lookupBarcodeOrExact(query).subscribe({
      next: (product) => {
        this.selectProduct(product);
      },
      error: () => {
        this.handleUnknownBarcode(query);
      }
    });
  }

  /**
   * Handle hardware barcode scan from BarcodeScannerService
   */
  handleHardwareBarcodeScan(barcode: string): void {
    const trimmed = barcode.trim();
    if (!trimmed) return;

    this.isLoading.set(true);
    this.unknownBarcodeError.set(null);

    this.lookupBarcodeOrExact(trimmed).subscribe({
      next: (product) => {
        this.selectProduct(product);
      },
      error: () => {
        this.handleUnknownBarcode(trimmed);
      }
    });
  }

  private lookupBarcodeOrExact(code: string): Observable<ProductDto> {
    if (!this.productsService) {
      return of({
        id: 0,
        name: code,
        categoryId: 0,
        categoryName: '',
        supplierId: 0,
        supplierName: '',
        sellingPrice: 0,
        defaultPurchasePrice: 0,
        barcodeNumber: code,
        createdAtUtc: new Date().toISOString(),
        lastModifiedAtUtc: null
      });
    }

    if (typeof this.productsService.lookupBarcode === 'function') {
      return this.productsService.lookupBarcode(code).pipe(
        map((b) => barcodeLookupToProductDto(b)),
        catchError(() => {
          return this.productsService!.getProducts(code).pipe(
            map((products) => {
              const exact = products.find((p) => p.barcodeNumber === code) || (products.length === 1 ? products[0] : null);
              if (exact) return exact;
              throw new Error('NOT_FOUND');
            })
          );
        })
      );
    }

    return this.productsService.getProducts(code).pipe(
      map((products) => {
        const exact = products.find((p) => p.barcodeNumber === code) || (products.length === 1 ? products[0] : null);
        if (exact) return exact;
        throw new Error('NOT_FOUND');
      })
    );
  }

  /**
   * Selected product action: emits event and resets for consecutive scans
   */
  selectProduct(product: ProductDto): void {
    this.playAudioCue();
    this.productSelect.emit(product);

    if (this.autoClearOnSelect) {
      this.clearSearch();
    } else {
      this.searchQuery.set(product.name);
      this.closeDropdown();
    }

    // Retain focus for consecutive scans without requiring manual mouse clicks
    this.focusInput();
  }

  /**
   * Unknown barcode encountered: strictly reject and notify user (never create product)
   */
  private handleUnknownBarcode(code: string): void {
    this.isLoading.set(false);
    this.unknownBarcodeError.set(code);
    this.unknownBarcode.emit(code);
    this.toastService?.showError(`الباركود [${code}] غير مسجل في دليل المنتجات`);

    if (this.autoClearOnSelect) {
      setTimeout(() => {
        this.clearSearch();
        this.focusInput();
      }, 1500);
    }
  }

  clearSearch(): void {
    this.searchQuery.set('');
    this.searchResults.set([]);
    this.isOpen.set(false);
    this.hasSearched.set(false);
    this.activeIndex.set(-1);
    this.unknownBarcodeError.set(null);
    this.searchCleared.emit();
    this.focusInput();
  }

  closeDropdown(): void {
    this.isOpen.set(false);
    this.activeIndex.set(-1);
  }

  focusInput(): void {
    setTimeout(() => {
      if (this.searchInputRef) {
        this.searchInputRef.nativeElement.focus();
        this.searchInputRef.nativeElement.select();
      }
    }, 0);
  }

  private playAudioCue(): void {
    if (!this.playAudioFeedback || typeof window === 'undefined') return;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1760, ctx.currentTime);
      gain.gain.setValueAtTime(0.04, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.08);
    } catch {
      // Audio not supported or autoplay restricted
    }
  }
}
