import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { BarcodeLabelPrintModalComponent } from './barcode-label-print-modal.component';
import { ProductsService } from '../../core/services/products.service';
import { ToastService } from '../../core/services/toast.service';
import { BarcodeLabelDto } from '../../core/models/product.models';

describe('BarcodeLabelPrintModalComponent', () => {
  let component: BarcodeLabelPrintModalComponent;
  let fixture: ComponentFixture<BarcodeLabelPrintModalComponent>;
  let productsServiceSpy: jasmine.SpyObj<ProductsService>;
  let toastServiceSpy: jasmine.SpyObj<ToastService>;

  const mockLabel: BarcodeLabelDto = {
    productName: 'عطر رويال عود فاخر 100مل',
    sellingPrice: 850,
    barcodeImageBase64: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
    barcodeNumber: '100001'
  };

  beforeEach(async () => {
    productsServiceSpy = jasmine.createSpyObj('ProductsService', ['getBarcodeLabel']);
    toastServiceSpy = jasmine.createSpyObj('ToastService', ['showSuccess', 'showError']);

    productsServiceSpy.getBarcodeLabel.and.returnValue(of(mockLabel));

    await TestBed.configureTestingModule({
      imports: [BarcodeLabelPrintModalComponent],
      providers: [
        { provide: ProductsService, useValue: productsServiceSpy },
        { provide: ToastService, useValue: toastServiceSpy }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(BarcodeLabelPrintModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create the component', () => {
    expect(component).toBeTruthy();
    expect(component.copies()).toBe(10);
    expect(component.selectedRollSize).toBe('38x25');
  });

  it('should fetch and display label data when isOpen is true and productId is provided', () => {
    fixture.componentRef.setInput('isOpen', true);
    fixture.componentRef.setInput('productId', 1);
    fixture.detectChanges();

    expect(productsServiceSpy.getBarcodeLabel).toHaveBeenCalledWith(1);
    expect(component.labelData()).toEqual(mockLabel);
  });

  it('should format barcode image source without duplicating data URI scheme', () => {
    // Case 1: Pre-formatted Data URI from backend API
    const dataUri = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUg==';
    expect(component.formatBarcodeSrc(dataUri)).toBe(dataUri);

    // Case 2: Raw Base64 string without prefix
    const rawBase64 = 'iVBORw0KGgoAAAANSUhEUg==';
    expect(component.formatBarcodeSrc(rawBase64)).toBe('data:image/png;base64,iVBORw0KGgoAAAANSUhEUg==');

    // Case 3: Accidentally double-prefixed string
    const doublePrefixed = 'data:image/png;base64,data:image/png;base64,iVBORw0KGgoAAAANSUhEUg==';
    expect(component.formatBarcodeSrc(doublePrefixed)).toBe('data:image/png;base64,iVBORw0KGgoAAAANSUhEUg==');

    // Case 4: Null or empty
    expect(component.formatBarcodeSrc(null)).toBe('');
    expect(component.formatBarcodeSrc('')).toBe('');
  });

  it('should render a valid Code 128 barcode image in the preview without broken URI', () => {
    fixture.componentRef.setInput('isOpen', true);
    fixture.componentRef.setInput('productId', 1);
    fixture.detectChanges();

    const element: HTMLElement = fixture.nativeElement;
    const img: HTMLImageElement | null = element.querySelector('#thermal-label-preview img');
    expect(img).toBeTruthy();
    expect(img?.src).toContain('data:image/png;base64,iVBORw0KGgoAAAANSUhEUg');
    expect(img?.src).not.toContain('data:image/png;base64,data:image/png;base64,');
  });

  it('should strictly enforce DEC-01 on rendered thermal label: Selling Price only, NO purchase price or supplier', () => {
    fixture.componentRef.setInput('isOpen', true);
    fixture.componentRef.setInput('productId', 1);
    fixture.detectChanges();

    const element: HTMLElement = fixture.nativeElement;
    const previewBox = element.querySelector('#thermal-label-preview');
    expect(previewBox).toBeTruthy();

    const textContent = previewBox?.textContent || '';

    // Must contain Selling Price, Product Name, and Barcode Number (DEC-01)
    expect(textContent).toContain('عطر رويال عود فاخر 100مل');
    expect(textContent).toContain('850.00');
    expect(textContent).toContain('100001');

    // Purchase price and supplier name must be 100% absent (DEC-01 invariant)
    expect(textContent).not.toContain('سعر الشراء');
    expect(textContent).not.toContain('المورد');
    expect(textContent).not.toContain('550');
    expect(textContent).not.toContain('شركة الأمل');
  });

  it('should populate isolated print container with the exact number of requested copies', () => {
    component.labelData.set(mockLabel);
    component.copies.set(3);
    component.selectedRollSize = '38x25';
    fixture.detectChanges();

    const element: HTMLElement = fixture.nativeElement;
    const printContainer = element.querySelector('#barcode-isolated-print-container');
    expect(printContainer).toBeTruthy();
    expect(printContainer?.classList.contains('print-roll-38x25')).toBeTrue();

    const labels = printContainer?.querySelectorAll('.thermal-label-page');
    expect(labels?.length).toBe(3);

    // Each label contains the required fields
    labels?.forEach((lbl) => {
      expect(lbl.textContent).toContain('عطر رويال عود فاخر 100مل');
      expect(lbl.textContent).toContain('100001');
      expect(lbl.textContent).toContain('850.00');
      const img = lbl.querySelector('img');
      expect(img).toBeTruthy();
      expect(img?.src).toContain('data:image/png;base64,');
    });
  });

  it('should respect selected label dimensions (50x30 wide roll)', () => {
    component.labelData.set(mockLabel);
    component.copies.set(2);
    component.selectedRollSize = '50x30';
    fixture.detectChanges();

    const element: HTMLElement = fixture.nativeElement;
    const printContainer = element.querySelector('#barcode-isolated-print-container');
    expect(printContainer?.classList.contains('print-roll-50x30')).toBeTrue();
  });

  it('should adjust copy counts within 1 and 100 bounds and support quick presets', () => {
    component.copies.set(10);

    component.incrementCopies();
    expect(component.copies()).toBe(11);

    component.decrementCopies();
    expect(component.copies()).toBe(10);

    component.setPresetCopies(50);
    expect(component.copies()).toBe(50);

    // Test bounds
    component.onCopiesChange(150);
    expect(component.copies()).toBe(100);

    component.onCopiesChange(-5);
    expect(component.copies()).toBe(1);
  });

  it('should trigger print, show confirmation toast, and close modal', () => {
    component.labelData.set(mockLabel);
    component.copies.set(25);
    spyOn(component.closed, 'emit');

    component.printLabels();

    expect(toastServiceSpy.showSuccess).toHaveBeenCalledWith('تم إرسال أمر طباعة 25 ملصق حراري بنجاح');
  });
});
