import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { PosCashierRegisterComponent } from './pos-cashier-register.component';
import { PosService } from '../../core/services/pos.service';
import { ProductsService } from '../../core/services/products.service';
import { ToastService } from '../../core/services/toast.service';
import { SessionRestorationService } from '../../core/services/session-restoration.service';
import {
  BarcodeLookupDto,
  CustomerLookupDto,
  SalesInvoiceDraftSummaryDto,
  SalesInvoiceDraftDto,
  CompleteSaleResultDto,
  SimpleSalesReceiptDto
} from '../../core/models/pos.models';
import { ProductDto } from '../../core/models/product.models';
import { signal } from '@angular/core';

describe('PosCashierRegisterComponent', () => {
  let component: PosCashierRegisterComponent;
  let fixture: ComponentFixture<PosCashierRegisterComponent>;

  let mockPosService: {
    activeDrafts: ReturnType<typeof signal<SalesInvoiceDraftSummaryDto[]>>;
    activeDraftsCount: ReturnType<typeof signal<number>>;
    isCompletingSale: ReturnType<typeof signal<boolean>>;
    getActiveDrafts: jasmine.Spy;
    getDraftById: jasmine.Spy;
    createDraft: jasmine.Spy;
    updateDraft: jasmine.Spy;
    deleteDraft: jasmine.Spy;
    completeSale: jasmine.Spy;
    lookupBarcode: jasmine.Spy;
    lookupCustomers: jasmine.Spy;
    getSimpleReceipt: jasmine.Spy;
  };

  let mockProductsService: {
    getProducts: jasmine.Spy;
  };

  let mockToastService: {
    showSuccess: jasmine.Spy;
    showError: jasmine.Spy;
    showWarning: jasmine.Spy;
    showInfo: jasmine.Spy;
  };

  let mockSessionRestoration: {
    activeDraftId: ReturnType<typeof signal<number | null>>;
    saveSnapshot: jasmine.Spy;
    saveTemporaryCart: jasmine.Spy;
    clearTemporaryCart: jasmine.Spy;
  };

  const sampleBarcode: BarcodeLookupDto = {
    barcodeNumber: '6221000111222',
    productId: 101,
    productName: 'Royal Oud Parfum 100ml',
    categoryId: 1,
    categoryName: 'Parfum',
    supplierId: 1,
    supplierName: 'Al-Rehab',
    sellingPrice: 450.00,
    defaultPurchasePrice: 280.00
  };

  const sampleProduct: ProductDto = {
    id: 102,
    name: 'Amber Musk EDP 50ml',
    categoryId: 1,
    categoryName: 'Eau De Parfum',
    supplierId: 1,
    supplierName: 'Al-Rehab Scents',
    defaultPurchasePrice: 150.00,
    sellingPrice: 300.00,
    barcodeNumber: '6221000333444',
    createdAtUtc: '2026-03-01T10:00:00Z',
    lastModifiedAtUtc: null
  };

  const sampleCustomer: CustomerLookupDto = {
    id: 42,
    name: 'Ahmed Hassan',
    phoneNumber: '01012345678',
    outstandingBalance: 120.00
  };

  const sampleReceipt: SimpleSalesReceiptDto = {
    storeName: 'يونس للعطور ومستحضرات التجميل',
    invoiceNumber: 'INV-20260306-0001',
    dateTimeLocal: '06/03/2026, 02:00:00 PM',
    items: [
      {
        productName: 'Royal Oud Parfum 100ml',
        quantity: 2,
        unitSellingPrice: 450.00
      }
    ],
    totalAmount: 900.00,
    paidAmount: 900.00,
    remainingAmount: 0.00
  };

  const sampleDraft: SalesInvoiceDraftDto = {
    id: 7,
    invoiceNumber: 'DFT-0007',
    customerId: 42,
    customerName: 'Ahmed Hassan',
    totalAmount: 450.00,
    items: [
      {
        productId: 101,
        productName: 'Royal Oud Parfum 100ml',
        quantitySold: 1,
        sellingPricePerUnit: 450.00,
        lineTotal: 450.00
      }
    ],
    createdAtUtc: '2026-03-06T10:00:00Z'
  };

  const sampleSaleResult: CompleteSaleResultDto = {
    id: 99,
    invoiceNumber: 'INV-20260306-0001',
    totalAmount: 900.00,
    paidAmount: 900.00,
    remainingAmount: 0.00,
    status: 'Completed',
    paymentStatus: 'Paid',
    completedAtUtc: '2026-03-06T12:00:00Z'
  };

  beforeEach(async () => {
    mockPosService = {
      activeDrafts: signal<SalesInvoiceDraftSummaryDto[]>([]),
      activeDraftsCount: signal<number>(0),
      isCompletingSale: signal<boolean>(false),
      getActiveDrafts: jasmine.createSpy('getActiveDrafts').and.returnValue(of([])),
      getDraftById: jasmine.createSpy('getDraftById').and.returnValue(of(sampleDraft)),
      createDraft: jasmine.createSpy('createDraft').and.returnValue(of({
        id: 8,
        invoiceNumber: 'DFT-0008',
        customerId: null,
        customerName: null,
        totalAmount: 450.00,
        items: [],
        createdAtUtc: '2026-03-06T10:00:00Z'
      })),
      updateDraft: jasmine.createSpy('updateDraft').and.returnValue(of({
        id: 8,
        invoiceNumber: 'DFT-0008',
        customerId: null,
        customerName: null,
        totalAmount: 450.00,
        items: [],
        createdAtUtc: '2026-03-06T10:00:00Z'
      })),
      deleteDraft: jasmine.createSpy('deleteDraft').and.returnValue(of(true)),
      completeSale: jasmine.createSpy('completeSale').and.returnValue(of(sampleSaleResult)),
      lookupBarcode: jasmine.createSpy('lookupBarcode').and.returnValue(of(sampleBarcode)),
      lookupCustomers: jasmine.createSpy('lookupCustomers').and.returnValue(of([sampleCustomer])),
      getSimpleReceipt: jasmine.createSpy('getSimpleReceipt').and.returnValue(of(sampleReceipt))
    };

    mockProductsService = {
      getProducts: jasmine.createSpy('getProducts').and.returnValue(of([sampleProduct]))
    };

    mockToastService = {
      showSuccess: jasmine.createSpy('showSuccess'),
      showError: jasmine.createSpy('showError'),
      showWarning: jasmine.createSpy('showWarning'),
      showInfo: jasmine.createSpy('showInfo')
    };

    mockSessionRestoration = {
      activeDraftId: signal<number | null>(null),
      saveSnapshot: jasmine.createSpy('saveSnapshot'),
      saveTemporaryCart: jasmine.createSpy('saveTemporaryCart'),
      clearTemporaryCart: jasmine.createSpy('clearTemporaryCart')
    };

    await TestBed.configureTestingModule({
      imports: [PosCashierRegisterComponent],
      providers: [
        { provide: PosService, useValue: mockPosService },
        { provide: ProductsService, useValue: mockProductsService },
        { provide: ToastService, useValue: mockToastService },
        { provide: SessionRestorationService, useValue: mockSessionRestoration }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(PosCashierRegisterComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should initialize with empty cart and zero financial metrics', () => {
    expect(component).toBeTruthy();
    expect(component.cart().length).toBe(0);
    expect(component.grandTotal()).toBe(0);
    expect(component.paidAmount()).toBe(0);
    expect(component.remainingAmount()).toBe(0);
    expect(component.isOverpaid()).toBeFalse();
  });

  describe('Barcode Scanning & Line Aggregation (DEC-05)', () => {
    it('should add scanned barcode item as a new line item in cart', () => {
      component.scannerQuery.set('6221000111222');
      component.handleScannerSubmit();

      expect(mockPosService.lookupBarcode).toHaveBeenCalledWith('6221000111222');
      expect(component.cart().length).toBe(1);
      expect(component.cart()[0].productId).toBe(101);
      expect(component.cart()[0].quantity).toBe(1);
      expect(component.cart()[0].sellingPrice).toBe(450.00);
      expect(component.grandTotal()).toBe(450.00);
      expect(mockToastService.showSuccess).toHaveBeenCalled();
    });

    it('should aggregate quantity and update line total if scanned barcode already exists (DEC-05)', () => {
      // First scan
      component.scannerQuery.set('6221000111222');
      component.handleScannerSubmit();

      // Second scan of same barcode
      component.scannerQuery.set('6221000111222');
      component.handleScannerSubmit();

      expect(component.cart().length).toBe(1);
      expect(component.cart()[0].quantity).toBe(2);
      expect(component.cart()[0].lineTotal).toBe(900.00);
      expect(component.grandTotal()).toBe(900.00);
      expect(mockToastService.showInfo).toHaveBeenCalled();
    });

    it('should fallback to product catalog search if barcode lookup fails (404)', () => {
      mockPosService.lookupBarcode.and.returnValue(throwError(() => ({ status: 404 })));
      mockProductsService.getProducts.and.returnValue(of([sampleProduct]));

      component.scannerQuery.set('Amber Musk');
      component.handleScannerSubmit();

      expect(mockProductsService.getProducts).toHaveBeenCalledWith('Amber Musk');
      expect(component.cart().length).toBe(1);
      expect(component.cart()[0].productId).toBe(102);
      expect(component.cart()[0].productName).toBe('Amber Musk EDP 50ml');
      expect(component.cart()[0].sellingPrice).toBe(300.00);
      expect(component.grandTotal()).toBe(300.00);
    });
  });

  describe('Cart Item Quantity Modifications', () => {
    beforeEach(() => {
      component.addProductToCart(sampleProduct);
    });

    it('should increment item quantity', () => {
      expect(component.cart()[0].quantity).toBe(1);
      component.incrementItemQuantity(0);

      expect(component.cart()[0].quantity).toBe(2);
      expect(component.cart()[0].lineTotal).toBe(600.00);
      expect(component.grandTotal()).toBe(600.00);
    });

    it('should decrement item quantity and remove item when reaching 0', () => {
      component.incrementItemQuantity(0);
      expect(component.cart()[0].quantity).toBe(2);

      component.decrementItemQuantity(0);
      expect(component.cart()[0].quantity).toBe(1);

      component.decrementItemQuantity(0);
      expect(component.cart().length).toBe(0);
      expect(component.grandTotal()).toBe(0);
    });

    it('should remove item directly via removeCartItem', () => {
      expect(component.cart().length).toBe(1);
      component.removeCartItem(0);
      expect(component.cart().length).toBe(0);
    });

    it('should clear cart and reset financial inputs', () => {
      component.cashAmount.set(300);
      component.clearCart();

      expect(component.cart().length).toBe(0);
      expect(component.cashAmount()).toBe(0);
      expect(component.walletAmount()).toBe(0);
      expect(component.grandTotal()).toBe(0);
      expect(mockSessionRestoration.clearTemporaryCart).toHaveBeenCalled();
    });
  });

  describe('Customer Association & Multi-Tender Payments', () => {
    beforeEach(() => {
      component.addProductToCart(sampleProduct); // 300.00
    });

    it('should select and clear customer', () => {
      component.selectCustomer(sampleCustomer);
      expect(component.selectedCustomer()).toEqual(sampleCustomer);

      component.clearCustomer();
      expect(component.selectedCustomer()).toBeNull();
    });

    it('should set full cash amount with setFullCash', () => {
      component.setFullCash();
      expect(component.cashAmount()).toBe(300.00);
      expect(component.walletAmount()).toBe(0);
      expect(component.paidAmount()).toBe(300.00);
      expect(component.remainingAmount()).toBe(0);
      expect(component.isOverpaid()).toBeFalse();
    });

    it('should set full wallet amount with setFullWallet', () => {
      component.setFullWallet();
      expect(component.walletAmount()).toBe(300.00);
      expect(component.cashAmount()).toBe(0);
      expect(component.paidAmount()).toBe(300.00);
      expect(component.remainingAmount()).toBe(0);
    });

    it('should correctly calculate split tender and remaining credit balance', () => {
      component.onCashAmountChange(100.00);
      component.onWalletAmountChange(100.00);

      expect(component.paidAmount()).toBe(200.00);
      expect(component.remainingAmount()).toBe(100.00); // 300 - 200
      expect(component.isOverpaid()).toBeFalse();
    });

    it('should flag overpayment when paidAmount exceeds grandTotal', () => {
      component.onCashAmountChange(400.00);
      expect(component.isOverpaid()).toBeTrue();
      expect(component.isCheckoutDisabled()).toBeTrue();
    });
  });

  describe('Draft Management (DEC-04)', () => {
    it('should save a new draft to server when no current draft id exists', () => {
      component.addProductToCart(sampleProduct);
      component.saveDraft();

      expect(mockPosService.createDraft).toHaveBeenCalledWith({
        customerId: undefined,
        items: [{ productId: 102, quantitySold: 1 }]
      });
      expect(component.currentDraftId()).toBe(8);
      expect(component.currentDraftInvoiceNumber()).toBe('DFT-0008');
      expect(mockToastService.showSuccess).toHaveBeenCalled();
    });

    it('should update existing draft on server when current draft id exists', () => {
      component.addProductToCart(sampleProduct);
      component.currentDraftId.set(8);
      component.saveDraft();

      expect(mockPosService.updateDraft).toHaveBeenCalledWith(8, {
        customerId: undefined,
        items: [{ productId: 102, quantitySold: 1 }]
      });
      expect(mockToastService.showSuccess).toHaveBeenCalled();
    });

    it('should resume existing draft and populate cart', () => {
      component.resumeDraft(7);

      expect(mockPosService.getDraftById).toHaveBeenCalledWith(7);
      expect(component.currentDraftId()).toBe(7);
      expect(component.cart().length).toBe(1);
      expect(component.cart()[0].productId).toBe(101);
      expect(component.cart()[0].quantity).toBe(1);
      expect(component.selectedCustomer()?.name).toBe('Ahmed Hassan');
      expect(mockToastService.showSuccess).toHaveBeenCalled();
    });
  });

  describe('Checkout Completion & Thermal Receipt (DEC-07)', () => {
    it('should complete sale, load 9-field receipt, and open receipt modal', () => {
      component.addProductToCart(sampleProduct);
      component.setFullCash();
      component.completeCheckout();

      expect(mockPosService.createDraft).toHaveBeenCalled();
      expect(mockPosService.completeSale).toHaveBeenCalled();
      expect(mockPosService.getSimpleReceipt).toHaveBeenCalledWith(99);
      expect(component.receiptModalOpen()).toBeTrue();
      expect(component.completedReceipt()).toEqual(sampleReceipt);
      expect(component.cart().length).toBe(0); // POS reset after sale
    });

    it('should close receipt modal and reset state', () => {
      component.receiptModalOpen.set(true);
      component.completedReceipt.set(sampleReceipt);

      component.closeReceiptModal();

      expect(component.receiptModalOpen()).toBeFalse();
      expect(component.completedReceipt()).toBeNull();
    });
  });

  describe('Keyboard Hotkeys Handling', () => {
    it('should trigger saveDraft on F6 keydown', () => {
      spyOn(component, 'saveDraft');
      const event = new KeyboardEvent('keydown', { key: 'F6' });
      window.dispatchEvent(event);

      expect(component.saveDraft).toHaveBeenCalled();
    });

    it('should toggle drafts drawer on F7 keydown', () => {
      spyOn(component, 'openDraftsDrawer');
      const event = new KeyboardEvent('keydown', { key: 'F7' });
      window.dispatchEvent(event);

      expect(component.openDraftsDrawer).toHaveBeenCalled();
    });

    it('should trigger completeCheckout on F10 keydown', () => {
      spyOn(component, 'completeCheckout');
      const event = new KeyboardEvent('keydown', { key: 'F10' });
      window.dispatchEvent(event);

      expect(component.completeCheckout).toHaveBeenCalled();
    });
  });
});
