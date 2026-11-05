# Screen Implementation Plan: Purchase Invoice Details Screen
## Younes Perfumes & Cosmetics POS System (يونس للعطور ومستحضرات التجميل)

**Document Reference:** `Implementation-Plans/Frontend/15-PURCHASES/SCREENS/PURCHASE-DETAILS-SCREEN.md`  
**Module:** Purchases & Receiving (`15-PURCHASES`)  
**Screen Name:** Purchase Invoice Details & Audit View  
**Route:** `/purchases/:id`  
**Author:** Senior Frontend Architect & Inventory Specialist  
**Date:** November 5, 2026  
**Status:** Approved Implementation Plan  

---

## A. Screen Overview

- **Screen Name**: Purchase Invoice Details Screen (`PurchaseDetailsComponent` — `purchase-details.component.ts`)
- **Module:** Purchases
- **Purpose**: Displays the complete frozen snapshot of a supplier purchase invoice. Exposes line items, received timestamps, supplier details, and cancellation audit information. Serves as the launch point for confirming receiving on drafts, or initiating Admin-only reversible cancellation on received invoices per **Decisions 06 and 09**.
- **Route**: `/purchases/:id`
- **User Roles**: Authenticated POS Operators (All authenticated sessions hold the system role `Admin`).
- **Requirement References**: `REQ-PUR-01`, `REQ-PUR-03`, `REQ-PUR-05`, `REQ-PUR-06`, `DEC-05`, `DEC-06`, `DEC-09`, `DEC-11`.

---

## B. Screen Structure

```text
+-----------------------------------------------------------------------------------------+
| [PURCHASE DETAILS HEADER]                                                               |
| - Back Link: [<- العودة إلى قائمة المشتريات]                                            |
| - Title: تفاصيل فاتورة مشتريات: PI-2026-0091                                           |
| - Status Badge: [مستلمة - في المخزن]                                                    |
| - Contextual Actions:                                                                   |
|   - If Draft:    [📦 تأكيد الاستلام]  [✏️ تعديل المسودة]  [🗑️ حذف المسودة]             |
|   - If Received: [✏️ تعديل]            [🚫 إلغاء الاستلام وعكس المخزون (DEC-06)]         |
+-----------------------------------------------------------------------------------------+
| [INVOICE METADATA PANEL] (Muted Purple Card)                                            |
|                                                                                         |
|  المورد: شركة الأمل لتوريد العطور ومستحضرات التجميل                                     |
|  تاريخ إصدار الفاتورة: 04 نوفمبر 2026                                                   |
|  تاريخ تأكيد الاستلام الفعلي: 04 نوفمبر 2026، 02:30 م (بتوقيت القاهرة)                   |
|                                                                                         |
|  [في حال الإلغاء يظهر شريط أحمر]:                                                       |
|  تم إلغاء هذه الفاتورة بواسطة: المشغّل (System) | التاريخ: 05/11/2026                   |
|  سبب الإلغاء: تم توريد بضاعة تالفة بالخطأ وإعادتها للمورد                               |
+-----------------------------------------------------------------------------------------+
| [PURCHASE LINE ITEMS TABLE] (Decision 06: Frozen actual purchase unit prices)           |
| +-------------------------------------------------------------------------------------+ |
| | # | اسم المنتج (في الدليل) | الكمية المستلمة | سعر الشراء الفعلي للوحدة | إجمالي البند| |
| |---+------------------------+-----------------+--------------------------+-------------| |
| | 1 | عطر رويال عود 100مل    | 20 عبوة         | 520.00 ج.م               | 10,400.00 ج | |
| | 2 | مسك الختام 50مل        | 50 عبوة         | 260.00 ج.م               | 13,000.00 ج | |
| +-------------------------------------------------------------------------------------+ |
|                                                                                         |
|  إجمالي قيمة الفاتورة: 23,400.00 ج.م   |   إجمالي الكميات الموردة: 70 عبوة              |
+-----------------------------------------------------------------------------------------+
```

---

## C. Design Requirements

- **Canvas Background**: Deep Plum (`#100B18`).
- **Cards & Surfaces**: Muted Purple (`#30213D`), Purple Border (`#453157`), rounded $16\text{ px}$.
- **Status Badges**:
  - `Draft`: Amber (`#78350F` / `#FCD34D`).
  - `Received`: Green (`#14532D` / `#4ADE80`).
  - `Cancelled`: Red (`#7F1D1D` / `#FCA5A5`).
- **Admin Action Alert**: Purple/Gold pill indicating Admin-only capabilities.

---

## D. User Interactions

1. **Confirm Receiving (Draft Invoices)**: Triggers `POST /api/v1/purchases/{id}/confirm-receiving`.
2. **Delete Draft (Draft Invoices)**: Calls `DELETE /api/v1/purchases/{id}` (allowed per Decision 06).
3. **Cancel Invoice (Received Invoices)**: Opens `PurchaseCancelModal` requiring reason and stock reversal check (Decisions 06 & 09).
4. **Attempting Delete on Received**: Delete button is disabled with tooltip: "لا يمكن حذف الفواتير المستلمة؛ استخدم خيار الإلغاء بدلاً من ذلك (DEC-06)".

---

## E. Data Requirements

### API Contract:
- **HTTP Method**: `GET`
- **Endpoint**: `/api/v1/purchases/{id}`
- **Response Body (`PurchaseInvoiceDto`)**:
  ```json
  {
    "id": 91,
    "invoiceNumber": "PI-2026-0091",
    "supplierId": 5,
    "supplierName": "شركة الأمل للعطور",
    "invoiceDate": "2026-11-04T00:00:00Z",
    "totalAmount": 23400.00,
    "status": "Received",
    "receivedAtUtc": "2026-11-04T12:30:00Z",
    "cancelledAtUtc": null,
    "cancelledByUserId": null,
    "cancellationReason": null,
    "items": [
      {
        "id": 142,
        "productId": 4,
        "productName": "عطر رويال عود 100مل",
        "quantity": 20,
        "actualPurchasePricePerUnit": 520.00,
        "lineTotal": 10400.00
      }
    ]
  }
  ```

---

## F. Validation & Access Guards (Decisions 06 & 09)

- **Access Enforcement**: Protected by system authentication; all authenticated sessions hold the system role `Admin` and can trigger the cancellation modal on received invoices.
- **Stock Reversal Invariant**: When an invoice is cancelled, the UI warns that stock will be deducted and verifies available quantities.

---

## G. Screen States

1. **Loading**: Skeleton placeholder for metadata panel and line items table.
2. **Draft State**: Shows "Confirm Receiving", "Edit", and "Delete Draft" actions.
3. **Received State**: Shows "Cancel Purchase" action; delete button disabled.
4. **Cancelled State**: Displays cancellation audit banner with date and reason.

---

## H. Dependencies

- **Components**: `<app-data-table>`, `<app-button>`, `<app-badge>`, `<app-card>`.
- **Modals**: `<app-purchase-cancel-modal>`.
- **Services**: `PurchasesService`, `CairoDateService`.

---

## I. Implementation Tasks

1. **Task 15-03-01**: Build `PurchaseDetailsComponent` (`purchase-details.component.ts`) with dynamic metadata panel using Signals.
2. **Task 15-03-02**: Implement status-aware action button rendering.
3. **Task 15-03-03**: Integrate `PurchaseCancelModalComponent` opening on cancel trigger.

---

## J. Acceptance Criteria

- Displays frozen actual purchase unit prices and line totals.
- Accurately renders Received/Cancelled timestamps in Cairo local time.
- Deleting received invoices is strictly blocked; cancellation is restricted to authenticated sessions.
