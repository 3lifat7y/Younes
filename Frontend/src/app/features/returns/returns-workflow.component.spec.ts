import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { ReturnsWorkflowComponent } from './returns-workflow.component';
import { ReturnsService } from '../../core/services/returns.service';
import { ToastService } from '../../core/services/toast.service';
import { of } from 'rxjs';
import { SalesInvoiceDetailsDto } from '../../core/models/sales.models';

describe('ReturnsWorkflowComponent (GAP-01 Holding & Specification Screen)', () => {
  let component: ReturnsWorkflowComponent;
  let fixture: ComponentFixture<ReturnsWorkflowComponent>;
  let returnsServiceSpy: jasmine.SpyObj<ReturnsService>;
  let toastServiceSpy: jasmine.SpyObj<ToastService>;
  let router: Router;

  const mockInvoice: SalesInvoiceDetailsDto = {
    id: 101,
    invoiceNumber: 'INV-20261106-0001',
    invoiceDateTimeLocal: '2026-11-06 12:00:00',
    totalAmount: 1700.0,
    paidAmount: 1700.0,
    remainingAmount: 0.0,
    status: 'Completed',
    paymentStatus: 'Paid',
    customerName: 'عميل نقدي',
    items: [
      {
        productId: 10,
        productName: 'عطر يونس مسك',
        quantitySold: 2,
        sellingPricePerUnit: 850.0,
        lineTotal: 1700.0
      }
    ]
  };

  beforeEach(async () => {
    returnsServiceSpy = jasmine.createSpyObj('ReturnsService', ['lookupOriginalInvoice', 'clearSelection'], {
      isBackendReady: () => false,
      selectedInvoice: () => mockInvoice,
      isLoading: () => false,
      error: () => null,
      backendGapNotice: () => 'GAP-01'
    });
    returnsServiceSpy.lookupOriginalInvoice.and.returnValue(of(mockInvoice));

    toastServiceSpy = jasmine.createSpyObj('ToastService', ['showSuccess', 'showError', 'showWarning', 'showInfo']);

    await TestBed.configureTestingModule({
      imports: [ReturnsWorkflowComponent],
      providers: [
        provideRouter([]),
        { provide: ReturnsService, useValue: returnsServiceSpy },
        { provide: ToastService, useValue: toastServiceSpy }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(ReturnsWorkflowComponent);
    component = fixture.componentInstance;
    router = TestBed.inject(Router);
    spyOn(router, 'navigateByUrl');
    fixture.detectChanges();
  });

  it('should create component and render GAP-01 notice banner', () => {
    expect(component).toBeTruthy();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('GAP-01');
    expect(compiled.textContent).toContain('مرتجعات المبيعات واسترداد المبالغ');
  });

  it('should lookup original invoice and populate returnable items', () => {
    component.searchInvoiceId = 101;
    component.lookupInvoice();

    expect(returnsServiceSpy.lookupOriginalInvoice).toHaveBeenCalledWith(101);
    expect(component.returnItems().length).toBe(1);
    expect(component.returnItems()[0].productName).toBe('عطر يونس مسك');
    expect(component.returnItems()[0].quantitySold).toBe(2);
    expect(toastServiceSpy.showSuccess).toHaveBeenCalled();
  });

  it('should calculate refund total when item is selected and quantity modified', () => {
    component.searchInvoiceId = 101;
    component.lookupInvoice();

    const item = component.returnItems()[0];
    expect(component.totalRefundAmount()).toBe(0); // Unselected

    item.selected = true;
    component.onItemToggle(item);
    expect(component.totalRefundAmount()).toBe(850); // 1 * 850

    component.increaseQty(item);
    expect(item.quantityReturned).toBe(2);
    expect(component.totalRefundAmount()).toBe(1700); // 2 * 850

    // Should not exceed quantity sold (2)
    component.increaseQty(item);
    expect(item.quantityReturned).toBe(2);

    // Decrease
    component.decreaseQty(item);
    expect(item.quantityReturned).toBe(1);
    expect(component.totalRefundAmount()).toBe(850);

    // Should not decrease below 1
    component.decreaseQty(item);
    expect(item.quantityReturned).toBe(1);
  });

  it('should show warning toast explaining GAP-01 when onConfirmReturn is triggered', () => {
    component.onConfirmReturn();
    expect(toastServiceSpy.showWarning).toHaveBeenCalledWith(jasmine.stringMatching('GAP-01'));
  });
});
