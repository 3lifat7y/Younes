# Screen Implementation Plan: Completed Sales Invoice Details Screen
## Younes Perfumes & Cosmetics POS System (يونس للعطور ومستحضرات التجميل)

**Document Reference:** `Implementation-Plans/Frontend/08-SALES/SCREENS/SALES-INVOICE-DETAILS-SCREEN.md`  
**Module:** Sales (`08-SALES`)  
**Screen Name:** Completed Sales Invoice Details  
**Route:** `/sales/:id` (or Dialog Overlay)  
**Author:** Senior Frontend Architect & Business Analyst  
**Date:** November 5, 2026  
**Status:** Approved Implementation Plan  

---

## A. Screen Overview

- **Screen Name**: Sales Invoice Details Screen (`SalesInvoiceDetailsComponent` — `sales-invoice-details.component.ts`)
- **Module**: Sales
- **Purpose**: Displays the complete frozen snapshot of a finalized sales invoice. Exposes product names and historical selling prices frozen at the time of checkout (immune to subsequent catalog price edits), transaction totals, payment status, customer association, and action buttons for thermal receipt reprinting and subsequent payment collection (if remaining balance exists).
- **Route**: `/sales/:id`
- **User Roles**: Single system role `Admin` assigned to all authenticated sessions.
- **Requirement References**: `REQ-SAL-07`, `REQ-SAL-08`, `REQ-SAL-09`, `DEC-07`, `DEC-08`, `DEC-12`.

---

## B. Screen Structure

```text
+-----------------------------------------------------------------------------------------+
| [INVOICE DETAILS HEADER]                                                                |
| - Back Link: [<- العودة إلى سجل المبيعات]                                               |
| - Title: تفاصيل فاتورة مبيعات: INV-20261105-0042                                        |
| - Status Badge: [مكتملة - مسددة جزئياً]                                                |
| - Actions: [🖨 إعادة طباعة الإيصال البسيط]   [💳 تحصيل المبلغ المتبقي (Sales Credit)]   |
+-----------------------------------------------------------------------------------------+
| [INVOICE METADATA PANEL] (Muted Purple Card)                                            |
|                                                                                         |
|  تاريخ ووقت الفاتورة: 05 نوفمبر 2026، 02:15 م (توقيت القاهرة)                           |
|  العميل المرتبط: أحمد علي (01012345678)                                                |
|  حالة الدفع: مسددة جزئياً (Partially Paid)                                             |
+-----------------------------------------------------------------------------------------+
| [FROZEN LINE ITEMS TABLE] (Decision 09: Immutable historical unit prices)               |
| +-------------------------------------------------------------------------------------+ |
| | # | اسم المنتج (لقطة مجمدة) | الكمية المباعة | سعر البيع للوحدة | إجمالي البند     | |
| |---+-------------------------+----------------+------------------+-------------------| |
| | 1 | عطر رويال عود 100مل     | 2              | 850.00 ج.م       | 1,700.00 ج.م      | |
| | 2 | مسك الختام 50مل         | 1              | 450.00 ج.م       |   450.00 ج.م      | |
| +-------------------------------------------------------------------------------------+ |
+-----------------------------------------------------------------------------------------+
| [FINANCIAL BREAKDOWN SUMMARY] (Right Aligned)                                           |
|                                                                                         |
|  إجمالي الفاتورة (بدون ضريبة):       2,150.00 ج.م                                       |
|  المبلغ المدفوع حتى الآن:            1,500.00 ج.م                                       |
|  المبلغ المتبقي على الفاتورة:         650.00 ج.م (آجل)                                  |
|                                                                                         |
|  [تنبيه نظام]: تحصيل المتبقي يتم عبر سندات الفاتورة ولا يعدل رصيد العميل العام تلقائياً  |
+-----------------------------------------------------------------------------------------+
```

---

## C. Design Requirements

- **Canvas Background**: Deep Plum (`#100B18`).
- **Cards & Surfaces**: Muted Purple (`#30213D`), Purple Border (`#453157`), rounded $16\text{ px}$.
- **Line Items Table**: Dark Purple background (`#1C1426`), Off White text (`#F4EFF8`).
- **Reprint Button**: Warm Gold outline button (`border-[#D99B32] text-[#F2BE45]`).
- **Collect Payment Button**: Visible only if `RemainingAmount > 0`; Golden Yellow background (`#F2BE45`) with Dark Purple text (`#1C1426`).

---

## D. User Interactions

1. **Reprint Receipt Button**: Calls `GET /api/v1/sales/{id}/print` and sends the 9-field thermal receipt format to the printer.
2. **Collect Remaining Payment Button**: Navigates directly to `/sales/credit/:id/pay` or opens the Subsequent Payment Modal for this invoice.
3. **Back to List**: Returns to `/sales` preserving the active period filter tab.

---

## E. Data Requirements

### API Contract:
- **HTTP Method**: `GET`
- **Endpoint**: `/api/v1/sales/{id}/details`
- **Response Body (`SalesInvoiceDetailsDto`)**:
  ```json
  {
    "id": 482,
    "invoiceNumber": "INV-20261105-0042",
    "invoiceDateTimeLocal": "05/11/2026 02:15 م",
    "totalAmount": 2150.00,
    "paidAmount": 1500.00,
    "remainingAmount": 650.00,
    "status": "Completed",
    "paymentStatus": "PartiallyPaid",
    "customerName": "أحمد علي",
    "items": [
      {
        "productId": 4,
        "productName": "عطر رويال عود 100مل",
        "quantitySold": 2,
        "sellingPricePerUnit": 850.00,
        "lineTotal": 1700.00
      },
      {
        "productId": 7,
        "productName": "مسك الختام 50مل",
        "quantitySold": 1,
        "sellingPricePerUnit": 450.00,
        "lineTotal": 450.00
      }
    ]
  }
  ```

---

## F. Validation & Historical Immutability

- **Price Immutability (REQ-SAL-09)**: Unit selling prices displayed in this screen reflect the historical snapshot stored in `SalesInvoiceItems`. Updating the product's catalog selling price does NOT alter these numbers.
- **Zero Profit / Margin Rule (REQ-SAL-10)**: This view strictly hides default purchase prices or profit calculations; only commercial sales totals are exposed.

---

## G. Screen States

1. **Loading**: Skeleton placeholder for invoice metadata and table rows.
2. **Success**: Invoice snapshot rendered with status badge.
3. **Error (404 Not Found)**: "الفاتورة المطلوبة غير موجودة أو تم حذف مسودتها".
4. **Paid State**: If `RemainingAmount == 0`, payment status shows green badge "مسددة بالكامل" and the collect payment button is hidden.

---

## H. Dependencies

- **Components**: `<app-button>`, `<app-data-table>`, `<app-badge>`, `<app-simple-receipt-preview>`.
- **Services**: `SalesService`, `ThermalPrinterService`.

---

## I. Implementation Tasks

1. **Task 08-03-01**: Build `SalesInvoiceDetailsComponent` (`sales-invoice-details.component.ts`) with snapshot header and item table using Angular Signals.
2. **Task 08-03-02**: Integrate receipt reprinting action via `ThermalPrinterService`.
3. **Task 08-03-03**: Connect conditional "تحصيل المبلغ المتبقي" button to Sales Credit workflow.

---

## J. Acceptance Criteria

- Displayed items, prices, and totals strictly reflect the historical snapshot.
- Zero tax is verified: $\text{TotalAmount} = \sum \text{LineTotal}$.
- Printing triggers strictly the 9-field simple thermal receipt.
- Decoupled balance notice is clearly visible.
