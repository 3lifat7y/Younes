# Screen Implementation Plan: Product Details Screen
## Younes Perfumes & Cosmetics POS System (يونس للعطور ومستحضرات التجميل)

**Document Reference:** `Implementation-Plans/Frontend/10-PRODUCTS/SCREENS/PRODUCT-DETAILS-SCREEN.md`  
**Module:** Products Catalog (`10-PRODUCTS`)  
**Screen Name:** Product Profile & Barcode Flacon View  
**Route:** `/products/:id`  
**Author:** Senior Frontend Architect & Catalog Specialist  
**Date:** November 5, 2026  
**Status:** Approved Implementation Plan  

---

## A. Screen Overview

- **Screen Name**: Product Details Screen (`ProductDetailsComponent` — `product-details.component.ts`)
- **Module**: Products Catalog
- **Purpose**: Displays the full commercial and technical profile of a perfume product. Shows dynamic category and supplier relationships, pricing, physical stock availability (`/api/v1/inventory/by-product/{id}`), rendered Code 128 barcode flacon showcase, and actions to print barcode labels, generate/replace barcodes, or edit the product.
- **Route**: `/products/:id`
- **User Roles**: Single system role `Admin` assigned to all authenticated sessions.
- **Requirement References**: `REQ-PRD-06`, `REQ-PRD-10`, `DEC-01`, `DEC-02`, `DEC-03`, `DEC-10`, `DEC-11`.

---

## B. Screen Structure

```text
+-----------------------------------------------------------------------------------------+
| [PRODUCT DETAILS HEADER]                                                                |
| - Back Link: [<- العودة إلى دليل المنتجات]                                              |
| - Title: عطر رويال عود 100مل                                                            |
| - Quick Actions: [🏷️ طباعة ملصق الباركود]  [🔄 استبدال الباركود]  [✏️ تعديل المنتج]    |
+-----------------------------------------------------------------+-----------------------+
| [LEFT 60%: COMMERCIAL & STOCK ATTRIBUTES]                       | [RIGHT 40%: BARCODE]  |
|                                                                 |                       |
|  [COMMERCIAL PROFILE CARD]                                      | [ACTIVE BARCODE CARD] |
|  - اسم المنتج: عطر رويال عود 100مل                              |                       |
|  - التصنيف: عطور شرقية رجالية                                   |  رمز الباركود:        |
|  - المورد: شركة الأمل لتجارة وتوريد العطور                      |  100001               |
|                                                                 |  (كود 128 تسلسلي)     |
|  - سعر البيع للجمهور: 850.00 ج.م [مظلل بالذهب]                  |                       |
|  - سعر الشراء الافتراضي: 550.00 ج.م (للمدير فقط)                 |  [ CODE 128 IMAGE ]   |
|  - تاريخ الإضافة: 05 نوفمبر 2026                                |  ||| |||| || ||||||   |
|                                                                 |                       |
|  [PHYSICAL INVENTORY STATUS CARD]                               |  سعر البيع على الملصق:|
|  - الرصيد المتوفر في المخزن: 18 عبوة                            |  850.00 ج.م           |
|  - حالة المخزون: [متوفر في المخزن]                              |  (سعر الشراء محجوب    |
|  - تاريخ آخر تحديث مخزني: 05/11/2026 01:15 م                    |   تماماً - DEC-01)    |
|                                                                 |                       |
|  (إذا لم يتم استلامه بمشتريات يظهر: "غير مستلم بعد - DEC-11")  |  [ زر طباعة الملصق ]  |
+-----------------------------------------------------------------+-----------------------+
```

---

## C. Design Requirements

- **Canvas Background**: Deep Plum (`#100B18`).
- **Cards**: Muted Purple (`#30213D`) with Purple Border (`#453157`), rounded $16\text{ px}$.
- **Barcode Showcase Panel**: Dark Purple (`#1C1426`) with gold accent border (`border-[#F2BE45]/60`). Barcode image rendered with clean white background cutout for pure optical scanner contrast.
- **Selling Price Accent**: Bold $28\text{ px}$ Golden Yellow text (`#F2BE45`).

---

## D. User Interactions

1. **Print Barcode Label Button**: Opens the Barcode Thermal Label Print Modal preloaded with this product.
2. **Generate / Replace Barcode Button**:
   - If product has no barcode: calls `POST /api/v1/products/{id}/barcode` directly.
   - If product already has an active barcode: opens the Barcode Replacement Confirmation Modal.
3. **Edit Product Button**: Opens Product Edit dialog.
4. **Stock Card Click**: Navigates to `/inventory/:productId` for detailed stock auditing.

---

## E. Data Requirements

### API Contracts:
1. **Product Profile**: `GET /api/v1/products/{id}` $\rightarrow$ `ProductDto`.
2. **Barcode Label Payload**: `GET /api/v1/products/{id}/barcode/label` $\rightarrow$ `BarcodeLabelDto` (contains Base64 image and sequential number).
3. **Physical Stock**: `GET /api/v1/inventory/by-product/{id}` $\rightarrow$ `ProductStockDto` (returns 404 if unreceived per Decision 11).

---

## F. Validation & Invariants

- **Selling Price Exclusivity on Labels (DEC-01)**: The barcode display card strictly displays the Selling Price; purchase price is strictly excluded.
- **First-Receiving Stock Invariant (DEC-11)**: If `GET /api/v1/inventory/by-product/{id}` returns 404, the UI renders an amber badge: "المنتج مدرج في الدليل ولكنه غير مستلم بعد في المخزن — ينشأ المخزون عند تأكيد أول استلام مشتريات".

---

## G. Screen States

1. **Loading**: Skeleton placeholders for profile and barcode showcase.
2. **Success (Received Product)**: Shows stock count and active barcode.
3. **Success (Unreceived Product)**: Stock displays "غير مستلم بعد (DEC-11)".
4. **Success (No Barcode Yet)**: Barcode card displays prompt to generate initial barcode.

---

## H. Dependencies

- **Components**: `<app-button>`, `<app-card>`, `<app-badge>`, `<app-barcode-label-preview>`.
- **Modals**: `<app-barcode-label-print-modal>`, `<app-barcode-replacement-confirmation-modal>`.
- **Services**: `ProductsService`, `InventoryService`.

---

## I. Implementation Tasks

1. **Task 10-04-01**: Build `ProductDetailsComponent` (`product-details.component.ts`) split layout using Signals.
2. **Task 10-04-02**: Integrate product details and stock queries via `ProductsService` and `InventoryService`.
3. **Task 10-04-03**: Handle 404 unreceived stock state gracefully per Decision 11.
4. **Task 10-04-04**: Connect barcode generate and label print actions.

---

## J. Acceptance Criteria

- Product details display commercial prices, category, supplier, and rendered Code 128 barcode.
- Barcode label card strictly displays Selling Price and excludes Purchase Price.
- Unreceived products handle 404 gracefully with informative Decision 11 badge.
