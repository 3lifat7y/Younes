# Products & Barcode Engine Master Implementation Plan
## Younes Perfumes & Cosmetics POS System (يونس للعطور ومستحضرات التجميل)

**Document Reference:** `Implementation-Plans/Frontend/10-PRODUCTS/PRODUCTS-MASTER-PLAN.md`  
**Module:** Products Catalog & Barcode Engine (`10-PRODUCTS`)  
**Author:** Senior Frontend Architect & Catalog Specialist  
**Date:** November 5, 2026  
**Status:** Approved Master Plan  

---

## 1. Overview & Core Invariants

The Products Module manages master catalog items and the sequential Code 128 barcode engine for Younes Perfumes & Cosmetics.

```mermaid
graph TD
    PROD_CREATE["1. Create Product<br>(Name, Supplier, Category, DefaultPurchasePrice, SellingPrice)<br>NO stock input! NO auto-barcode! (DEC-11)"] --> PROD_EXIST["Product Created in DB<br>(No Inventory Record, No Barcode)"]
    
    PROD_EXIST --> BARCODE_GEN["2. Generate Barcode Action<br>(POST /api/v1/products/{id}/barcode)"]
    
    BARCODE_GEN --> SEQ_CODE["Sequential Code 128 Number Generated<br>(e.g. 100001, 100002...) (DEC-02, DEC-03)<br>Permanently Reserved in BarcodeReservations (DEC-10)"]
    
    SEQ_CODE --> LABEL_PRINT["3. Print Barcode Label Modal<br>(DEC-01: Product Name, Selling Price, Image, Number)<br>Supplier & Purchase Price STRICTLY EXCLUDED"]
    
    SEQ_CODE --> REPLACE_BARCODE["4. Replace Barcode Triggered"]
    REPLACE_BARCODE --> CONFIRM_MODAL["Confirmation Modal Required<br>(Archives old code to BarcodeHistories,<br>Permanent reservation prevents reuse across products)"]
```

### Core Approved Invariants:
1. **Isolated Product Creation (DEC-11)**: Creating a product captures strictly: Name, Supplier, Category, Default Purchase Price, and Selling Price. It does NOT accept a stock quantity, does NOT create an inventory item, and does NOT auto-generate a barcode.
2. **Sequential Code 128 Barcodes (DEC-02 & DEC-03)**: Barcode numbers are generated sequentially (`100001`, `100002`...) using pure Code 128 symbology.
3. **Selling Price on Labels (DEC-01)**: Barcode labels display strictly 4 elements: Product Name, **Selling Price**, Barcode Image, and Barcode Number. Purchase Price and Supplier Name are strictly prohibited from appearing on barcode labels.
4. **Permanent Reservation & No Reuse (DEC-10)**: Barcode numbers are permanently registered in `BarcodeReservations`. Replaced barcodes are archived in `BarcodeHistories` and can never be reassigned. Replacing a barcode requires an explicit confirmation modal with an optional replacement reason.
5. **No Sourcing Brands (Backend Invariant)**: Sourcing relies entirely on `Supplier`. No `Brand` entity exists.

---

## 2. Screens in This Module

1. **[Products List Screen](file:///d:/Projects/Unes/Implementation-Plans/Frontend/10-PRODUCTS/SCREENS/PRODUCTS-LIST-SCREEN.md)**: Search, category/supplier filtering, catalog table, and quick actions.
2. **[Product Creation Screen](file:///d:/Projects/Unes/Implementation-Plans/Frontend/10-PRODUCTS/SCREENS/PRODUCT-CREATE-SCREEN.md)**: Product intake form adhering to Decision 11 isolation rules.
3. **[Product Edit Screen](file:///d:/Projects/Unes/Implementation-Plans/Frontend/10-PRODUCTS/SCREENS/PRODUCT-EDIT-SCREEN.md)**: Commercial attribute modification.
4. **[Product Details & Barcode View Screen](file:///d:/Projects/Unes/Implementation-Plans/Frontend/10-PRODUCTS/SCREENS/PRODUCT-DETAILS-SCREEN.md)**: Comprehensive profile, rendered barcode flacon showcase, and inventory linkage.
5. **[Barcode Thermal Label Print Modal](file:///d:/Projects/Unes/Implementation-Plans/Frontend/10-PRODUCTS/SCREENS/BARCODE-LABEL-PRINT-MODAL.md)**: Multi-copy thermal label preview enforcing Decision 01 (Selling Price only).
6. **[Barcode Replacement Confirmation Modal](file:///d:/Projects/Unes/Implementation-Plans/Frontend/10-PRODUCTS/SCREENS/BARCODE-REPLACEMENT-CONFIRMATION-MODAL.md)**: Guard modal enforcing Decisions 03 & 10 before archiving old barcodes.

---

## 3. Implementation Tasks

1. **Task 10-00-01**: Implement `ProductsService` (`products.service.ts`) calling all product CRUD, barcode generation, and barcode label endpoints via `HttpClient`.
2. **Task 10-00-02**: Build `ProductsListComponent` with dynamic category and supplier lookup filters using Signals.
3. **Task 10-00-03**: Build `ProductCreateComponent` with Reactive Form enforcing zero stock and zero manual barcode inputs (DEC-03, DEC-11).
4. **Task 10-00-04**: Build `BarcodeLabelPrintModalComponent` for thermal label rolls (DEC-01).
5. **Task 10-00-05**: Implement `BarcodeReplacementConfirmationModalComponent` handling historical archiving (DEC-10).

---

## 4. Acceptance Criteria

- Product creation has no stock quantity input and creates no stock.
- Barcode generation returns sequential numbers (`100001`...).
- Barcode label displays strictly the Selling Price, Name, Barcode Image, and Number. Purchase price and supplier are completely excluded.
- Barcode replacement archives previous code to history and assigns a new sequential code.
