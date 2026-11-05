# Screen Implementation Plan: Customer Create / Edit Screen
## Younes Perfumes & Cosmetics POS System (يونس للعطور ومستحضرات التجميل)

**Document Reference:** `Implementation-Plans/Frontend/12-CUSTOMERS/SCREENS/CUSTOMER-CREATE-EDIT-SCREEN.md`  
**Module:** Customers (`12-CUSTOMERS`)  
**Screen Name:** Customer Registration & Contact Edit  
**Route:** `/customers/create`, `/customers/:id/edit` (or Modal Dialog)  
**Author:** Senior Frontend Architect & Business Analyst  
**Date:** November 5, 2026  
**Status:** Approved Implementation Plan  

---

## A. Screen Overview

- **Screen Name**: Customer Create / Edit Screen (`CustomerCreateEditComponent` — `customer-create-edit.component.ts`)
- **Module:** Customers
- **Purpose**: Facilitates registration of new customers or updating contact information for existing clients. Captures customer name and unique phone number. When creating a customer, an optional initial balance can be established.
- **Route**: Modal dialog launched from Customers List or POS Register quick customer modal.
- **User Roles**: Single system role `Admin` assigned to all authenticated sessions.
- **Requirement References**: `REQ-CST-01`, `DEC-08`, `DEC-12`.

---

## B. Screen Structure

```text
+-------------------------------------------------------------------------+
| [MODAL HEADER]                                                          |
| - Title: تسجيل عميل جديد (New Customer) / تعديل بيانات العميل           |
| - Close Button: [X]                                                     |
+-------------------------------------------------------------------------+
| [CUSTOMER FORM]                                                         |
|                                                                         |
|  اسم العميل بالكامل (Customer Full Name) *                              |
|  [ طارق محمد إبراهيم                                                  ] |
|                                                                         |
|  رقم الهاتف المحمول (Mobile Phone Number) *                             |
|  [ 01122334455                                                        ] |
|  (رقم فريد للتواصل وربط فواتير المبيعات)                                |
|                                                                         |
|  [يظهر فقط عند الإنشاء الجديد]:                                         |
|  الرصيد الافتتاحي المستقل (Initial Balance - ج.م) (اختياري)             |
|  [ 0.00                                                               ] |
|  (موجب = مدين للمتجر | سالب = دائن له رصيد)                             |
|                                                                         |
|  [ إلغاء ]                               [ حفظ بيانات العميل (Save) ]   |
+-------------------------------------------------------------------------+
```

---

## C. Design Requirements

- **Surface**: Muted Purple background (`#30213D`), Purple Border (`#453157`), rounded $16\text{ px}$.
- **Inputs**: Dark Purple background (`#1C1426`), Off White text (`#F4EFF8`), focus ring in Golden Yellow (`#F2BE45`).
- **Submit Button**: Golden Yellow (`#F2BE45`) with Dark Purple text (`#1C1426`), size `lg`.

---

## D. User Interactions

1. **Entering Name**: Cashier types customer name ($\le 150$ chars).
2. **Entering Phone**: Cashier types phone number (digits only, e.g. `01012345678`).
3. **Submitting Form**:
   - Create: Calls `POST /api/v1/customers`.
   - Update: Calls `PUT /api/v1/customers/{id}`.
4. **Success**: Closes modal; returns new customer object (instantly selected if launched from POS cashier register).

---

## E. Data Requirements

### API Contracts:
1. **Create Customer**: `POST /api/v1/customers`
   - Request Body:
     ```json
     {
       "name": "طارق محمد إبراهيم",
       "phoneNumber": "01122334455",
       "initialBalance": 0.00
     }
     ```
   - Response (`CustomerDto`): Created customer with ID.
2. **Update Customer**: `PUT /api/v1/customers/{id}`
   - Request Body:
     ```json
     {
       "name": "طارق محمد إبراهيم",
       "phoneNumber": "01122334455"
     }
     ```

---

## F. Validation & Invariants

- **Phone Number Validation**: Required, $\le 20$ characters, unique across all customers. If duplicate phone number is submitted, backend returns 409 Conflict: "A customer with this phone number already exists."
- **Name Validation**: Required, $\le 150$ characters.
- **Decoupled Balance Rule**: Once created, balance modifications must be performed through the dedicated balance adjustment endpoint.

---

## G. Screen States

1. **Initial**: Form empty (or prefilled with existing contact info).
2. **Submitting**: Spinner on submit button.
3. **Success**: Toast: "تم حفظ بيانات العميل بنجاح".
4. **Conflict Error (409)**: "رقم الهاتف مسجل بالفعل لعميل آخر في المتجر".

---

## H. Dependencies

- **Components**: `<app-modal>`, `<app-button>`, `<app-input>`.
- **Services**: `CustomersService`.

---

## I. Implementation Tasks

1. **Task 12-02-01**: Build `CustomerCreateEditComponent` (`customer-create-edit.component.ts`) using Angular Reactive Forms (`FormGroup`).
2. **Task 12-02-02**: Add Egyptian phone number validation rule in Reactive Form.
3. **Task 12-02-03**: Handle 409 Conflict gracefully with inline field error on phone number control.

---

## J. Acceptance Criteria

- Customer is created/updated with valid name and unique phone number.
- Duplicate phone numbers are rejected with clear error feedback.
- Quick customer creation in POS register immediately selects the newly created customer.
