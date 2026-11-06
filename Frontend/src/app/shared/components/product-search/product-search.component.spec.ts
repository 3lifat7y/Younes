import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { ProductSearchComponent } from './product-search.component';
import { ProductsService } from '../../../core/services/products.service';
import { BarcodeScannerService } from '../../../core/services/barcode-scanner.service';
import { ToastService } from '../../../core/services/toast.service';
import { ProductDto } from '../../../core/models/product.models';
import { BarcodeLookupDto } from '../../../core/models/pos.models';

describe('ProductSearchComponent', () => {
  let component: ProductSearchComponent;
  let fixture: ComponentFixture<ProductSearchComponent>;

  let mockProductsService: jasmine.SpyObj<ProductsService>;
  let mockToastService: jasmine.SpyObj<ToastService>;
  let barcodeScannerService: BarcodeScannerService;

  const sampleProducts: ProductDto[] = [
    {
      id: 1,
      name: 'عطر يونس الملكي فاخر',
      categoryId: 1,
      categoryName: 'عطور شرقية',
      supplierId: 1,
      supplierName: 'شركة العطور الفرنسية',
      defaultPurchasePrice: 150,
      sellingPrice: 250,
      barcodeNumber: '100000000001',
      createdAtUtc: '2026-01-01',
      lastModifiedAtUtc: null
    },
    {
      id: 2,
      name: 'عطر يونس عنبر خاص',
      categoryId: 1,
      categoryName: 'عطور شرقية',
      supplierId: 1,
      supplierName: 'شركة العطور الفرنسية',
      defaultPurchasePrice: 180,
      sellingPrice: 300,
      barcodeNumber: '100000000002',
      createdAtUtc: '2026-01-01',
      lastModifiedAtUtc: null
    }
  ];

  const sampleBarcodeLookup: BarcodeLookupDto = {
    productId: 1,
    productName: 'عطر يونس الملكي فاخر',
    categoryId: 1,
    categoryName: 'عطور شرقية',
    supplierId: 1,
    supplierName: 'شركة العطور الفرنسية',
    sellingPrice: 250,
    defaultPurchasePrice: 150,
    barcodeNumber: '100000000001'
  };

  beforeEach(async () => {
    mockProductsService = jasmine.createSpyObj('ProductsService', ['getProducts', 'lookupBarcode']);
    mockToastService = jasmine.createSpyObj('ToastService', ['showError', 'showSuccess']);

    await TestBed.configureTestingModule({
      imports: [ProductSearchComponent],
      providers: [
        { provide: ProductsService, useValue: mockProductsService },
        { provide: ToastService, useValue: mockToastService },
        BarcodeScannerService
      ]
    }).compileComponents();

    barcodeScannerService = TestBed.inject(BarcodeScannerService);
    fixture = TestBed.createComponent(ProductSearchComponent);
    component = fixture.componentInstance;
    component.playAudioFeedback = false; // Disable audio in tests
    fixture.detectChanges();
  });

  it('should create the product search component', () => {
    expect(component).toBeTruthy();
  });

  describe('Product Name Search & Autocomplete', () => {
    it('should trigger debounced search and display results when user types 2 or more characters', fakeAsync(() => {
      mockProductsService.getProducts.and.returnValue(of(sampleProducts));

      component.onInputChange({ target: { value: 'عطر' } } as unknown as Event);
      expect(component.searchQuery()).toBe('عطر');

      // Before debounce time, no API call
      tick(100);
      expect(mockProductsService.getProducts).not.toHaveBeenCalled();

      // After debounce time (220ms)
      tick(150);
      expect(mockProductsService.getProducts).toHaveBeenCalledWith('عطر');
      expect(component.searchResults().length).toBe(2);
      expect(component.isOpen()).toBeTrue();
      expect(component.activeIndex()).toBe(0);
    }));

    it('should close dropdown and clear results if query is less than 2 characters', fakeAsync(() => {
      component.onInputChange({ target: { value: 'ع' } } as unknown as Event);
      tick(300);

      expect(mockProductsService.getProducts).not.toHaveBeenCalled();
      expect(component.searchResults().length).toBe(0);
      expect(component.isOpen()).toBeFalse();
    }));

    it('should allow user to navigate dropdown results using ArrowDown and ArrowUp keys', fakeAsync(() => {
      mockProductsService.getProducts.and.returnValue(of(sampleProducts));
      component.onInputChange({ target: { value: 'عطر' } } as unknown as Event);
      tick(300);

      expect(component.activeIndex()).toBe(0);

      // Press ArrowDown
      component.onKeydown(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
      expect(component.activeIndex()).toBe(1);

      // Press ArrowDown again (loops back to 0)
      component.onKeydown(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
      expect(component.activeIndex()).toBe(0);

      // Press ArrowUp (loops to last)
      component.onKeydown(new KeyboardEvent('keydown', { key: 'ArrowUp' }));
      expect(component.activeIndex()).toBe(1);
    }));

    it('should select active product when pressing Enter', fakeAsync(() => {
      spyOn(component.productSelect, 'emit');
      mockProductsService.getProducts.and.returnValue(of(sampleProducts));

      component.onInputChange({ target: { value: 'عطر' } } as unknown as Event);
      tick(300);

      component.activeIndex.set(1); // Point to second product
      component.onKeydown(new KeyboardEvent('keydown', { key: 'Enter' }));

      expect(component.productSelect.emit).toHaveBeenCalledWith(sampleProducts[1]);
      // Should auto clear
      expect(component.searchQuery()).toBe('');
      expect(component.isOpen()).toBeFalse();
    }));
  });

  describe('Barcode Scanning', () => {
    it('should immediately lookup product when hardware scanner emits barcode', fakeAsync(() => {
      spyOn(component.productSelect, 'emit');
      mockProductsService.lookupBarcode.and.returnValue(of(sampleBarcodeLookup));

      barcodeScannerService.simulateScan('100000000001');
      tick();

      expect(mockProductsService.lookupBarcode).toHaveBeenCalledWith('100000000001');
      expect(component.productSelect.emit).toHaveBeenCalledWith(jasmine.objectContaining({
        id: 1,
        name: 'عطر يونس الملكي فاخر',
        sellingPrice: 250,
        barcodeNumber: '100000000001'
      }));
      // Cleared for next consecutive scan
      expect(component.searchQuery()).toBe('');
    }));

    it('should support consecutive barcode scans without manual clicks', fakeAsync(() => {
      spyOn(component.productSelect, 'emit');
      mockProductsService.lookupBarcode.and.returnValue(of(sampleBarcodeLookup));

      // Scan 1
      barcodeScannerService.simulateScan('100000000001');
      tick();
      expect(component.productSelect.emit).toHaveBeenCalledTimes(1);
      expect(component.searchQuery()).toBe('');

      // Scan 2
      barcodeScannerService.simulateScan('100000000001');
      tick();
      expect(component.productSelect.emit).toHaveBeenCalledTimes(2);
      expect(component.searchQuery()).toBe('');
    }));

    it('should never create a new product when an unknown barcode is scanned', fakeAsync(() => {
      spyOn(component.productSelect, 'emit');
      spyOn(component.unknownBarcode, 'emit');
      mockProductsService.lookupBarcode.and.returnValue(throwError(() => ({ status: 404 })));
      mockProductsService.getProducts.and.returnValue(of([])); // Not found in products either

      barcodeScannerService.simulateScan('999999999999');
      tick();

      expect(component.productSelect.emit).not.toHaveBeenCalled();
      expect(component.unknownBarcode.emit).toHaveBeenCalledWith('999999999999');
      expect(mockToastService.showError).toHaveBeenCalledWith('الباركود [999999999999] غير مسجل في دليل المنتجات');
      expect(component.unknownBarcodeError()).toBe('999999999999');
    }));
  });
});
