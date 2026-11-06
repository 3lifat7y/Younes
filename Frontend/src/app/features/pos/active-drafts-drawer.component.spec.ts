import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActiveDraftsDrawerComponent } from './active-drafts-drawer.component';
import { PosService } from '../../core/services/pos.service';
import { ToastService } from '../../core/services/toast.service';
import { of } from 'rxjs';
import { SalesInvoiceDraftSummaryDto } from '../../core/models/pos.models';

describe('ActiveDraftsDrawerComponent', () => {
  let component: ActiveDraftsDrawerComponent;
  let fixture: ComponentFixture<ActiveDraftsDrawerComponent>;
  let posServiceSpy: jasmine.SpyObj<PosService>;
  let toastServiceSpy: jasmine.SpyObj<ToastService>;

  const mockDrafts: SalesInvoiceDraftSummaryDto[] = [
    {
      id: 104,
      invoiceNumber: 'INV-20261106-001',
      customerId: null,
      customerName: null,
      totalAmount: 1200,
      totalItems: 2,
      createdAtUtc: '2026-11-06T00:00:00Z'
    }
  ];

  beforeEach(async () => {
    posServiceSpy = jasmine.createSpyObj('PosService', ['getActiveDrafts', 'deleteDraft']);
    posServiceSpy.getActiveDrafts.and.returnValue(of(mockDrafts));

    toastServiceSpy = jasmine.createSpyObj('ToastService', ['showSuccess', 'showError']);

    await TestBed.configureTestingModule({
      imports: [ActiveDraftsDrawerComponent],
      providers: [
        { provide: PosService, useValue: posServiceSpy },
        { provide: ToastService, useValue: toastServiceSpy }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(ActiveDraftsDrawerComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('isOpen', true);
    fixture.detectChanges();
  });

  it('should load active drafts on init', () => {
    expect(component).toBeTruthy();
    expect(posServiceSpy.getActiveDrafts).toHaveBeenCalled();
    expect(component.drafts().length).toBe(1);
    expect(component.drafts()[0].invoiceNumber).toBe('INV-20261106-001');
  });

  it('should emit selectDraft on draft selection', () => {
    spyOn(component.selectDraft, 'emit');
    spyOn(component.closed, 'emit');

    component.onSelectDraft(104);

    expect(component.selectDraft.emit).toHaveBeenCalledWith(104);
    expect(component.closed.emit).toHaveBeenCalled();
  });

  it('should delete draft on confirmation', () => {
    spyOn(window, 'confirm').and.returnValue(true);
    posServiceSpy.deleteDraft.and.returnValue(of(undefined as unknown as void));

    component.deleteDraft(mockDrafts[0]);

    expect(posServiceSpy.deleteDraft).toHaveBeenCalledWith(104);
    expect(toastServiceSpy.showSuccess).toHaveBeenCalled();
  });
});
