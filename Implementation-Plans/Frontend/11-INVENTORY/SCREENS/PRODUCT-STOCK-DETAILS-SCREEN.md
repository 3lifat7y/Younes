# Screen Implementation Plan: Product Stock Details Screen
## Younes Perfumes & Cosmetics POS System (يونس للعطور ومستحضرات التجميل)

**Document Reference:** `Implementation-Plans/Frontend/11-INVENTORY/SCREENS/PRODUCT-STOCK-DETAILS-SCREEN.md`  
**Module:** Physical Inventory (`11-INVENTORY`)  
**Screen Name:** Single Product Stock Level & Movement Audit  
**Route:** `/inventory/:productId`  
**Author:** Senior Frontend Architect & Inventory Specialist  
**Date:** November 5, 2026  
**Status:** Approved Implementation Plan  

---

## A. Screen Overview

- **Screen Name**: Product Stock Details Screen (`ProductStockDetailsComponent` — `product-stock-details.component.ts`)
- **Module**: Physical Inventory
- **Purpose**: Displays the real-time physical inventory status for an individual perfume product. Exposes available stock quantity, last-updated timestamp, stock level indicator, and an architectural audit summary explaining the atomic stock lifecycle (initialized via Purchase Receiving, decreased via POS Sales Checkout, and reversed via Admin Purchase Cancellation).
- **Route**: `/inventory/:productId`
- **User Roles**: Single system role `Admin` assigned to all authenticated sessions.
- **Requirement References**: `REQ-INV-01`, `DEC-06`, `DEC-11`, `DEC-12`.

---

## B. Screen Structure

```text
+-------------------------------------------------------------------------+
| [STOCK DETAILS HEADER]                                                  |
| - Back Link: [<- العودة إلى قائمة المخزون]                              |
| - Title: الرصيد المخزني: عطر رويال عود 100مل                            |
+-------------------------------------------------------------------------+
| [REAL-TIME STOCK STATUS CARD]                                           |
|                                                                         |
|  الكمية المتوفرة حالياً للبيع:                                          |
|  18 عبوة                                                                |
|  [حالة المخزون: متوفر]                                                  |
|                                                                         |
|  تاريخ آخر حركة مخزنية: 05 نوفمبر 2026، 01:15 م (توقيت القاهرة)         |
+-------------------------------------------------------------------------+
| [INVENTORY LIFECYCLE & INVARIANTS AUDIT PANEL]                          |
|                                                                         |
|  قواعد حركة المخزون في نظام يونس للعطور:                                |
|  1. نشأة المخزون (DEC-11):                                              |
|     - ينشأ سجل المخزون فقط عند أول تأكيد استلام لفاتورة مشتريات.        |
|  2. الإضافة للمخزون:                                                    |
|     - استلامات المشتريات المؤكدة تزيد الرصيد المتوفر فوراً.             |
|  3. الخصم من المخزون:                                                   |
|     - إتمام عمليات البيع في الكاشير تخصم الرصيد ذرياً بشرط توفر الكمية. |
|  4. الإلغاء العكسي (DEC-06):                                            |
|     - إلغاء استلام المشتريات بواسطة المدير يعكس الكمية ذرياً،           |
|       ويرفض الإلغاء إذا كانت الكمية الناتجة ستصبح سالبة.                 |
|                                                                         |
|  [!] تنبيه: لا يوجد تعديل يدوي عشوائي للكميات لضمان دقة الرقابة المالية |
+-------------------------------------------------------------------------+
```

---

## C. Design Requirements

- **Canvas Background**: Deep Plum (`#100B18`).
- **Stock Counter Highlight**: Bold $48\text{ px}$ Golden Yellow text (`#F2BE45`).
- **Cards**: Muted Purple background (`#30213D`), Purple Border (`#453157`), rounded $16\text{ px}$.

---

## D. User Interactions

1. **Back to List**: Navigates back to `/inventory`.
2. **View Product Profile Link**: Navigates to `/products/:productId`.
3. **Refresh Stock**: Button to refetch latest database count (`refetch()`).

---

## E. Data Requirements

### API Contract:
- **HTTP Method**: `GET`
- **Endpoint**: `/api/v1/inventory/by-product/{productId}`
- **Response Body (`ProductStockDto`)**:
  ```json
  {
    "productId": 4,
    "productName": "عطر رويال عود 100مل",
    "availableQuantity": 18,
    "lastUpdatedUtc": "2026-11-05T13:15:00Z"
  }
  ```

---

## F. Validation & 404 Unreceived Handling (Decision 11)

- **Unreceived Product Handling**: If the product exists in the catalog but has never had a confirmed purchase receiving, the backend returns **404 Not Found**.
- **UI Treatment**: Instead of a generic error, the UI displays an educational information panel:
  - Title: "المنتج غير مستلم بعد في المخزن"
  - Description: "وفقاً للقرار المعتمد (DEC-11)، لا ينشأ سجل مخزني لهذا المنتج حتى يتم تسجيل أول استلام بضاعة عبر فاتورة مشتريات مؤكدة."
  - Action: "+ تسجيل فاتورة مشتريات لهذا المنتج" (navigates to `/purchases/create`).

---

## G. Screen States

1. **Loading**: Skeleton placeholder for stock counter.
2. **Success (Active Stock)**: Stock count and last updated Cairo timestamp rendered.
3. **404 State (DEC-11 Unreceived)**: Amber notice banner with purchase intake action.
4. **Network Error**: Red alert banner with retry button.

---

## H. Dependencies

- **Components**: `<app-card>`, `<app-button>`, `<app-badge>`.
- **Services**: `InventoryService`, `CairoDateService`.

---

## I. Implementation Tasks

1. **Task 11-02-01**: Build `ProductStockDetailsComponent` (`product-stock-details.component.ts`) with high-impact stock counter and Signals.
2. **Task 11-02-02**: Implement specific 404 handler explaining Decision 11.
3. **Task 11-02-03**: Display Cairo local time conversion for `lastUpdatedUtc` via `CairoDatePipe`.

---

## J. Acceptance Criteria

- Displays real-time stock quantity for received products.
- Gracefully intercepts 404 responses for unreceived products, rendering Decision 11 notice.
- No unauthorized manual stock adjustment controls are exposed.
