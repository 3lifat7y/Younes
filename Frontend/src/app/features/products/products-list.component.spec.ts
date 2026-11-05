import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { signal as ngSignal } from '@angular/core';
import { ProductsListComponent } from './products-list.component';
import { ProductsService } from '../../core/services/products.service';
import { CategoriesService } from '../../core/services/categories.service';
import { SuppliersService } from '../../core/services/suppliers.service';
import { ToastService } from '../../core/services/toast.service';
import { ProductDto } from '../../core/models/product.models';

describe('ProductsListComponent', () => {
  let component: ProductsListComponent;
  let fixture: ComponentFixture<ProductsListComponent>;
  let productsServiceSpy: jasmine.SpyObj<ProductsService>;
  let categoriesServiceSpy: jasmine.SpyObj<CategoriesService>;
  let suppliersServiceSpy: jasmine.SpyObj<SuppliersService>;
  let toastServiceSpy: jasmine.SpyObj<ToastService>;

  const mockProducts: ProductDto[] = [
    {
      id: 1,
      name: 'عطر رويال عود 100مل',
      categoryId: 1,
      categoryName: 'عطور شرقية',
      supplierId: 2,
      supplierName: 'شركة الأمل',
      defaultPurchasePrice: 550,
      sellingPrice: 850,
      barcodeNumber: '100001',
      createdAtUtc: '2026-11-01T10:00:00Z',
      lastModifiedAtUtc: null
    }
  ];

  beforeEach(async () => {
    productsServiceSpy = jasmine.createSpyObj('ProductsService', [
      'getProducts',
      'generateBarcode',
      'deleteProduct'
    ], {
      products: ngSignal(mockProducts),
      isLoading: ngSignal(false)
    });

    categoriesServiceSpy = jasmine.createSpyObj('CategoriesService', ['getLookup'], {
      lookupCategories: ngSignal([{ id: 1, name: 'عطور شرقية' }])
    });

    suppliersServiceSpy = jasmine.createSpyObj('SuppliersService', ['getLookup'], {
      lookupSuppliers: ngSignal([{ id: 2, name: 'شركة الأمل' }])
    });

    toastServiceSpy = jasmine.createSpyObj('ToastService', ['showSuccess', 'showError']);

    productsServiceSpy.getProducts.and.returnValue(of(mockProducts));
    categoriesServiceSpy.getLookup.and.returnValue(of([{ id: 1, name: 'عطور شرقية' }]));
    suppliersServiceSpy.getLookup.and.returnValue(of([{ id: 2, name: 'شركة الأمل' }]));

    await TestBed.configureTestingModule({
      imports: [ProductsListComponent],
      providers: [
        provideRouter([]),
        { provide: ProductsService, useValue: productsServiceSpy },
        { provide: CategoriesService, useValue: categoriesServiceSpy },
        { provide: SuppliersService, useValue: suppliersServiceSpy },
        { provide: ToastService, useValue: toastServiceSpy }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(ProductsListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create the component and fetch products on init', () => {
    expect(component).toBeTruthy();
    expect(productsServiceSpy.getProducts).toHaveBeenCalled();
    expect(component.products().length).toBe(1);
  });

  it('should trigger debounced search on input change', fakeAsync(() => {
    component.onSearchChange('عود');
    expect(component.searchTerm()).toBe('عود');

    tick(350);
    expect(productsServiceSpy.getProducts).toHaveBeenCalledWith('عود', null, null);
  }));

  it('should filter by category and supplier', () => {
    component.onCategoryChange(1);
    expect(component.selectedCategoryId()).toBe(1);
    expect(productsServiceSpy.getProducts).toHaveBeenCalledWith('', 1, null);

    component.onSupplierChange(2);
    expect(component.selectedSupplierId()).toBe(2);
    expect(productsServiceSpy.getProducts).toHaveBeenCalledWith('', 1, 2);
  });

  it('should clear all filters', () => {
    component.searchTerm.set('عود');
    component.selectedCategoryId.set(1);
    component.selectedSupplierId.set(2);

    component.clearFilters();

    expect(component.searchTerm()).toBe('');
    expect(component.selectedCategoryId()).toBeNull();
    expect(component.selectedSupplierId()).toBeNull();
  });

  it('should open print label modal with selected product ID', () => {
    component.openPrintModal(42);

    expect(component.selectedPrintProductId()).toBe(42);
    expect(component.isPrintModalOpen()).toBeTrue();
  });

  it('should confirm and execute soft delete on product', () => {
    productsServiceSpy.deleteProduct.and.returnValue(of(undefined));

    component.confirmDelete(mockProducts[0]);
    expect(component.isDeleteModalOpen()).toBeTrue();
    expect(component.productToDelete()).toEqual(mockProducts[0]);

    component.executeDelete();

    expect(productsServiceSpy.deleteProduct).toHaveBeenCalledWith(1);
    expect(toastServiceSpy.showSuccess).toHaveBeenCalled();
    expect(component.isDeleteModalOpen()).toBeFalse();
  });
});
