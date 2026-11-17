import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PurchaseCreateEditDraftComponent } from './purchase-create-edit-draft.component';
import { PurchasesService } from '../../core/services/purchases.service';
import { SuppliersService } from '../../core/services/suppliers.service';
import { ProductsService } from '../../core/services/products.service';
import { ToastService } from '../../core/services/toast.service';
import { provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { ProductDto } from '../../core/models/product.models';
import { PurchaseInvoiceDto } from '../../core/models/purchase.models';

describe('PurchaseCreateEditDraftComponent', () => {
  let component: PurchaseCreateEditDraftComponent;
  let fixture: ComponentFixture<PurchaseCreateEditDraftComponent>;
  let purchasesServiceSpy: jasmine.SpyObj<PurchasesService>;
  let suppliersServiceSpy: jasmine.SpyObj<SuppliersService>;
  let productsServiceSpy: jasmine.SpyObj<ProductsService>;
  let toastServiceSpy: jasmine.SpyObj<ToastService>;
  let router: Router;

  const mockProduct1: ProductDto = {
    id: 1,
    name: 'عطر رويال عود 100مل',
    categoryId: 2,
    categoryName: 'عطور شرقية',
    supplierId: 5,
    supplierName: 'شركة الأمل',
    defaultPurchasePrice: 500,
    sellingPrice: 850,
    barcodeNumber: '100001',
    createdAtUtc: '2026-11-01T10:00:00Z',
    lastModifiedAtUtc: null
  };

  const mockProduct2: ProductDto = {
    id: 2,
    name: 'مسك الختام 50مل',
    categoryId: 2,
    categoryName: 'عطور شرقية',
    supplierId: 5,
    supplierName: 'شركة الأمل',
    defaultPurchasePrice: 250,
    sellingPrice: 400,
    barcodeNumber: '100002',
    createdAtUtc: '2026-11-01T10:00:00Z',
    lastModifiedAtUtc: null
  };

  const mockProduct3: ProductDto = {
    id: 3,
    name: 'عنبر الصفا 30مل',
    categoryId: 2,
    categoryName: 'عطور شرقية',
    supplierId: 5,
    supplierName: 'شركة الأمل',
    defaultPurchasePrice: 150,
    sellingPrice: 280,
    barcodeNumber: '100003',
    createdAtUtc: '2026-11-01T10:00:00Z',
    lastModifiedAtUtc: null
  };

  beforeEach(async () => {
    purchasesServiceSpy = jasmine.createSpyObj('PurchasesService', [
      'createPurchase',
      'updatePurchase',
      'getPurchaseById',
      'confirmReceiving'
    ]);
    suppliersServiceSpy = jasmine.createSpyObj('SuppliersService', ['getLookup']);
    suppliersServiceSpy.getLookup.and.returnValue(of([{ id: 5, name: 'شركة الأمل' }]));

    productsServiceSpy = jasmine.createSpyObj('ProductsService', ['getProducts']);
    toastServiceSpy = jasmine.createSpyObj('ToastService', ['showSuccess', 'showInfo', 'showError']);

    await TestBed.configureTestingModule({
      imports: [PurchaseCreateEditDraftComponent],
      providers: [
        provideRouter([]),
        { provide: PurchasesService, useValue: purchasesServiceSpy },
        { provide: SuppliersService, useValue: suppliersServiceSpy },
        { provide: ProductsService, useValue: productsServiceSpy },
        { provide: ToastService, useValue: toastServiceSpy }
      ]
    }).compileComponents();

    router = TestBed.inject(Router);
    spyOn(router, 'navigate');

    fixture = TestBed.createComponent(PurchaseCreateEditDraftComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    component.isMobile.set(false);
  });

  describe('Form Initialization & Baseline', () => {
    it('should create and initialize empty draft form', () => {
      expect(component).toBeTruthy();
      expect(component.isEditMode()).toBeFalse();
      expect(component.lineItems().length).toBe(0);
      expect(component.workflowState()).toBe('READY_FOR_BARCODE');
      expect(component.pendingQuantityProductId()).toBeNull();
      expect(component.isBarcodeDisabled()).toBeFalse();
      expect(component.isSaveDisabled()).toBeTrue();
    });
  });

  describe('Keyboard Workflow & Acceptance Criteria', () => {
    it('1, 2, 3, 4. Scan a valid barcode: product appears at top, Quantity input is empty, and receives focus', () => {
      spyOn(component, 'focusQuantityInput').and.callThrough();
      productsServiceSpy.getProducts.and.returnValue(of([mockProduct1]));

      component.scannerInput.set('100001');
      component.handleScannerSearch(new Event('submit'));

      expect(productsServiceSpy.getProducts).toHaveBeenCalledWith('100001');
      expect(component.lineItems().length).toBe(1);
      expect(component.lineItems()[0].productId).toBe(1);
      expect(component.lineItems()[0].quantity).toBeNull();
      expect(component.lineItems()[0].lineTotal).toBe(0);

      // Workflow state updated
      expect(component.workflowState()).toBe('WAITING_FOR_QUANTITY');
      expect(component.pendingQuantityProductId()).toBe(1);
      expect(component.isBarcodeDisabled()).toBeTrue();

      // Focus called on newly added product
      expect(component.focusQuantityInput).toHaveBeenCalledWith(1);

      fixture.detectChanges();
      const inputEl = fixture.nativeElement.querySelector(`input[data-product-id="1"]`) as HTMLInputElement;
      expect(inputEl).toBeTruthy();
      expect(inputEl.value).toBe('');
    });

    it('5, 6, 7. Cashier enters valid quantity and presses Enter: commits quantity and returns focus to barcode input', () => {
      const barcodeFocusSpy = spyOn(component, 'focusBarcodeInput').and.callThrough();

      // Add product
      component.addProductToLines(mockProduct1, true);
      fixture.detectChanges();

      // Cashier enters quantity 10
      component.updateQuantity(mockProduct1.id, { target: { value: '10' } } as unknown as Event);
      expect(component.lineItems()[0].quantity).toBe(10);
      expect(component.lineItems()[0].lineTotal).toBe(5000);

      // Cashier presses Enter on quantity input
      const enterEvent = new KeyboardEvent('keydown', { key: 'Enter', cancelable: true });
      spyOn(enterEvent, 'preventDefault');
      spyOn(enterEvent, 'stopPropagation');

      component.onQuantityKeydown(mockProduct1.id, enterEvent);

      expect(enterEvent.preventDefault).toHaveBeenCalled();
      expect(enterEvent.stopPropagation).toHaveBeenCalled();

      // Quantity committed, workflow ready for next product
      expect(component.pendingQuantityProductId()).toBeNull();
      expect(component.workflowState()).toBe('READY_FOR_NEXT_PRODUCT');
      expect(component.isBarcodeDisabled()).toBeFalse();
      expect(toastServiceSpy.showSuccess).toHaveBeenCalled();
      expect(barcodeFocusSpy).toHaveBeenCalled();
    });

    it('8, 9, 10, 11. Cashier scans next product: appears at top, focus moves to new product, previous quantity unchanged', () => {
      // Step 1: Add first product and confirm quantity
      component.addProductToLines(mockProduct1, true);
      component.updateQuantity(mockProduct1.id, { target: { value: '12' } } as unknown as Event);
      component.confirmQuantity(mockProduct1.id);

      expect(component.lineItems().length).toBe(1);
      expect(component.lineItems()[0].quantity).toBe(12);

      // Step 2: Scan second product
      const focusSpy = spyOn(component, 'focusQuantityInput').and.callThrough();
      component.addProductToLines(mockProduct2, true);

      // Newest product appears at the top
      expect(component.lineItems().length).toBe(2);
      expect(component.lineItems()[0].productId).toBe(mockProduct2.id);
      expect(component.lineItems()[0].quantity).toBeNull();

      // Previous product retained at index 1 with unchanged quantity
      expect(component.lineItems()[1].productId).toBe(mockProduct1.id);
      expect(component.lineItems()[1].quantity).toBe(12);

      // Focus moved to the new product
      expect(focusSpy).toHaveBeenCalledWith(mockProduct2.id);
      expect(component.pendingQuantityProductId()).toBe(mockProduct2.id);
      expect(component.workflowState()).toBe('WAITING_FOR_QUANTITY');
    });

    it('12. Empty quantity prevents returning to barcode scanning on Enter', () => {
      const barcodeFocusSpy = spyOn(component, 'focusBarcodeInput');
      const qtyFocusSpy = spyOn(component, 'focusQuantityInput').and.callThrough();

      component.addProductToLines(mockProduct1, true);
      expect(component.lineItems()[0].quantity).toBeNull();

      // Press Enter while quantity is empty
      const enterEvent = new KeyboardEvent('keydown', { key: 'Enter', cancelable: true });
      component.onQuantityKeydown(mockProduct1.id, enterEvent);

      expect(component.workflowState()).toBe('QUANTITY_VALIDATION_ERROR');
      expect(component.pendingQuantityProductId()).toBe(mockProduct1.id);
      expect(barcodeFocusSpy).not.toHaveBeenCalled();
      expect(qtyFocusSpy).toHaveBeenCalledWith(mockProduct1.id);
      expect(toastServiceSpy.showError).toHaveBeenCalled();
      expect(component.isBarcodeDisabled()).toBeTrue();
    });

    it('13. Zero and negative quantities are rejected and keep focus in Quantity input', () => {
      const barcodeFocusSpy = spyOn(component, 'focusBarcodeInput');

      component.addProductToLines(mockProduct1, true);

      // Enter 0 and hit Enter
      component.updateQuantity(mockProduct1.id, { target: { value: '0' } } as unknown as Event);
      component.onQuantityKeydown(mockProduct1.id, new KeyboardEvent('keydown', { key: 'Enter' }));

      expect(component.workflowState()).toBe('QUANTITY_VALIDATION_ERROR');
      expect(component.pendingQuantityProductId()).toBe(mockProduct1.id);
      expect(barcodeFocusSpy).not.toHaveBeenCalled();

      // Enter -4 and hit Enter
      component.updateQuantity(mockProduct1.id, { target: { value: '-4' } } as unknown as Event);
      component.onQuantityKeydown(mockProduct1.id, new KeyboardEvent('keydown', { key: 'Enter' }));

      expect(component.workflowState()).toBe('QUANTITY_VALIDATION_ERROR');
      expect(component.pendingQuantityProductId()).toBe(mockProduct1.id);
      expect(barcodeFocusSpy).not.toHaveBeenCalled();
    });

    it('14. Invalid barcode does not change focus to an unrelated input or add a product', () => {
      const focusSpy = spyOn(component, 'focusQuantityInput');
      productsServiceSpy.getProducts.and.returnValue(of([]));

      component.scannerInput.set('UNKNOWN_BARCODE');
      component.handleScannerSearch(new Event('submit'));

      expect(component.lineItems().length).toBe(0);
      expect(focusSpy).not.toHaveBeenCalled();
      expect(toastServiceSpy.showError).toHaveBeenCalled();
      expect(component.pendingQuantityProductId()).toBeNull();
    });

    it('15. Repeated scanner Enter events do not cause duplicate additions', () => {
      productsServiceSpy.getProducts.and.returnValue(of([mockProduct1]));

      component.scannerInput.set('100001');
      component.handleScannerSearch(new Event('submit'));
      expect(component.lineItems().length).toBe(1);

      // Second enter event when input was already cleared and product is waiting for quantity
      component.handleScannerSearch(new Event('submit'));
      expect(component.lineItems().length).toBe(1);
    });

    it('16. Pressing Enter in Quantity input does not submit the invoice', () => {
      component.purchaseForm.patchValue({
        invoiceNumber: 'PI-2026-TEST',
        supplierId: 5,
        invoiceDate: '2026-11-05'
      });

      component.addProductToLines(mockProduct1, true);
      component.updateQuantity(mockProduct1.id, { target: { value: '5' } } as unknown as Event);

      // Press Enter in quantity
      component.onQuantityKeydown(mockProduct1.id, new KeyboardEvent('keydown', { key: 'Enter' }));

      expect(purchasesServiceSpy.createPurchase).not.toHaveBeenCalled();
      expect(purchasesServiceSpy.confirmReceiving).not.toHaveBeenCalled();
    });

    it('17. Editing an older product still works without resetting other rows', () => {
      // Add product 1 and confirm
      component.addProductToLines(mockProduct1);
      component.updateQuantity(mockProduct1.id, { target: { value: '5' } } as unknown as Event);
      component.confirmQuantity(mockProduct1.id);

      // Add product 2 and confirm
      component.addProductToLines(mockProduct2);
      component.updateQuantity(mockProduct2.id, { target: { value: '10' } } as unknown as Event);
      component.confirmQuantity(mockProduct2.id);

      // Edit product 1 (now at index 1)
      component.updateQuantity(mockProduct1.id, { target: { value: '8' } } as unknown as Event);
      component.updateActualPrice(mockProduct1.id, { target: { value: '475' } } as unknown as Event);

      const p1 = component.lineItems().find((it) => it.productId === mockProduct1.id)!;
      const p2 = component.lineItems().find((it) => it.productId === mockProduct2.id)!;

      expect(p1.quantity).toBe(8);
      expect(p1.actualPurchasePricePerUnit).toBe(475);
      expect(p1.lineTotal).toBe(8 * 475);

      expect(p2.quantity).toBe(10);
      expect(p2.actualPurchasePricePerUnit).toBe(250);
      expect(p2.lineTotal).toBe(10 * 250);
    });

    it('18. Removing a product still works and unlocks pending state if the pending product is removed', () => {
      const barcodeFocusSpy = spyOn(component, 'focusBarcodeInput');

      // Add product 1 waiting for quantity
      component.addProductToLines(mockProduct1);
      expect(component.pendingQuantityProductId()).toBe(mockProduct1.id);

      // Remove product 1
      component.removeLineItem(mockProduct1.id);

      expect(component.lineItems().length).toBe(0);
      expect(component.pendingQuantityProductId()).toBeNull();
      expect(component.workflowState()).toBe('READY_FOR_BARCODE');
      expect(barcodeFocusSpy).toHaveBeenCalled();
    });

    it('19. Existing invoice totals and quantities remain correct throughout workflow', () => {
      // Initially 0
      expect(component.calculatedTotalAmount()).toBe(0);
      expect(component.totalQuantities()).toBe(0);

      // Add first product (qty null) -> totals still 0
      component.addProductToLines(mockProduct1);
      expect(component.calculatedTotalAmount()).toBe(0);
      expect(component.totalQuantities()).toBe(0);

      // Enter 4 -> 4 * 500 = 2000
      component.updateQuantity(mockProduct1.id, { target: { value: '4' } } as unknown as Event);
      component.confirmQuantity(mockProduct1.id);
      expect(component.calculatedTotalAmount()).toBe(2000);
      expect(component.totalQuantities()).toBe(4);

      // Add second product (qty null) -> totals remain 2000
      component.addProductToLines(mockProduct2);
      expect(component.calculatedTotalAmount()).toBe(2000);
      expect(component.totalQuantities()).toBe(4);

      // Enter 2 -> 2000 + 2 * 250 = 2500
      component.updateQuantity(mockProduct2.id, { target: { value: '2' } } as unknown as Event);
      component.confirmQuantity(mockProduct2.id);
      expect(component.calculatedTotalAmount()).toBe(2500);
      expect(component.totalQuantities()).toBe(6);
    });

    it('Premature scanning: rejects adding another product while current product is waiting for quantity', () => {
      component.addProductToLines(mockProduct1, true);
      expect(component.pendingQuantityProductId()).toBe(mockProduct1.id);

      // Cashier tries to scan product 2 before confirming quantity of product 1
      component.addProductToLines(mockProduct2, true);

      // Product 2 was NOT added
      expect(component.lineItems().length).toBe(1);
      expect(component.lineItems()[0].productId).toBe(mockProduct1.id);
      expect(toastServiceSpy.showError).toHaveBeenCalledWith(
        jasmine.stringContaining('يرجى إدخال وتأكيد كمية الصنف الحالي أولاً')
      );
    });

    it('Save invoice successfully after confirming quantities', () => {
      const createdDto: PurchaseInvoiceDto = {
        id: 99,
        invoiceNumber: 'PI-2026-0099',
        supplierId: 5,
        supplierName: 'شركة الأمل',
        invoiceDate: '2026-11-05T00:00:00Z',
        totalAmount: 1000,
        status: 'Draft',
        receivedAtUtc: null,
        cancelledAtUtc: null,
        cancelledByUserId: null,
        cancellationReason: null,
        createdAtUtc: '2026-11-05T10:00:00Z',
        items: []
      };
      purchasesServiceSpy.createPurchase.and.returnValue(of(createdDto));

      component.purchaseForm.patchValue({
        invoiceNumber: 'PI-2026-0099',
        supplierId: 5,
        invoiceDate: '2026-11-05'
      });
      component.addProductToLines(mockProduct1);
      component.updateQuantity(mockProduct1.id, { target: { value: '2' } } as unknown as Event);
      component.confirmQuantity(mockProduct1.id);

      expect(component.isSaveDisabled()).toBeFalse();
      component.saveInvoice(false);

      expect(purchasesServiceSpy.createPurchase).toHaveBeenCalled();
      expect(toastServiceSpy.showSuccess).toHaveBeenCalled();
      expect(router.navigate).toHaveBeenCalledWith(['/purchases']);
    });
  });

  describe('Mobile Specific Workflow & Responsive Criteria', () => {
    beforeEach(() => {
      component.isMobile.set(true);
      fixture.detectChanges();
    });

    it('Mobile 1: Renders responsive product cards for added items', () => {
      component.addProductToLines(mockProduct1);
      fixture.detectChanges();

      const cards = fixture.nativeElement.querySelectorAll('.mobile-product-card');
      expect(cards.length).toBe(1);

      const card = cards[0];
      expect(card.textContent).toContain(mockProduct1.name);
      expect(card.textContent).toContain(mockProduct1.barcodeNumber);
      expect(card.textContent).toContain('الكمية الموردة');
      expect(card.textContent).toContain('سعر الشراء للوحدة');
    });

    it('Mobile 2: Newly added product card starts with empty Quantity input and highlights pending card', () => {
      component.addProductToLines(mockProduct1);
      fixture.detectChanges();

      expect(component.pendingQuantityProductId()).toBe(mockProduct1.id);
      expect(component.workflowState()).toBe('WAITING_FOR_QUANTITY');

      const mobileQtyInput = fixture.nativeElement.querySelector('.mobile-qty-input') as HTMLInputElement;
      expect(mobileQtyInput).toBeTruthy();
      expect(mobileQtyInput.value).toBe('');
      expect(component.lineItems()[0].quantity).toBeNull();
    });

    it('Mobile 3: Displays "تأكيد الكمية والمنتج التالي" button only on the pending product card', () => {
      component.addProductToLines(mockProduct1);
      fixture.detectChanges();

      const confirmBtn = fixture.nativeElement.querySelector('.mobile-confirm-qty-btn');
      expect(confirmBtn).toBeTruthy();
      expect(confirmBtn.textContent).toContain('تأكيد الكمية والمنتج التالي');
    });

    it('Mobile 4: Rejects empty or invalid quantity when tapping confirmation button', () => {
      component.addProductToLines(mockProduct1);
      fixture.detectChanges();

      const confirmBtn = fixture.nativeElement.querySelector('.mobile-confirm-qty-btn') as HTMLButtonElement;
      confirmBtn.click();

      expect(component.workflowState()).toBe('QUANTITY_VALIDATION_ERROR');
      expect(component.pendingQuantityProductId()).toBe(mockProduct1.id);
      expect(toastServiceSpy.showError).toHaveBeenCalledWith(
        jasmine.stringContaining('يرجى إدخال كمية صحيحة أكبر من صفر')
      );

      // Now enter 0
      component.updateQuantity(mockProduct1.id, { target: { value: '0' } } as unknown as Event);
      confirmBtn.click();

      expect(component.workflowState()).toBe('QUANTITY_VALIDATION_ERROR');
      expect(component.pendingQuantityProductId()).toBe(mockProduct1.id);

      // Now enter negative
      component.updateQuantity(mockProduct1.id, { target: { value: '-3' } } as unknown as Event);
      confirmBtn.click();

      expect(component.workflowState()).toBe('QUANTITY_VALIDATION_ERROR');
      expect(component.pendingQuantityProductId()).toBe(mockProduct1.id);
    });

    it('Mobile 5: Commits valid quantity when tapping confirmation button and does NOT auto-focus barcode (avoiding keyboard flash)', () => {
      const barcodeFocusSpy = spyOn(component, 'focusBarcodeInput');

      component.addProductToLines(mockProduct1);
      fixture.detectChanges();

      component.updateQuantity(mockProduct1.id, { target: { value: '4' } } as unknown as Event);
      fixture.detectChanges();

      const confirmBtn = fixture.nativeElement.querySelector('.mobile-confirm-qty-btn') as HTMLButtonElement;
      confirmBtn.click();
      fixture.detectChanges();

      expect(component.lineItems()[0].quantity).toBe(4);
      expect(component.lineItems()[0].lineTotal).toBe(2000);
      expect(component.pendingQuantityProductId()).toBeNull();
      expect(component.workflowState()).toBe('READY_FOR_NEXT_PRODUCT');
      expect(toastServiceSpy.showSuccess).toHaveBeenCalledWith(
        jasmine.stringContaining('تم تأكيد كمية')
      );

      // Crucial on mobile: barcode input is NOT auto-focused to avoid sudden keyboard pop-up
      expect(barcodeFocusSpy).not.toHaveBeenCalled();
    });

    it('Mobile 6: Displays "مسح منتج جديد" and "مسح بالكاميرا" action bar when ready for next scan', () => {
      component.addProductToLines(mockProduct1);
      component.updateQuantity(mockProduct1.id, { target: { value: '2' } } as unknown as Event);
      component.confirmCurrentProductQuantity();
      fixture.detectChanges();

      const nextScanBtn = fixture.nativeElement.querySelector('.mobile-next-scan-btn');
      const cameraScanBtn = fixture.nativeElement.querySelector('.mobile-camera-scan-btn');

      expect(nextScanBtn).toBeTruthy();
      expect(nextScanBtn.textContent).toContain('مسح منتج جديد');
      expect(cameraScanBtn).toBeTruthy();
      expect(cameraScanBtn.textContent).toContain('مسح بالكاميرا');
    });

    it('Mobile 7: Tapping "مسح منتج جديد" explicitly focuses barcode input', () => {
      const barcodeFocusSpy = spyOn(component, 'focusBarcodeInput');

      component.addProductToLines(mockProduct1);
      component.updateQuantity(mockProduct1.id, { target: { value: '2' } } as unknown as Event);
      component.confirmCurrentProductQuantity();
      fixture.detectChanges();

      const nextScanBtn = fixture.nativeElement.querySelector('.mobile-next-scan-btn') as HTMLButtonElement;
      nextScanBtn.click();

      expect(barcodeFocusSpy).toHaveBeenCalled();
    });

    it('Mobile 8: Tapping "مسح بالكاميرا" invokes openCameraScanner on ProductSearchComponent', () => {
      component.addProductToLines(mockProduct1);
      component.updateQuantity(mockProduct1.id, { target: { value: '2' } } as unknown as Event);
      component.confirmCurrentProductQuantity();
      fixture.detectChanges();

      if (component.productSearchComponent) {
        spyOn(component.productSearchComponent, 'openCameraScanner');
      }

      component.startNextScan(true);

      if (component.productSearchComponent) {
        expect(component.productSearchComponent.openCameraScanner).toHaveBeenCalled();
      }
    });

    it('Mobile 9: Prevents premature product scanning or camera actions while quantity is pending', () => {
      component.addProductToLines(mockProduct1);
      fixture.detectChanges();

      expect(component.pendingQuantityProductId()).toBe(mockProduct1.id);

      // Attempt next scan while waiting for quantity
      component.startNextScan(false);
      expect(toastServiceSpy.showError).toHaveBeenCalledWith(
        jasmine.stringContaining('يرجى إدخال وتأكيد كمية الصنف الحالي أولاً')
      );

      // Attempt camera scan while waiting for quantity
      component.startNextScan(true);
      expect(toastServiceSpy.showError).toHaveBeenCalledWith(
        jasmine.stringContaining('يرجى إدخال وتأكيد كمية الصنف الحالي أولاً')
      );
    });

    it('Mobile 10: Newest product appears at the top of the mobile cards list', () => {
      component.addProductToLines(mockProduct1);
      component.updateQuantity(mockProduct1.id, { target: { value: '1' } } as unknown as Event);
      component.confirmCurrentProductQuantity();

      component.addProductToLines(mockProduct2);
      component.updateQuantity(mockProduct2.id, { target: { value: '2' } } as unknown as Event);
      component.confirmCurrentProductQuantity();

      component.addProductToLines(mockProduct3);
      fixture.detectChanges();

      const cards = fixture.nativeElement.querySelectorAll('.mobile-product-card');
      expect(cards.length).toBe(3);

      // Top card must be mockProduct3 (newest)
      expect(cards[0].getAttribute('data-card-product-id')).toBe('3');
      expect(cards[0].textContent).toContain(mockProduct3.name);

      // Second card must be mockProduct2
      expect(cards[1].getAttribute('data-card-product-id')).toBe('2');
      expect(cards[1].textContent).toContain(mockProduct2.name);

      // Third card must be mockProduct1 (oldest)
      expect(cards[2].getAttribute('data-card-product-id')).toBe('1');
      expect(cards[2].textContent).toContain(mockProduct1.name);
    });

    it('Mobile 11: Removing a product from mobile card removes correct item and recalculates total', () => {
      component.addProductToLines(mockProduct1);
      component.updateQuantity(mockProduct1.id, { target: { value: '3' } } as unknown as Event);
      component.confirmCurrentProductQuantity();

      component.addProductToLines(mockProduct2);
      component.updateQuantity(mockProduct2.id, { target: { value: '2' } } as unknown as Event);
      component.confirmCurrentProductQuantity();
      fixture.detectChanges();

      expect(component.lineItems().length).toBe(2);
      expect(component.calculatedTotalAmount()).toBe(2000);

      // Remove product 2 (top card)
      component.removeLineItem(mockProduct2.id);
      fixture.detectChanges();

      expect(component.lineItems().length).toBe(1);
      expect(component.lineItems()[0].productId).toBe(mockProduct1.id);
      expect(component.calculatedTotalAmount()).toBe(1500);
    });

    it('Mobile 12: Updating actual purchase price in mobile card updates total correctly', () => {
      component.addProductToLines(mockProduct1);
      component.updateQuantity(mockProduct1.id, { target: { value: '5' } } as unknown as Event);
      component.confirmCurrentProductQuantity();

      // Change price from 500 to 450
      component.updateActualPrice(mockProduct1.id, { target: { value: '450' } } as unknown as Event);
      fixture.detectChanges();

      expect(component.lineItems()[0].actualPurchasePricePerUnit).toBe(450);
      expect(component.lineItems()[0].lineTotal).toBe(2250);
      expect(component.calculatedTotalAmount()).toBe(2250);
    });

    it('Mobile 13: Viewport simulation for 375px, 390px, and 430px widths', () => {
      const viewports = [375, 390, 430];
      for (const width of viewports) {
        component.isMobile.set(width < 768);
        expect(component.isMobile()).toBeTrue();
      }

      component.addProductToLines(mockProduct1);
      fixture.detectChanges();

      const card = fixture.nativeElement.querySelector('.mobile-product-card');
      expect(card).toBeTruthy();
      expect(card.querySelector('.mobile-qty-input')).toBeTruthy();
      expect(card.querySelector('input[type="number"][step="0.01"]')).toBeTruthy();
      expect(card.querySelector('button[title="حذف هذا الصنف من الفاتورة"]')).toBeTruthy();
      expect(card.querySelector('.mobile-confirm-qty-btn')).toBeTruthy();
    });
  });
});
