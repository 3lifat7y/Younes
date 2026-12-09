import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SimpleReceiptModalComponent } from './simple-receipt-modal.component';
import { SimpleSalesReceiptDto } from '../../core/models/pos.models';
import { PrintManagerService } from '../../core/services/print-manager.service';
import { PrintAgentService } from '../../core/services/print-agent.service';

describe('SimpleReceiptModalComponent (Native Browser Printing)', () => {
  let component: SimpleReceiptModalComponent;
  let fixture: ComponentFixture<SimpleReceiptModalComponent>;

  let mockPrintManager: {
    printThermalReceipt: jasmine.Spy;
  };

  const mockReceipt: SimpleSalesReceiptDto = {
    storeName: 'يونس للعطور ومستحضرات التجميل',
    invoiceNumber: 'INV-20261106-001',
    dateTimeLocal: '06/11/2026 00:10',
    items: [
      { productName: 'عطر رويال عود 100مل', quantity: 2, unitSellingPrice: 850 },
      { productName: 'مسك الختام 50مل', quantity: 1, unitSellingPrice: 450 }
    ],
    totalAmount: 2150,
    paidAmount: 2000,
    remainingAmount: 150
  };

  beforeEach(async () => {
    mockPrintManager = {
      printThermalReceipt: jasmine.createSpy('printThermalReceipt')
    };

    await TestBed.configureTestingModule({
      imports: [SimpleReceiptModalComponent],
      providers: [
        { provide: PrintManagerService, useValue: mockPrintManager },
        {
          provide: PrintAgentService,
          useValue: {
            isAvailable: () => false,
            checkHealth: jasmine.createSpy('checkHealth').and.resolveTo(false)
          }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(SimpleReceiptModalComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('isOpen', true);
    fixture.componentRef.setInput('receipt', mockReceipt);
    fixture.detectChanges();
  });

  it('should create and display 9-field thermal receipt', () => {
    expect(component).toBeTruthy();
    expect(component.receipt()).toEqual(mockReceipt);
    expect(component.receipt()?.storeName).toBe('يونس للعطور ومستحضرات التجميل');
    expect(component.receipt()?.items.length).toBe(2);
    expect(component.receipt()?.totalAmount).toBe(2150);
  });

  it('should trigger native browser print via PrintManagerService on printReceipt()', async () => {
    await component.printReceipt();
    expect(mockPrintManager.printThermalReceipt).toHaveBeenCalledWith('thermal-receipt-isolated-container');
  });

  it('should have only ONE receipt print button labeled "طباعة الإيصال (80مم)" and NO duplicate browser print button', () => {
    const element: HTMLElement = fixture.nativeElement;

    // Confirm the single official print button exists
    const officialPrintBtn = element.querySelector('#confirm-print-thermal-receipt-btn');
    expect(officialPrintBtn).toBeTruthy();
    expect(officialPrintBtn?.textContent).toContain('طباعة الإيصال (80مم)');

    // Confirm the duplicate button is completely removed
    const duplicateBrowserPrintBtn = element.querySelector('#manual-browser-print-btn');
    expect(duplicateBrowserPrintBtn).toBeNull();
    expect(element.textContent).not.toContain('طباعة عبر المتصفح');
  });

  it('should trigger print when clicking the official print button', () => {
    spyOn(component, 'printReceipt');
    const element: HTMLElement = fixture.nativeElement;
    const printBtn = element.querySelector('#confirm-print-thermal-receipt-btn') as HTMLButtonElement;
    expect(printBtn).toBeTruthy();
    printBtn.click();
    expect(component.printReceipt).toHaveBeenCalled();
  });

  it('should emit closed event on onClose', () => {
    spyOn(component.closed, 'emit');
    component.onClose();
    expect(component.closed.emit).toHaveBeenCalled();
  });

  it('should emit newSale event on onNewSale', () => {
    spyOn(component.newSale, 'emit');
    component.onNewSale();
    expect(component.newSale.emit).toHaveBeenCalled();
  });

  it('should render "معاملة بيع جديدة" when isCompletedSale is true', () => {
    fixture.componentRef.setInput('isCompletedSale', true);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('معاملة بيع جديدة');
  });

  it('should render "العودة للفاتورة" when isCompletedSale is false', () => {
    fixture.componentRef.setInput('isCompletedSale', false);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('العودة للفاتورة');
  });

  it('should display customer name row when customerName is provided and omit it when null', () => {
    expect(fixture.nativeElement.textContent).not.toContain('العميل:');

    fixture.componentRef.setInput('receipt', {
      ...mockReceipt,
      customerName: 'أحمد يونس'
    });
    fixture.detectChanges();

    const preview = fixture.nativeElement.querySelector('#printable-thermal-receipt') as HTMLElement;
    const isolated = fixture.nativeElement.querySelector('#thermal-receipt-isolated-container') as HTMLElement;
    expect(preview.textContent).toContain('العميل:');
    expect(preview.textContent).toContain('أحمد يونس');
    expect(isolated.textContent).toContain('العميل:');
    expect(isolated.textContent).toContain('أحمد يونس');
  });
});
