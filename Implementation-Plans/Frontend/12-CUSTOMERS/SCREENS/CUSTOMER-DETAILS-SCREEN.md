# Screen Implementation Plan: Customer Profile & Balance Audit Screen
## Younes Perfumes & Cosmetics POS System (يونس للعطور ومستحضرات التجميل)

**Document Reference:** `Implementation-Plans/Frontend/12-CUSTOMERS/SCREENS/CUSTOMER-DETAILS-SCREEN.md`  
**Module:** Customers (`12-CUSTOMERS`)  
**Screen Name:** Customer Profile & Balance Audit History  
**Route:** `/customers/:id`  
**Author:** Senior Frontend Architect & Business Analyst  
**Date:** November 5, 2026  
**Status:** Approved Implementation Plan  

---

## A. Screen Overview

- **Screen Name**: Customer Details Screen (`CustomerDetailsComponent` — `customer-details.component.ts`)
- **Module:** Customers
- **Purpose**: Displays the comprehensive account profile of an individual customer. Provides contact information, real-time independent account balance (`OutstandingBalance`), and a full immutable audit table of historical manual balance adjustments showing adjustment amounts, balance before, balance after, mandatory reasons, and authorizing cashier/admin user IDs per **Decision 08**.
- **Route**: `/customers/:id`
- **User Roles**: Single system role `Admin` assigned to all authenticated sessions.
- **Requirement References**: `REQ-CST-01`, `REQ-CST-02`, `DEC-08`, `DEC-12`.

---

## B. Screen Structure

```text
+-----------------------------------------------------------------------------------------+
| [CUSTOMER DETAILS HEADER]                                                               |
| - Back Link: [<- العودة إلى سجل العملاء]                                                |
| - Title: ملف العميل: طارق محمد إبراهيم                                                  |
| - Quick Actions: [💰 تسوية / تعديل الرصيد (Adjust Balance)]   [✏️ تعديل البيانات]       |
+-----------------------------------------------------------------------------------------+
| [CUSTOMER PROFILE SUMMARY CARD] (Muted Purple Card)                                     |
|                                                                                         |
|  رقم الهاتف المحمول: 01122334455                                                        |
|  تاريخ التسجيل: 28 أكتوبر 2026                                                          |
|                                                                                         |
|  رصيد الحساب المستقل الحالي:                                                            |
|  1,200.00 ج.م (مدين للمتجر)  [مظلل بالأصفر والذهب]                                      |
|                                                                                         |
|  [!] قاعدة النظام (DEC-08): هذا الرصيد مستقل تماماً ويُدار بالتسويات اليدوية فقط،      |
|      ولا يتأثر تلقائياً بفواتير المبيعات أو سداد أقساط الفواتير.                        |
+-----------------------------------------------------------------------------------------+
| [MANUAL BALANCE ADJUSTMENT AUDIT HISTORY TABLE]                                         |
| +-------------------------------------------------------------------------------------+ |
| | التاريخ والوقت (القاهرة) | الرصيد السابق | قيمة التسوية | الرصيد الجديد | السبب والمبرر | المستخدم | |
| |-------------------------+---------------+--------------+---------------+---------------+----------| |
| | 05/11/2026 11:30 ص      | 1,500.00 ج.م  | -300.00 ج.م  | 1,200.00 ج.م  | سداد دفعة نقدية| مدير (1) | |
| | 28/10/2026 10:00 ص      |     0.00 ج.م  | +1,500.0 ج.م | 1,500.00 ج.م  | رصيد افتتاحي  | كاشير (2)| |
| +-------------------------------------------------------------------------------------+ |
+-----------------------------------------------------------------------------------------+
```

---

## C. Design Requirements

- **Canvas Background**: Deep Plum (`#100B18`).
- **Profile Card**: Muted Purple background (`#30213D`), Purple Border (`#453157`), rounded $16\text{ px}$.
- **Balance Counter**: Bold $32\text{ px}$ Golden Yellow text (`#F2BE45`).
- **Audit Table**: Dark Purple background (`#1C1426`), header in Muted Purple (`#30213D`). Positive adjustments shown in Amber (`#FCD34D`), negative repayments shown in Green (`#4ADE80`).

---

## D. User Interactions

1. **Adjust Balance Button (`[💰]`)**: Opens `CustomerBalanceAdjustmentModal` prefilled with current balance.
2. **Edit Contact Button (`[✏️]`)**: Opens `CustomerCreateEditModal` for this customer.
3. **Back to List**: Returns to `/customers`.

---

## E. Data Requirements

### API Contracts:
1. **Customer Record**: `GET /api/v1/customers/{id}` $\rightarrow$ `CustomerDto`.
2. **Adjustment History**: `GET /api/v1/customers/{id}/balance-history`
   - Response (`IReadOnlyList<CustomerBalanceAdjustmentDto>`):
     ```json
     [
       {
         "id": 45,
         "customerId": 12,
         "balanceBefore": 1500.00,
         "adjustmentAmount": -300.00,
         "balanceAfter": 1200.00,
         "reason": "سداد دفعة نقدية بالحساب المباشر",
         "adjustedAtUtc": "2026-11-05T09:30:00Z",
         "adjustedByUserId": 1
       }
     ]
     ```

---

## F. Validation & Audit Invariants (Decision 08)

- **Audit Immutability**: Historical balance adjustment records are strictly read-only and immutable; they cannot be edited or deleted.
- **Cairo Local Time Conversion**: `adjustedAtUtc` is converted to Egypt local calendar time (`Africa/Cairo`).

---

## G. Screen States

1. **Loading**: Skeleton placeholder for profile card and history table.
2. **Success**: Profile and adjustment table populated.
3. **Empty History**: "لم يتم إجراء تسويات يدوية على رصيد هذا العميل بعد".
4. **Error**: Red alert banner with retry button.

---

## H. Dependencies

- **Components**: `<app-data-table>`, `<app-button>`, `<app-card>`, `<app-badge>`.
- **Modals**: `<app-customer-balance-adjustment-modal>`, `<app-customer-create-edit>`.
- **Services**: `CustomersService`, `CairoDateService`.

---

## I. Implementation Tasks

1. **Task 12-03-01**: Build `CustomerDetailsComponent` (`customer-details.component.ts`) with profile card and audit table using Signals.
2. **Task 12-03-02**: Integrate customer details and balance history queries via `CustomersService`.
3. **Task 12-03-03**: Implement balance adjustment modal callback refreshing both queries.

---

## J. Acceptance Criteria

- Displays accurate current independent balance and contact details.
- Audit table shows exact history of adjustments, reasons, before/after balances, and user IDs.
- Conforms strictly to Decision 08 balance decoupling.
