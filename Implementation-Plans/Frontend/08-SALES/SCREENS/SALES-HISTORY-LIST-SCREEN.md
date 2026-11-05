# Screen Implementation Plan: Sales History & Interval Filtering Screen
## Younes Perfumes & Cosmetics POS System (يونس للعطور ومستحضرات التجميل)

**Document Reference:** `Implementation-Plans/Frontend/08-SALES/SCREENS/SALES-HISTORY-LIST-SCREEN.md`  
**Module:** Sales (`08-SALES`)  
**Screen Name:** Sales History & Historical Auditing  
**Route:** `/sales`  
**Author:** Senior Frontend Architect & Business Analyst  
**Date:** November 5, 2026  
**Status:** Approved Implementation Plan  

---

## A. Screen Overview

- **Screen Name**: Sales History & Interval Filtering Screen (`SalesHistoryListComponent` — `sales-history-list.component.ts`)
- **Module**: Sales
- **Purpose**: Facilitates financial auditing of finalized completed sales invoices. Provides interval filtering across Egypt local time (**`Africa/Cairo`**) calendar periods (Daily, Weekly, Monthly, and Custom Date Range), aggregate gross sales period calculation, and one-click access to invoice item breakdowns and simple thermal receipt reprinting. Draft sales are strictly excluded.
- **Route**: `/sales`
- **User Roles**: Single system role `Admin` assigned to all authenticated sessions.
- **Requirement References**: `REQ-SAL-01` to `REQ-SAL-06`, `REQ-SAL-08`, `REQ-SAL-10`, `DEC-07`, `DEC-12`.

---

## B. Screen Structure

```text
+-----------------------------------------------------------------------------------------+
| [SALES HISTORY HEADER]                                                                  |
| - Title: سجل المبيعات والتدقيق الزمني (Sales Audit)                                     |
| - Subtitle: استعراض الفواتير المكتملة وتدقيق الإيرادات بتوقيت القاهرة                   |
+-----------------------------------------------------------------------------------------+
| [CHRONOLOGICAL PERIOD FILTER TABS (CAIRO TIME)]                                         |
|  [ * اليومي (Daily) ]  [ الأسبوعي (Weekly) ]  [ الشهري (Monthly) ]  [ مخصص (Custom) ]   |
|                                                                                         |
|  Date Controls:                                                                         |
|  - Daily: [ تاريخ اليوم: 2026-11-05 (DatePicker) ]                                      |
|  - Weekly: [ بداية الأسبوع: 2026-11-01 إلى 2026-11-07 ]                                |
|  - Monthly: [ الشهر: نوفمبر (Dropdown) ] [ السنة: 2026 (Dropdown) ]                     |
|  - Custom: [ من: 2026-10-01 ] [ إلى: 2026-11-05 ] [ تطبيق الفلتر ]                     |
+-----------------------------------------------------------------------------------------+
| [PERIOD AGGREGATE SUMMARY BAR]                                                          |
|  إجمالي مبيعات الفترة المحددة: 148,650.00 ج.م   |   عدد الفواتير المكتملة: 215 فاتورة    |
+-----------------------------------------------------------------------------------------+
| [COMPLETED SALES INVOICES DATA TABLE]                                                   |
| +-------------------------------------------------------------------------------------+ |
| | رقم الفاتورة | تاريخ ووقت الفاتورة (القاهرة)| العميل  | الإجمالي  | المدفوع |المتبقي|الحالة|إجراءات| |
| |--------------+------------------------------+---------+-----------+---------+-------+------+-------| |
| | INV-20261105 | 05/11/2026 02:15 م           | أحمد علي| 1,250 ج.م | 1,250   | 0.00  |[مسدد]| [👁][🖨]| |
| | INV-20261105 | 05/11/2026 01:40 م           | عميل نقدي| 850 ج.م  |   500   | 350.00|[جزئي]| [👁][🖨]| |
| +-------------------------------------------------------------------------------------+ |
| [PAGINATION CONTROLS: صفحة 1 من 11 | عدد الصفوف: [ 20 ] ]                               |
+-----------------------------------------------------------------------------------------+
```

---

## C. Design Requirements

- **Canvas Background**: Deep Plum (`#100B18`).
- **Period Filter Bar**: Muted Purple container (`#30213D`) with Golden Yellow active tab indicator.
- **Aggregate Summary Bar**: Luxury gradient bar with Dark Purple surface (`#1C1426`), Warm Gold border (`#D99B32`), displaying aggregate period revenue in bold $22\text{ px}$ Golden Yellow text (`#F2BE45`).
- **Data Table**: Alternating rows, high-contrast Off White numbers (`#F4EFF8`), status badges:
  - `Paid`: Green badge (`#14532D` / `#4ADE80`).
  - `PartiallyPaid`: Amber badge (`#78350F` / `#FCD34D`).
  - `Unpaid`: Red badge (`#7F1D1D` / `#FCA5A5`).
- **Action Icons**:
  - Details Eye Icon: `#F4EFF8` with gold hover (`#F2BE45`).
  - Thermal Printer Icon: Warm Gold (`#D99B32`) with hover glow.

---

## D. User Interactions

1. **Changing Filter Tab**: Switching between Daily, Weekly, Monthly, and Custom updates active query parameters and refetches backend immediately.
2. **Date Picking**: Selecting a calendar date triggers ISO formatting (`YYYY-MM-DD`) and converts to half-open Cairo UTC interval on backend.
3. **Clicking Details Button (`[👁]`)**: Navigates to `/sales/{id}` or opens the Invoice Details Dialog.
4. **Clicking Print Button (`[🖨]`)**: Fetches `GET /api/v1/sales/{id}/print` and sends the 9-field thermal receipt format to the printer.
5. **Pagination**: Next/Prev page buttons update `page` parameter while retaining active interval filter.

---

## E. Data Requirements

### API Contract:
- **HTTP Method**: `GET`
- **Endpoint**: `/api/v1/sales`
- **Query Parameters**:
  - `period`: `"daily"` | `"weekly"` | `"monthly"` | `"custom"`
  - `date`: `"YYYY-MM-DD"` (for daily)
  - `startDate`: `"YYYY-MM-DD"` (for weekly and custom)
  - `endDate`: `"YYYY-MM-DD"` (for custom)
  - `year`: integer (for monthly)
  - `month`: integer 1–12 (for monthly)
  - `page`: integer (default 1)
  - `pageSize`: integer (default 20)
- **Response Body (`SalesInvoicesListResponse`)**:
  ```json
  {
    "totalCount": 215,
    "periodTotalAmount": 148650.00,
    "invoices": [
      {
        "id": 482,
        "invoiceNumber": "INV-20261105-0042",
        "invoiceDateTimeLocal": "05/11/2026 02:15 م",
        "totalAmount": 1250.00,
        "paidAmount": 1250.00,
        "remainingAmount": 0.00,
        "paymentStatus": "Paid",
        "customerName": "أحمد علي"
      }
    ]
  }
  ```

---

## F. Validation & Invariants

- **Exclusion of Drafts**: Server-side filter guarantees that only completed invoices (`Status = 'Completed'`) appear in this view.
- **Custom Date Range Invariant**: `startDate` must be $\le$ `endDate`. If user selects an invalid range, the UI alerts: "تاريخ البداية يجب أن يكون قبل أو يساوي تاريخ النهاية".
- **Zero Profit / Margin Scope Boundary (REQ-SAL-10)**: This view strictly exposes invoice totals and selling prices; no profit calculations or purchase margins are displayed.

---

## G. Screen States

1. **Initial / Loading**: Table displays skeleton rows; aggregate bar displays animated pulsing loader.
2. **Success**: Invoices populated with Cairo local timestamps; period total displayed in gold.
3. **Empty**: "لا توجد فواتير مبيعات مكتملة خلال الفترة الزمنية المحددة".
4. **Error**: Red alert banner with "فشل جلب سجل المبيعات — يرجى المحاولة لاحقاً".

---

## H. Dependencies

- **Components**: `<app-data-table>`, `<app-button>`, `<app-badge>`, `<app-input>`.
- **Services**: `SalesService`, `ThermalPrinterService`, `CairoDateService`.

---

## I. Implementation Tasks

1. **Task 08-02-01**: Build `SalesHistoryListComponent` (`sales-history-list.component.ts`) with filter tabs and period summary bar using Angular Signals.
2. **Task 08-02-02**: Implement `CairoPeriodSelectorComponent` handling Daily, Weekly, Monthly, and Custom dates.
3. **Task 08-02-03**: Integrate `DataTableComponent` with pagination and row action buttons.
4. **Task 08-02-04**: Implement thermal receipt reprint handler via `ThermalPrinterService`.

---

## J. Acceptance Criteria

- Period total calculates accurately without tax for the selected interval.
- Dates evaluate strictly under Egypt local time (`Africa/Cairo`).
- Draft sales invoices are completely absent from this list.
- Thermal receipt reprinting issues strictly the 9-field format.
