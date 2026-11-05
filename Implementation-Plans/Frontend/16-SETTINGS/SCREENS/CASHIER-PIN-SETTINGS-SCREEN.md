# Screen Implementation Plan: Cashier PIN Management Screen
## Younes Perfumes & Cosmetics POS System (يونس للعطور ومستحضرات التجميل)

**Document Reference:** `Implementation-Plans/Frontend/16-SETTINGS/SCREENS/CASHIER-PIN-SETTINGS-SCREEN.md`  
**Module:** Settings & User Administration (`16-SETTINGS`)  
**Screen Name:** Cashier PIN Self-Service & Admin PIN Reset  
**Route:** `/settings/pin`  
**Author:** Senior Frontend Architect & Security Engineer  
**Date:** November 5, 2026  
**Status:** Approved Implementation Plan  

---

## A. Screen Overview

- **Screen Name**: Cashier PIN Management Screen (`CashierPinSettingsScreen.tsx`)
- **Module:** Settings & Security
- **Purpose**: Facilitates the configuration and maintenance of the 6-to-8 digit numeric Cashier PIN used for terminal authentication. Provides two role-scoped workflows: Cashier Self-Service PIN Change (requires current PIN) and Administrator PIN Reset (resets any cashier's PIN without knowing the old PIN).
- **Route**: `/settings/pin`
- **User Roles**: Cashier (Self-service only), Administrator (Admin reset only).
- **Requirement References**: `REQ-SET-02`, `REQ-SET-03`, `REQ-AUT-01`, `DEC-12`.

---

## B. Screen Structure

```text
+-----------------------------------------------------------------------------------------+
| [PIN SETTINGS HEADER]                                                                   |
| - Back Link: [<- العودة إلى الإعدادات]                                                  |
| - Title: إدارة الرمز السري للكاشير (Cashier PIN Management)                             |
+-----------------------------------------------------------------------------------------+
| [DYNAMIC VIEW BASED ON LOGGED-IN ROLE]                                                  |
|                                                                                         |
|  IF LOGGED-IN USER IS CASHIER:                                                          |
|  +-------------------------------------------------------------------+                  |
|  | [تحديث الرمز السري الشخصي للكاشير (Self-Service PIN Change)]      |                  |
|  |                                                                   |                  |
|  |  رمز PIN الحالي *                                                 |                  |
|  |  [ ••••••                                                    ]    |                  |
|  |                                                                   |                  |
|  |  رمز PIN الجديد * (6 إلى 8 أرقام فقط)                             |                  |
|  |  [ ••••••                                                    ]    |                  |
|  |                                                                   |                  |
|  |  تأكيد رمز PIN الجديد *                                           |                  |
|  |  [ ••••••                                                    ]    |                  |
|  |                                                                   |                  |
|  |  [ 🔢 حفظ الرمز السري الجديد ]                                    |                  |
|  +-------------------------------------------------------------------+                  |
|                                                                                         |
|  IF LOGGED-IN USER IS ADMINISTRATOR:                                                    |
|  +-------------------------------------------------------------------+                  |
|  | [إعادة تعيين الرمز السري للكاشير بواسطة الإدارة (Admin PIN Reset)] |                  |
|  |                                                                   |                  |
|  |  اختر حساب الكاشير المراد تعديل رمزه *                            |                  |
|  |  [ cashier1 (أحمد علي - كاشير المتجر الرئيسي)                 v ] |                  |
|  |                                                                   |                  |
|  |  الرمز السري الجديد للكاشير * (6 إلى 8 أرقام فقط)                 |                  |
|  |  [ 654321                                                    ]    |                  |
|  |                                                                   |                  |
|  |  [!] بصفتك مديراً، يمكنك تعيين رمز جديد مباشرة دون الحاجة للرمز   |                  |
|  |      القديم في حال نسيانه أو قفل الحساب.                          |                  |
|  |                                                                   |                  |
|  |  [ 🔄 تعيين رمز PIN الجديد فوراً ]                                |                  |
|  +-------------------------------------------------------------------+                  |
+-----------------------------------------------------------------------------------------+
```

---

## C. Design Requirements

- **Canvas Background**: Deep Plum (`#100B18`).
- **Card**: Muted Purple background (`#30213D`), Purple Border (`#453157`), rounded $16\text{ px}$.
- **Numeric Pin Masking**: Large masked dots or numeric font with tabular figures.
- **Submit Button**: Golden Yellow (`#F2BE45`) with Dark Purple text (`#1C1426`).

---

## D. User Interactions

1. **Cashier Self-Service Flow**:
   - Cashier enters Current PIN, New PIN, and Confirm PIN.
   - Calls `PUT /api/v1/settings/cashier-pin`.
   - On success: toast confirms "تم تحديث رمز PIN بنجاح".
2. **Administrator Reset Flow**:
   - Admin selects target cashier account from dropdown.
   - Enters New PIN (6 to 8 digits).
   - Calls `PUT /api/v1/settings/cashier-pin/{userId}`.
   - On success: toast confirms "تمت إعادة تعيين رمز PIN لحساب {username} بنجاح". If the account was locked out, lockout is immediately cleared.

---

## E. Data Requirements

### API Contracts:
1. **Cashier Change PIN**: `PUT /api/v1/settings/cashier-pin`
   - Authorization: `[Authorize(Roles = "Cashier")]`
   - Request Body:
     ```json
     {
       "currentPin": "123456",
       "newPin": "654321"
     }
     ```
   - Response: `204 NoContent`.
2. **Admin Reset Cashier PIN**: `PUT /api/v1/settings/cashier-pin/{userId}`
   - Authorization: `[Authorize(Roles = "Admin")]`
   - Request Body:
     ```json
     {
       "newPin": "654321"
     }
     ```
   - Response: `204 NoContent`.

---

## F. Validation & Security Rules

- **Format Regex**: `^[0-9]{6,8}$` (Strictly 6 to 8 numeric digits). Rejects alphabetic characters, spaces, or lengths outside 6–8.
- **Cashier Verification**: Cashier self-service must supply valid current PIN.
- **Admin Clearance**: Admin reset immediately clears any active lockout (`PinLockoutEndUtc = null`).

---

## G. Screen States

1. **Role Scoped Render**: Renders Cashier card if user is `Cashier`; renders Admin reset console if user is `Admin`.
2. **Submitting**: Spinner on submit button.
3. **Success**: Form resets; success toast shown.
4. **Error (Invalid PIN / Format Error)**: Field-level red error text.

---

## H. Dependencies

- **Components**: `<Card />`, `<Button />`, `<Input />`, `<Select />`.
- **API**: `settingsApi.changeCashierPin`, `settingsApi.adminResetCashierPin`.

---

## I. Implementation Tasks

1. **Task 16-03-01**: Build `CashierPinSettingsScreen.tsx` with conditional role-based views.
2. **Task 16-03-02**: Implement Zod validation enforcing regex `^[0-9]{6,8}$`.
3. **Task 16-03-03**: Integrate `PUT /api/v1/settings/cashier-pin` and `PUT /api/v1/settings/cashier-pin/{userId}` mutations.

---

## J. Acceptance Criteria

- Cashier can successfully change their own PIN with current PIN verification.
- Admin can reset any cashier's PIN without knowing old PIN.
- Rejects invalid PIN formats (e.g. 4 digits or non-numeric strings).
- Clears account lockout upon admin reset.
