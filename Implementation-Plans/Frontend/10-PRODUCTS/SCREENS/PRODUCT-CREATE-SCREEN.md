# Screen Implementation Plan: Product Creation Screen
## Younes Perfumes & Cosmetics POS System (يونس للعطور ومستحضرات التجميل)

**Document Reference:** `Implementation-Plans/Frontend/10-PRODUCTS/SCREENS/PRODUCT-CREATE-SCREEN.md`  
**Module:** Products Catalog (`10-PRODUCTS`)  
**Screen Name:** Create Product Form / Modal  
**Route:** `/products/create` (or Modal Dialog)  
**Author:** Senior Frontend Architect & Catalog Specialist  
**Date:** November 5, 2026  
**Status:** Approved Implementation Plan  

---

## A. Screen Overview

- **Screen Name**: Product Creation Screen (`ProductCreateComponent` — `product-create.component.ts`)
- **Module**: Products Catalog
- **Purpose**: Facilitates the isolated creation of a new commercial product in the master catalog. Strictly captures commercial attributes (Name, Category, Supplier, Default Purchase Price, Selling Price) without accepting initial stock quantities or manual barcode text, adhering strictly to **Decisions 03, 10, and 11**.
- **Route**: `/products/create` (or accessible via modal dialog over `/products`).
- **User Roles**: Single system role `Admin` assigned to all authenticated sessions.
- **Requirement References**: `REQ-PRD-01`, `REQ-PRD-02`, `REQ-PRD-03`, `REQ-PRD-04`, `REQ-PRD-05`, `DEC-01`, `DEC-03`, `DEC-11`, `DEC-12`.

---

## B. Screen Structure

```text
+-------------------------------------------------------------------------+
| [MODAL / FORM HEADER]                                                   |
| - Title: إضافة منتج جديد إلى الدليل (New Catalog Product)               |
| - Close Button: [X]                                                     |
+-------------------------------------------------------------------------+
| [PRODUCT INFORMATION FORM]                                              |
|                                                                         |
|  اسم المنتج / العطر (Product Name) *                                    |
|  [ عطر لافندر مسك 100مل                                               ] |
|                                                                         |
|  التصنيف (Category) *                      المورد (Supplier) *          |
|  [ عطور شرقية                       v ]   [ شركة الأمل للتوريدات   v ]  |
|  (+ إضافة تصنيف سريع)                      (+ إضافة مورد سريع)          |
|                                                                         |
|  سعر الشراء الافتراضي (ج.م) *              سعر البيع للجمهور (ج.م) *    |
|  [ 420.00                             ]   [ 650.00                   ]  |
|                                                                         |
|  +-------------------------------------------------------------------+  |
|  | [i] تنبيه النظام وقواعد العمل (DEC-11 & DEC-03):                   |  |
|  | - إنشاء المنتج لا يتضمن إدخال كمية المخزون (المخزون ينشأ عند أول   |  |
|  |   استلام فعلي من فاتورة المشتريات).                                 |  |
|  | - الباركود لا يتم إدخاله يدوياً؛ يتم توليده تسلسلياً (كود 128) عبر  |  |
|  |   زر التوليد بعد الحفظ.                                            |  |
|  +-------------------------------------------------------------------+  |
|                                                                         |
|  [ إلغاء (Cancel) ]              [ حفظ المنتج في الدليل (Save Product) ]|
+-------------------------------------------------------------------------+
```

---

## C. Design Requirements

- **Form Container**: Muted Purple background (`#30213D`), Purple Border (`#453157`), rounded $16\text{ px}$.
- **Inputs**: Dark Purple background (`#1C1426`), Off White text (`#F4EFF8`), focus ring in Golden Yellow (`#F2BE45`).
- **Notice Banner**: Dark Blue/Purple background (`#1E1B4B`), light indigo text (`#C7D2FE`), border (`#4338CA`).
- **Submit Button**: Golden Yellow (`#F2BE45`) with Dark Purple text (`#1C1426`), size `lg`.

---

## D. User Interactions

1. **Entering Name**: Cashier/Manager types commercial fragrance name ($\le 200$ chars).
2. **Selecting Category & Supplier**: Dynamic dropdowns populated from database lookups (`GET /api/v1/categories/lookup` and `GET /api/v1/suppliers/lookup`).
3. **Setting Commercial Prices**: Enter numeric values for Default Purchase Price and Selling Price in EGP.
4. **Submitting Form**: Submits `POST /api/v1/products`. On success:
   - Closes modal / redirects to `/products`.
   - Displays toast: "تمت إضافة المنتج بنجاح. يمكنك الآن توليد الباركود وطباعة الملصق".
   - Invalidates products list query cache.

---

## E. Data Requirements

### API Contract:
- **HTTP Method**: `POST`
- **Endpoint**: `/api/v1/products`
- **Request Body (`CreateProductCommand`)**:
  ```json
  {
    "name": "عطر لافندر مسك 100مل",
    "categoryId": 2,
    "supplierId": 5,
    "defaultPurchasePrice": 420.00,
    "sellingPrice": 650.00
  }
  ```
- **Response Body (`ProductDto`)**: Returns created product entity with null `barcodeNumber`.

---

## F. Validation & Invariants (Strict Mode)

- **Zero Stock Input (REQ-PRD-02 / DEC-11)**: The form strictly contains NO field for initial inventory quantity. Any attempt to inject quantity is rejected.
- **Zero Manual Barcode Input (REQ-PRD-03)**: The form contains NO field for manual barcode string.
- **Selling Price Rule**: Must be $> 0.00$.
- **Default Purchase Price Rule**: Must be $\ge 0.00$.
- **Category & Supplier Required**: Must select valid foreign keys.

---

## G. Screen States

1. **Initial**: Blank form; lookups loaded.
2. **Submitting**: Spinner on submit button: "جاري حفظ المنتج...".
3. **Success**: Form resets; product details or print label modal opens if user chooses.
4. **Validation Error**: High-contrast red error text below required fields.

---

## H. Dependencies

- **Components**: `<app-button>`, `<app-input>`, `<app-select>`, `<app-modal>`.
- **Services**: `ProductsService`, `CategoriesService`, `SuppliersService`.

---

## I. Implementation Tasks

1. **Task 10-02-01**: Build `ProductCreateComponent` (`product-create.component.ts`) using Angular Reactive Forms (`FormGroup`).
2. **Task 10-02-02**: Enforce strict isolation controls (no quantity, no manual barcode per DEC-03 and DEC-11).
3. **Task 10-02-03**: Integrate `POST /api/v1/products` via `ProductsService`.

---

## J. Acceptance Criteria

- Product is created successfully with valid Category and Supplier IDs.
- Creation form strictly excludes stock quantity and barcode inputs.
- Product created has zero initial inventory until purchase receiving occurs (Decision 11).
