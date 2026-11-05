# Screen Implementation Plan: Customer Balance Adjustment Modal
## Younes Perfumes & Cosmetics POS System (يونس للعطور ومستحضرات التجميل)

**Document Reference:** `Implementation-Plans/Frontend/12-CUSTOMERS/SCREENS/CUSTOMER-BALANCE-ADJUSTMENT-MODAL.md`  
**Module:** Customers (`12-CUSTOMERS`)  
**Screen Name:** Customer Manual Balance Adjustment Modal  
**Route:** Modal Dialog on `/customers` and `/customers/:id`  
**Author:** Senior Frontend Architect & Business Analyst  
**Date:** November 5, 2026  
**Status:** Approved Implementation Plan  

---

## A. Screen Overview

- **Screen Name**: Customer Balance Adjustment Modal (`CustomerBalanceAdjustmentModalComponent` — `customer-balance-adjustment-modal.component.ts`)
- **Module:** Customers
- **Purpose**: Strictly implements **Decision 08** for independent customer balance management. Allows authorized users to perform an explicit manual adjustment to a customer's `OutstandingBalance` (increasing debt or recording a repayment), requiring a mandatory operational reason for the immutable audit log.
- **Route**: Modal dialog launched from Customers List or Customer Details screen.
- **User Roles**: Single system role `Admin` assigned to all authenticated sessions.
- **Requirement References**: `REQ-CST-02`, `DEC-08`, `DEC-12`.

---

## B. Screen Structure

```text
+-------------------------------------------------------------------------+
| [MODAL HEADER]                                                          |
| - Title: تسوية وتعديل رصيد العميل يدوياً (DEC-08)                       |
| - Close Button: [X]                                                     |
+-------------------------------------------------------------------------+
| [BALANCE PROJECTION CARD]                                               |
|                                                                         |
|  العميل: طارق محمد إبراهيم (01122334455)                                |
|                                                                         |
|  الرصيد الحالي:               1,200.00 ج.م                              |
|  قيمة التسوية (موجب/سالب):   [ -300.00   ]  (سداد نقدي من العميل)       |
|  ---------------------------------------------------------------------  |
|  الرصيد المتوقع بعد التسوية:     900.00 ج.م  [مظلل بالذهب]              |
+-------------------------------------------------------------------------+
| [ADJUSTMENT FORM]                                                       |
|                                                                         |
|  نوع التسوية السريعة:                                                   |
|  ( o ) سداد / تخفيض مديونية (-)     (   ) إضافة مديونية جديدة (+)       |
|                                                                         |
|  مبلغ التسوية (ج.م) *                                                   |
|  [ 300.00                                                             ] |
|                                                                         |
|  سبب التسوية والمبرر الإداري (إلزامي للرقابة) *                         |
|  [ استلام دفعة نقدية مباشرة لتسوية جزء من الحساب الشخصي                ] |
|                                                                         |
|  [!] تنبيه: التسوية اليدوية تُسجل في سجل تدقيق دائم باسم المستخدم الحالي|
|                                                                         |
|  [ إلغاء ]                 [ 💰 تأكيد وحفظ التسوية المالية (Confirm) ]  |
+-------------------------------------------------------------------------+
```

---

## C. Design Requirements

- **Surface**: Muted Purple background (`#30213D`), Purple Border (`#453157`), rounded $16\text{ px}$.
- **Projected Balance Highlight**: Bold $24\text{ px}$ Golden Yellow text (`#F2BE45`).
- **Submit Button**: Golden Yellow (`#F2BE45`) with Dark Purple text (`#1C1426`), size `lg`.

---

## D. User Interactions

1. **Select Type**: Toggle between "سداد / تخفيض مديونية (-)" and "إضافة مديونية جديدة (+)".
2. **Enter Amount**: Numeric input; UI automatically applies correct positive or negative sign.
3. **Live Projection**: UI immediately recalculates `BalanceAfter = BalanceBefore + AdjustmentAmount`.
4. **Enter Mandatory Reason**: Type text explanation ($\le 250$ chars).
5. **Submitting**: Calls `POST /api/v1/customers/{id}/balance-adjustment`. On success:
   - Displays toast: "تمت تسوية رصيد العميل بنجاح".
   - Closes modal; refreshes customer balance and balance history cache.

---

## E. Data Requirements

### API Contract:
- **HTTP Method**: `POST`
- **Endpoint**: `/api/v1/customers/{id}/balance-adjustment`
- **Request Body (`AdjustCustomerBalanceRequest`)**:
  ```json
  {
    "adjustmentAmount": -300.00,
    "reason": "استلام دفعة نقدية مباشرة لتسوية جزء من الحساب الشخصي"
  }
  ```
- **Response Body (`CustomerBalanceAdjustmentDto`)**:
  ```json
  {
    "id": 46,
    "customerId": 12,
    "balanceBefore": 1200.00,
    "adjustmentAmount": -300.00,
    "balanceAfter": 900.00,
    "reason": "استلام دفعة نقدية مباشرة لتسوية جزء من الحساب الشخصي",
    "adjustedAtUtc": "2026-11-05T14:45:00Z",
    "adjustedByUserId": 1
  }
  ```

---

## F. Validation & Mandatory Reason Rule (Decision 08)

- **Mandatory Reason Rule**: `reason` string must NOT be empty or whitespace. Minimum 3 characters, maximum 250 characters.
- **Adjustment Amount Rule**: Cannot be $0.00$. Must be non-zero positive or negative decimal.
- **Decoupled Balance Rule**: Submitting this adjustment updates `Customers.OutstandingBalance` directly; it has zero connection to individual sales invoices.

---

## G. Screen States

1. **Initial**: Form open with preloaded current balance.
2. **Submitting**: Spinner on submit button: "جاري حفظ التسوية...".
3. **Success**: Toast confirmation; cache refreshed.
4. **Validation Error**: Red error text if reason is omitted or amount is zero.

---

## H. Dependencies

- **Components**: `<app-modal>`, `<app-button>`, `<app-input>`.
- **Services**: `CustomersService`.

---

## I. Implementation Tasks

1. **Task 12-04-01**: Build `CustomerBalanceAdjustmentModalComponent` (`customer-balance-adjustment-modal.component.ts`) with live projected balance calculator and Reactive Form.
2. **Task 12-04-02**: Enforce mandatory reason validation rule in Reactive Form (`Validators.required`).
3. **Task 12-04-03**: Integrate `POST /api/v1/customers/{id}/balance-adjustment` via `CustomersService`.

---

## J. Acceptance Criteria

- Adjustment amount and live projected balance calculate accurately.
- Mandatory reason is strictly enforced prior to submission.
- Successfully saves audit entry in `CustomerBalanceAdjustments` and updates customer balance.
