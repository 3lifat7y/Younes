# Screen Implementation Plan: Change System PIN Screen
## Younes Perfumes & Cosmetics POS System (يونس للعطور ومستحضرات التجميل)

**Document Reference:** `Implementation-Plans/Frontend/16-SETTINGS/SCREENS/CHANGE-SYSTEM-PIN-SCREEN.md`  
**Module:** Settings & Security (`16-SETTINGS`)  
**Screen Name:** Security → Change Shared System PIN  
**Route:** `/settings/pin`  
**Author:** Senior Frontend Architect & Security Engineer  
**Date:** November 5, 2026  
**Status:** Approved Implementation Plan  

---

## A. Screen Overview

- **Screen Name**: Change System PIN Screen (`ChangeSystemPinComponent` — `change-system-pin.component.ts`)
- **Module:** Settings & Security
- **Purpose**: Enables authenticated store staff to securely update the single shared System PIN used across the POS application. Atomically updates the shared PIN hash in backend `SystemAuthSettings`.
- **Route**: `/settings/pin`
- **User Roles**: Single role `Admin` (all authenticated sessions).
- **Requirement References**: `REQ-SET-02`, `DEC-12`.

---

## B. Screen Structure

```text
+-----------------------------------------------------------------------------------------+
| [PIN SETTINGS HEADER]                                                                   |
| - Back Link: [<- العودة إلى الإعدادات]                                                  |
| - Title: الأمان والحماية • تغيير رمز PIN المشترك للنظام (Change System PIN)             |
+-----------------------------------------------------------------------------------------+
|                                                                                         |
|  +-------------------------------------------------------------------+                  |
|  | [تحديث رمز PIN المشترك للنظام (Change Shared System PIN)]         |                  |
|  | هذا الرمز هو الرمز المشترك الوحيد الذي يستخدمه جميع العاملين      |                  |
|  | لتسجيل الدخول إلى نقطة البيع.                                     |                  |
|  |                                                                   |                  |
|  |  رمز PIN الحالي (Current PIN)                                     |                  |
|  |  [ ••••••                                            ] (👁)       |                  |
|  |                                                                   |                  |
|  |  رمز PIN الجديد * (New PIN - 6 إلى 8 أرقام فقط)                   |                  |
|  |  [ ••••••                                            ] (👁)       |                  |
|  |                                                                   |                  |
|  |  تأكيد رمز PIN الجديد * (Confirm New PIN)                         |                  |
|  |  [ ••••••                                            ] (👁)       |                  |
|  |                                                                   |                  |
|  |  [ 🔢 حفظ وتحديث رمز PIN المشترك ]                                |                  |
|  +-------------------------------------------------------------------+                  |
|                                                                                         |
+-----------------------------------------------------------------------------------------+
```

---

## C. Design Requirements

- **Canvas Background**: Deep Plum (`#100B18`).
- **Card**: Muted Purple background (`#30213D`), Purple Border (`#453157`), rounded $16\text{ px}$.
- **Inputs**: Dark Purple background (`#1C1426`), Off White text (`#F4EFF8`), focus ring in Golden Yellow (`#F2BE45`).
- **Masking & Visibility**: Numeric inputs masked by default with an eye toggle icon to inspect entered digits.
- **Submit Button**: Golden Yellow (`#F2BE45`) with Dark Purple text (`#1C1426`), font weight 600.

---

## D. User Interactions

1. **Entering PINs**: User enters Current PIN, New PIN, and Confirm New PIN.
2. **Visibility Toggle**: Clicking the eye icon toggles masking on each respective input.
3. **Submitting Update**: Clicking "حفظ وتحديث رمز PIN المشترك" triggers `PUT /api/v1/settings/pin`.
4. **Instant Invalidation**: The backend replaces the PIN atomically. Current active JWT session continues normally until logout/expiration; all subsequent logins must use the new PIN.
5. **No Local Persistence**: The frontend strictly never stores the PIN in `localStorage`, `sessionStorage`, or persistent application state.

---

## E. Data Requirements

### API Contract:
- **HTTP Method**: `PUT`
- **Endpoint**: `/api/v1/settings/pin` (Alias: `/api/v1/settings/cashier-pin`)
- **Authorization**: `Bearer <Token>` (Requires `[Authorize]`)
- **Request Body (`ChangePinRequest`)**:
  ```json
  {
    "newPin": "654321",
    "currentPin": "123456"
  }
  ```
- **Response**: `204 NoContent`.

---

## F. Validation & Security Rules

- **Format Regex**: `^[0-9]{6,8}$` (Strictly 6 to 8 numeric digits). Rejects alphabetic characters, spaces, or lengths outside 6–8.
- **Confirmation Match**: `confirmNewPin === newPin`.
- **Different PIN Enforced**: `newPin !== currentPin`.
- **Backend Error Responses (RFC 7807 ProblemDetails)**:
  - `400 Bad Request`:
    - `INVALID_CURRENT_PIN`: "رمز PIN الحالي غير صحيح."
    - Validation error: "رمز PIN الجديد يجب أن يتكون من 6 إلى 8 أرقام."
  - `401 Unauthorized`: "انتهت صلاحية الجلسة، يرجى إعادة تسجيل الدخول."

---

## G. Screen States

1. **Initial**: Form clean and ready; focus on Current PIN input.
2. **Submitting**: Spinner on submit button; inputs disabled.
3. **Success**: Form inputs reset; green toast alert: "تم تحديث رمز PIN المشترك للنظام بنجاح".
4. **Error (Invalid Format / Mismatch)**: Field-level red error text below invalid inputs.
5. **Error (Wrong Current PIN)**: Alert banner with red background: "رمز PIN الحالي غير صحيح".

---

## H. Dependencies

- **Components**: `<app-card>`, `<app-button>`, `<app-input>`, `<app-toast>`.
- **Services**: `SettingsService`, `ToastService`.

---

## I. Implementation Tasks

1. **Task 16-03-01**: Build `ChangeSystemPinComponent` (`change-system-pin.component.ts`) with single unified Reactive Form layout.
2. **Task 16-03-02**: Implement Reactive Form validators enforcing `^[0-9]{6,8}$`, non-empty new PIN, and cross-field confirmation match.
3. **Task 16-03-03**: Integrate update method calling `PUT /api/v1/settings/pin` via `SettingsService`.
4. **Task 16-03-04**: Write unit tests for Reactive Form validation and error handling using Angular `TestBed`.

---

## J. Acceptance Criteria

- Any authenticated user can update the shared System PIN.
- Enforces strictly 6–8 numeric digits.
- Rejects submissions if confirm PIN does not match.
- Displays immediate Arabic feedback if current PIN is incorrect.
- Success toast confirms update; previous PIN stops working immediately on subsequent logins.
