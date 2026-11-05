# Screen Implementation Plan: Product Edit Screen
## Younes Perfumes & Cosmetics POS System (يونس للعطور ومستحضرات التجميل)

**Document Reference:** `Implementation-Plans/Frontend/10-PRODUCTS/SCREENS/PRODUCT-EDIT-SCREEN.md`  
**Module:** Products Catalog (`10-PRODUCTS`)  
**Screen Name:** Edit Product Commercial Information  
**Route:** `/products/:id/edit` (or Modal Dialog)  
**Author:** Senior Frontend Architect & Catalog Specialist  
**Date:** November 5, 2026  
**Status:** Approved Implementation Plan  

---

## A. Screen Overview

- **Screen Name**: Product Edit Screen (`ProductEditComponent` — `product-edit.component.ts`)
- **Module**: Products Catalog
- **Purpose**: Enables updating the commercial attributes of an existing product (Name, Category, Supplier, Default Purchase Price, and Selling Price). Barcodes and stock quantities cannot be arbitrarily modified here, preserving system invariants.
- **Route**: `/products/:id/edit` (or Modal Dialog).
- **User Roles**: Single system role `Admin` assigned to all authenticated sessions.
- **Requirement References**: `REQ-PRD-01`, `DEC-01`, `DEC-10`, `DEC-12`.

---

## B. Screen Structure

```text
+-------------------------------------------------------------------------+
| [MODAL / FORM HEADER]                                                   |
| - Title: تعديل بيانات المنتج: عطر رويال عود 100مل                        |
| - Close Button: [X]                                                     |
+-------------------------------------------------------------------------+
| [PRODUCT EDIT FORM]                                                     |
|                                                                         |
|  اسم المنتج / العطر (Product Name) *                                    |
|  [ عطر رويال عود فاخر 100مل                                           ] |
|                                                                         |
|  التصنيف (Category) *                      المورد (Supplier) *          |
|  [ عطور شرقية                       v ]   [ شركة الأمل للتوريدات   v ]  |
|                                                                         |
|  سعر الشراء الافتراضي (ج.م) *              سعر البيع للجمهور (ج.م) *    |
|  [ 550.00                             ]   [ 890.00                   ]  |
|                                                                         |
|  +-------------------------------------------------------------------+  |
|  | الباركود المرتبط الحالي: 100001 (كود 128)                          |  |
|  | [ملاحظة]: لتغيير أو استبدال الباركود، استخدم نافذة استبدال الباركود |  |
|  | المخصصة لأرشفة الرمز القديم ومنع إعادة استخدامه (DEC-10).          |  |
|  +-------------------------------------------------------------------+  |
|                                                                         |
|  [ إلغاء ]                               [ حفظ التعديلات (Save Changes) ]|
+-------------------------------------------------------------------------+
```

---

## C. Design Requirements

- **Surface**: Muted Purple background (`#30213D`), Purple Border (`#453157`), rounded $16\text{ px}$.
- **Inputs**: Dark Purple background (`#1C1426`), Off White text (`#F4EFF8`), focus ring in Golden Yellow (`#F2BE45`).
- **Submit Button**: Golden Yellow (`#F2BE45`) with Dark Purple text (`#1C1426`).

---

## D. User Interactions

1. **Form Pre-population**: Loads existing values from `GET /api/v1/products/{id}`.
2. **Editing Fields**: Modify name, category, supplier, or pricing.
3. **Submitting Changes**: Sends `PUT /api/v1/products/{id}`. On success:
   - Displays toast: "تم تحديث بيانات المنتج بنجاح".
   - Closes modal and updates products cache.

---

## E. Data Requirements

### API Contract:
- **HTTP Method**: `PUT`
- **Endpoint**: `/api/v1/products/{id}`
- **Request Body (`UpdateProductRequest`)**:
  ```json
  {
    "name": "عطر رويال عود فاخر 100مل",
    "categoryId": 2,
    "supplierId": 5,
    "defaultPurchasePrice": 550.00,
    "sellingPrice": 890.00
  }
  ```
- **Response Body (`ProductDto`)**: Updated product record.

---

## F. Validation & Historical Immutability

- **Price Mutation Safety (REQ-SAL-09)**: Updating `sellingPrice` here does NOT alter historical past completed sales invoices; past invoices retain frozen unit price snapshots.
- **Selling Price Validation**: Must be $> 0.00$.
- **Purchase Price Validation**: Must be $\ge 0.00$.

---

## G. Screen States

1. **Loading**: Form fields display skeleton placeholders until product data arrives.
2. **Success**: Form prefilled with existing values.
3. **Submitting**: Submit button displays gold loading spinner.
4. **Error**: Displays validation error or 409 conflict message (e.g. if name is duplicate).

---

## H. Dependencies

- **Components**: `<app-button>`, `<app-input>`, `<app-select>`, `<app-modal>`.
- **Services**: `ProductsService`, `CategoriesService`, `SuppliersService`.

---

## I. Implementation Tasks

1. **Task 10-03-01**: Build `ProductEditComponent` (`product-edit.component.ts`) prefilling Reactive Form values via `ProductsService`.
2. **Task 10-03-02**: Integrate `PUT /api/v1/products/{id}` update method.
3. **Task 10-03-03**: Verify historical sales invoice prices remain unchanged after catalog price update.

---

## J. Acceptance Criteria

- Product attributes update cleanly in catalog.
- Past completed sales invoices retain their original selling price snapshot.
- Barcode number is non-editable in this form.
