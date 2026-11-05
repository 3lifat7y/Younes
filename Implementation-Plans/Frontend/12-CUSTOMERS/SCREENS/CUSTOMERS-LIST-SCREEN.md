# Screen Implementation Plan: Customers List Screen
## Younes Perfumes & Cosmetics POS System (يونس للعطور ومستحضرات التجميل)

**Document Reference:** `Implementation-Plans/Frontend/12-CUSTOMERS/SCREENS/CUSTOMERS-LIST-SCREEN.md`  
**Module:** Customers (`12-CUSTOMERS`)  
**Screen Name:** Customers Registry & Accounts  
**Route:** `/customers`  
**Author:** Senior Frontend Architect & Business Analyst  
**Date:** November 5, 2026  
**Status:** Approved Implementation Plan  

---

## A. Screen Overview

- **Screen Name**: Customers List Screen (`CustomersListComponent` — `customers-list.component.ts`)
- **Module**: Customers
- **Purpose**: Displays the client registry for Younes Perfumes & Cosmetics. Enables cashiers and managers to search customers by name or phone number, review independent account balances (`OutstandingBalance`), register new clients, initiate manual balance adjustments, and review customer transaction histories.
- **Route**: `/customers`
- **User Roles**: Authenticated POS Operator (System role `Admin`).
- **Requirement References**: `REQ-CST-01`, `DEC-08`, `DEC-12`.

---

## B. Screen Structure

```text
+-----------------------------------------------------------------------------------------+
| [CUSTOMERS HEADER]                                                                      |
| - Title: سجل العملاء والحسابات (Customer Registry)                                      |
| - Subtitle: إدارة بيانات العملاء ومتابعة الأرصدة المستقلة وسجل التسويات المالية         |
| - Action: [+ تسجيل عميل جديد (New Customer)]                                            |
+-----------------------------------------------------------------------------------------+
| [SEARCH BAR]                                                                            |
|  [ 🔍 بحث باسم العميل أو رقم الهاتف المحمول...                                        ] |
+-----------------------------------------------------------------------------------------+
| [CUSTOMERS DATA TABLE]                                                                  |
| +-------------------------------------------------------------------------------------+ |
| | # | اسم العميل         | رقم الهاتف المحمول | رصيد الحساب المستقل | تاريخ التسجيل |إجراءات | |
| |---+--------------------+--------------------+---------------------+---------------+--------| |
| | 1 | أحمد علي حسن       | 01012345678        | 0.00 ج.م            | 01/11/2026    |[👁][✏️][💰]| |
| | 2 | طارق محمد إبراهيم  | 01122334455        | 1,200.00 ج.م (مدين) | 28/10/2026    |[👁][✏️][💰]| |
| | 3 | سارة محمود         | 01299887766        | -150.00 ج.م (دائن)  | 15/10/2026    |[👁][✏️][💰]| |
| +-------------------------------------------------------------------------------------+ |
| [PAGINATION: صفحة 1 من 6]                                                               |
+-----------------------------------------------------------------------------------------+
```

---

## C. Design Requirements

- **Canvas Background**: Deep Plum (`#100B18`).
- **Data Table**: Dark Purple surface (`#1C1426`), Muted Purple header (`#30213D`), Purple Border (`#453157`).
- **Balance Styling**:
  - Zero balance: Muted Text (`#B9AFC2`).
  - Positive balance (Customer owes store): Amber text (`#FCD34D`) with bold weight.
  - Negative balance (Store owes customer credit): Green text (`#4ADE80`).
- **Action Icons**:
  - View Profile: `#F4EFF8`
  - Edit Details: `#B9AFC2`
  - Adjust Balance (`[💰]`): Warm Gold (`#F2BE45`)

---

## D. User Interactions

1. **Search**: Real-time debounce filter by name or phone number.
2. **Create Customer Button**: Opens `CustomerCreateModal`.
3. **Adjust Balance Button (`[💰]`)**: Opens `CustomerBalanceAdjustmentModal` prefilled for that customer.
4. **View Profile (`[👁]`)**: Navigates to `/customers/:id`.
5. **Delete Customer**: Confirmation dialog; calls `DELETE /api/v1/customers/{id}` (soft-delete).

---

## E. Data Requirements

### API Contract:
- **HTTP Method**: `GET`
- **Endpoint**: `/api/v1/customers`
- **Query Parameter**: `searchTerm` (string?)
- **Response Body (`IReadOnlyList<CustomerDto>`)**:
  ```json
  [
    {
      "id": 12,
      "name": "طارق محمد إبراهيم",
      "phoneNumber": "01122334455",
      "outstandingBalance": 1200.00,
      "createdAtUtc": "2026-10-28T10:00:00Z"
    }
  ]
  ```

---

## F. Validation & Invariants

- **Phone Uniqueness**: Customer phone number is unique across active clients.
- **Decoupled Balance Rule (DEC-08)**: Balances shown here represent strictly manual adjustments and do NOT fluctuate automatically on cashier sales or subsequent payments.

---

## G. Screen States

1. **Loading**: Skeleton table placeholder.
2. **Success**: Customers list loaded with phone numbers and balances.
3. **Empty**: "لم يتم العثور على عملاء مطابقين للبحث — اضغط تسجيل عميل جديد".
4. **Delete Success**: Row disappears; toast confirms "تم حذف العميل بنجاح".

---

## H. Dependencies

- **Components**: `<app-data-table>`, `<app-button>`, `<app-input>`, `<app-badge>`.
- **Modals**: `<app-customer-create-edit>`, `<app-customer-balance-adjustment-modal>`.
- **Services**: `CustomersService`.

---

## I. Implementation Tasks

1. **Task 12-01-01**: Build `CustomersListComponent` (`customers-list.component.ts`) with search filter using Signals.
2. **Task 12-01-02**: Implement balance formatting (Debit, Credit, Zero) via `EgpCurrencyPipe`.
3. **Task 12-01-03**: Integrate delete confirmation and service data refresh.

---

## J. Acceptance Criteria

- Customers list displays correct names, phones, and independent balances.
- Searching by phone or name executes without lag.
- Delete action soft-deletes customer record safely.
