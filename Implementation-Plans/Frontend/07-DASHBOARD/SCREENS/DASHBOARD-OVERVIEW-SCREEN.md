# Screen Implementation Plan: Dashboard Overview Screen
## Younes Perfumes & Cosmetics POS System (يونس للعطور ومستحضرات التجميل)

**Document Reference:** `Implementation-Plans/Frontend/07-DASHBOARD/SCREENS/DASHBOARD-OVERVIEW-SCREEN.md`  
**Module:** Main Dashboard (`07-DASHBOARD`)  
**Screen Name:** Store Operational Dashboard  
**Route:** `/dashboard`  
**Author:** Senior Frontend Architect & Business Analyst  
**Date:** November 5, 2026  
**Status:** Approved Implementation Plan  

---

## A. Screen Overview

- **Screen Name**: Dashboard Overview Screen (`DashboardOverviewComponent` — `dashboard-overview.component.ts`)
- **Module**: Main Dashboard
- **Purpose**: Displays the daily operational pulse of Younes Perfumes & Cosmetics. Provides Cairo-time daily gross revenue, tender splits (Cash vs Electronic Wallet), total invoice counts, remaining credit balances, today's completed sales feed, active terminal draft alerts, and one-click operational quick actions.
- **Route**: `/dashboard`
- **User Roles**: Single system role `Admin` assigned to all authenticated sessions.
- **Requirement References**: `REQ-HOM-01`, `REQ-HOM-02`, `REQ-HOM-03`, `DEC-04`, `DEC-07`, `DEC-12`.

---

## B. Screen Structure

```text
+-----------------------------------------------------------------------------------------+
| [DASHBOARD HEADER]                                                                      |
| - Title: لوحة العمليات اليومية (Daily Operations)                                       |
| - Subtitle: ملخص مبيعات ونشاط متجر يونس للعطور — بتوقيت القاهرة                         |
| - Quick Action Buttons: [+ عملية بيع جديدة (F2)]  [+ فاتورة مشتريات]  [+ إضافة منتج]    |
+-----------------------------------------------------------------------------------------+
| [DAILY SUMMARY METRICS CARDS] (6 Grid Cards)                                            |
|                                                                                         |
|  +--------------------+  +--------------------+  +--------------------+                 |
|  | إجمالي مبيعات اليوم|  | المقبوضات النقدية  |  | المحافظ الإلكترونية|                 |
|  | 24,850.00 ج.م      |  | 18,200.00 ج.م      |  | 5,650.00 ج.م       |                 |
|  | (Total Sales)      |  | (Cash Total)       |  | (Wallet Total)     |                 |
|  +--------------------+  +--------------------+  +--------------------+                 |
|                                                                                         |
|  +--------------------+  +--------------------+  +--------------------+                 |
|  | المتبقي الآجل اليوم|  | عدد فواتير اليوم   |  | مسودات قيد الانتظار|                 |
|  | 1,000.00 ج.م       |  | 42 فاتورة مكتملة   |  | 3 مسودات نشطة      |                 |
|  | (Remaining Credit) |  | (Invoices Count)   |  | (Active Drafts)    |                 |
|  +--------------------+  +--------------------+  +--------------------+                 |
+-----------------------------------------------------------------------------------------+
| [MAIN SPLIT VIEWPORT: 70% / 30%]                                                        |
|                                                          |                              |
|  [LEFT / PRIMARY: TODAY'S INVOICES FEED]                 | [RIGHT: DRAFTS & ALERTS]     |
|  - Table: فواتير اليوم المكتملة                          | - Card: المسودات المعلقة     |
|  - Columns: رقم الفاتورة, الوقت, الكاشير, العميل,        |   (قائمة المسودات النشطة مع  |
|             الإجمالي, المدفوع, المتبقي, الحالة, إجراءات  |   زر استكمال أو حذف)         |
|  - Actions: [عرض التفاصيل] [طباعة الإيصال البسيط]        |                              |
|                                                          | - Card: تنبيهات المخزون      |
|                                                          |   (منتجات شارفت على النفاد)  |
+-----------------------------------------------------------------------------------------+
```

---

## C. Design Requirements

- **Canvas Background**: Deep Plum (`#100B18`).
- **Metric Cards**: Muted Purple surface (`#30213D`), Purple Border (`#453157`), rounded $16\text{ px}$. Top border highlights:
  - Total Sales: Golden Yellow top accent (`border-t-2 border-[#F2BE45]`).
  - Cash Total: Green top accent (`border-t-2 border-[#22C55E]`).
  - Wallet Total: Blue top accent (`border-t-2 border-[#3B82F6]`).
  - Remaining Credit: Amber top accent (`border-t-2 border-[#F59E0B]`).
- **Numbers / Currencies**: Tabular figures in Off White (`#F4EFF8`), bold $24\text{ px}$, with gold currency unit `ج.م` in Warm Gold (`#D99B32`).
- **Data Table**: Dark Purple background (`#1C1426`), header in Muted Purple (`#30213D`), gold hover rows.

---

## D. User Interactions

1. **Quick Action "عملية بيع جديدة"**: Navigates to `/pos` (Cashier Register).
2. **Clicking "مسودات قيد الانتظار" Card**: Opens the Active Drafts Drawer showing open drafts with 1-click restore into the POS cart.
3. **Table Row Click / "عرض التفاصيل"**: Opens the Completed Sales Invoice Details dialog or navigates to `/sales/{id}`.
4. **Clicking "طباعة الإيصال البسيط"**: Directly calls `GET /api/v1/sales/{id}/print` and sends the 9-field thermal receipt format to the printer.
5. **Auto-refresh**: Silent background refresh every 30 seconds via TanStack Query.

---

## E. Data Requirements

### API Dependencies:
1. **Daily Financial Summary**:
   - `GET /api/v1/dashboard/daily-summary`
   - Response (`DailySalesSummaryDto`):
     ```json
     {
       "dateLocal": "2026-11-05",
       "totalSalesAmount": 24850.00,
       "totalPaidAmount": 23850.00,
       "totalRemainingAmount": 1000.00,
       "totalInvoicesCount": 42,
       "cashPaymentsTotal": 18200.00,
       "electronicWalletPaymentsTotal": 5650.00
     }
     ```
2. **Today's Invoices Feed**:
   - `GET /api/v1/pos/invoices/today`
   - Response (`IReadOnlyList<SalesInvoiceSummaryDto>`): List of today's completed invoices with Cairo timestamps.
3. **Active Drafts**:
   - `GET /api/v1/pos/drafts`
   - Response (`IReadOnlyList<SalesInvoiceDraftSummaryDto>`).

---

## F. Validation

- **Display Formatting**: Non-negative currency formatting with comma separators (`1,250.00 ج.م`).
- **Time Zone Verification**: Ensures date range reflects `Africa/Cairo` boundaries without UTC skew.

---

## G. Screen States

1. **Initial / Loading**: Metric cards display luxury animated skeleton placeholders (`bg-[#30213D]/50 animate-pulse`).
2. **Success**: Cards populated with live totals; invoices table populated.
3. **Empty Feed (Morning / New Day)**: Table shows empty state: "لم يتم تسجيل فواتير مبيعات بعد لهذا اليوم — اضغط لبدء أول عملية بيع".
4. **Error**: Alert banner across top with "تعذر تحميل بيانات لوحة العمليات" and a "إعادة المحاولة" button.

---

## H. Dependencies

- **Components**: `<app-button>`, `<app-data-table>`, `<app-badge>`, `<app-simple-receipt-preview>`, `<app-loading-spinner>`.
- **Services**: `DashboardService` (`getDailySummary()`), `PosService` (`getTodayInvoices()`, `getActiveDrafts()`).

---

## I. Implementation Tasks

1. **Task 07-01-01**: Build `DashboardOverviewComponent` (`dashboard-overview.component.ts`) with responsive grid layout and Signals.
2. **Task 07-01-02**: Build `DailySummaryCardsComponent` rendering the 6 metric cards with Cairo time boundaries.
3. **Task 07-01-03**: Build `TodaysInvoicesTableComponent` with quick thermal print integration via `ThermalPrinterService`.
4. **Task 07-01-04**: Build `ActiveDraftsCardComponent` with one-click restore action reopening drafts via `PosTerminalStoreService`.

---

## J. Acceptance Criteria

- All revenue totals accurately reflect completed sales for the current Cairo day.
- Drafts are excluded from gross sales revenue and invoice counts (Decision 04).
- Clicking print generates strictly the 9-field simple thermal receipt (Decision 07).
- Responsive layout stacks cleanly on mobile and tablet screens.
