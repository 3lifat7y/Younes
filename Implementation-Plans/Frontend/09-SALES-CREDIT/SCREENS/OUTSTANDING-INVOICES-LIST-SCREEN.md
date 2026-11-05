# Screen Implementation Plan: Outstanding Invoices List Screen
## Younes Perfumes & Cosmetics POS System (يونس للعطور ومستحضرات التجميل)

**Document Reference:** `Implementation-Plans/Frontend/09-SALES-CREDIT/SCREENS/OUTSTANDING-INVOICES-LIST-SCREEN.md`  
**Module:** Sales Credit (`09-SALES-CREDIT`)  
**Screen Name:** Outstanding Sales Invoices & Credit List  
**Route:** `/sales/credit`  
**Author:** Senior Frontend Architect & Business Analyst  
**Date:** November 5, 2026  
**Status:** Approved Implementation Plan  

---

## A. Screen Overview

- **Screen Name**: Outstanding Invoices List Screen (`OutstandingInvoicesListComponent` — `outstanding-invoices-list.component.ts`)
- **Module**: Sales Credit / Outstanding Payments
- **Purpose**: Provides a dedicated, high-visibility management console for reviewing completed sales invoices that carry an unpaid or partially paid balance (`RemainingAmount > 0`). Cashiers and store managers can search by customer name, phone, or invoice number, audit remaining amounts, and trigger subsequent payment collection.
- **Route**: `/sales/credit`
- **User Roles**: Single system role `Admin` assigned to all authenticated sessions.
- **Requirement References**: `REQ-CRD-01`, `DEC-04`, `DEC-08`, `DEC-12`.

---

## B. Screen Structure

```text
+-----------------------------------------------------------------------------------------+
| [CREDIT HEADER]                                                                         |
| - Title: آجل المبيعات والفواتير غير المسددة (Sales Credit)                             |
| - Subtitle: متابعة المبالغ المستحقة على فواتير المبيعات وتحصيل الدفعات اللاحقة          |
+-----------------------------------------------------------------------------------------+
| [OUTSTANDING METRICS SUMMARY BAR]                                                       |
|  إجمالي الآجل المستحق: 18,450.00 ج.م   |   عدد الفواتير غير المسددة: 14 فاتورة         |
+-----------------------------------------------------------------------------------------+
| [FILTER & SEARCH BAR]                                                                   |
| [ 🔍 بحث برقم الفاتورة أو اسم العميل أو الهاتف... ]   [ الحالة: الكل / جزئي / غير مسدد ] |
+-----------------------------------------------------------------------------------------+
| [OUTSTANDING INVOICES DATA TABLE]                                                       |
| +-------------------------------------------------------------------------------------+ |
| | رقم الفاتورة | التاريخ (القاهرة) | العميل والهاتف  | الإجمالي | المدفوع | المتبقي (الآجل)|الحالة | إجراء | |
| |--------------+-------------------+-----------------+----------+---------+----------------+-------+-------| |
| | INV-20261102 | 02/11/2026 04:30م | طارق محمد       | 3,500 ج.م| 2,000   | 1,500.00 ج.م   |[جزئي] |[تحصيل]| |
| |              |                   | 01122334455     |          |         |                |       |       | |
| | INV-20261028 | 28/10/2026 08:15م | عميل نقدي (معلق)| 1,200 ج.م|   0.00  | 1,200.00 ج.م   |[غير]  |[تحصيل]| |
| +-------------------------------------------------------------------------------------+ |
| [PAGINATION: صفحة 1 من 2]                                                               |
+-----------------------------------------------------------------------------------------+
```

---

## C. Design Requirements

- **Canvas Background**: Deep Plum (`#100B18`).
- **Summary Bar**: Dark Purple surface (`#1C1426`) with Amber accent border (`border-[#F59E0B]`), displaying Total Outstanding Credit in bold $22\text{ px}$ Warm Gold text (`#F2BE45`).
- **Remaining Amount Column**: Highlighted in Light Amber text (`#FCD34D`) with bold weight to immediately draw cashier attention.
- **"تحصيل" Action Button**: Golden Yellow background (`#F2BE45`) with Dark Purple text (`#1C1426`), size `sm` ($34\text{ px}$ height).

---

## D. User Interactions

1. **Filtering by Search Term**: Instant typeahead filtering by invoice number, customer name, or customer phone number.
2. **Filtering by Status**: Switch between "الكل", "مسدد جزئياً (Partially Paid)", and "غير مسدد (Unpaid)".
3. **Clicking "تحصيل" (Collect Payment)**: Opens the Subsequent Payment Collection Drawer/Modal for that invoice.
4. **Row Click**: Expands line item breakdown without navigating away.

---

## E. Data Requirements

### API Contract:
- **Query Endpoint**: `GET /api/v1/sales`
- Filter parameters: Client-side or backend filter isolating `paymentStatus != 'Paid'`.
- Response (`HistoricalSalesInvoiceDto`): Contains `InvoiceNumber`, `InvoiceDateTimeLocal`, `TotalAmount`, `PaidAmount`, `RemainingAmount`, `PaymentStatus`, and `CustomerName`.

---

## F. Validation & Business Invariants

- **Exclusion of Fully Paid Invoices**: Invoices with `RemainingAmount == 0` do NOT appear in this list.
- **Independent Balance Clarity**: Table headers and tooltips clearly specify that `RemainingAmount` belongs to the invoice, separate from `Customer.OutstandingBalance`.

---

## G. Screen States

1. **Loading**: Skeleton rows in data table.
2. **Success**: Invoices populated with amber remaining balances.
3. **Zero Credit State (Empty)**: Green celebration card: "رائع! لا توجد فواتير مبيعات آجلة مستحقة — جميع الفواتير مسددة بالكامل".
4. **Error**: Red alert banner with retry action.

---

## H. Dependencies

- **Components**: `<app-data-table>`, `<app-button>`, `<app-badge>`, `<app-input>`.
- **Modals / Sheets**: `<app-outstanding-payment-collection>`.
- **Services**: `SalesCreditService`.

---

## I. Implementation Tasks

1. **Task 09-01-01**: Build `OutstandingInvoicesListComponent` (`outstanding-invoices-list.component.ts`) with aggregate credit summary bar using Signals.
2. **Task 09-01-02**: Implement search and payment status filter controls using Signals.
3. **Task 09-01-03**: Integrate data table with "تحصيل" trigger opening payment collection component.

---

## J. Acceptance Criteria

- Lists strictly invoices where `RemainingAmount > 0`.
- Search by customer name, phone, or invoice number filters instantly.
- Clicking "تحصيل" opens the payment collection modal with prefilled invoice details.
