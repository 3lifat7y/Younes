# Screen Implementation Plan: Cashier PIN Entry Screen
## Younes Perfumes & Cosmetics POS System (يونس للعطور ومستحضرات التجميل)

**Document Reference:** `Implementation-Plans/Frontend/06-AUTHENTICATION/SCREENS/CASHIER-PIN-ENTRY-SCREEN.md`  
**Module:** Authentication (`06-AUTHENTICATION`)  
**Screen Name:** Cashier PIN Quick Unlock / Terminal Login  
**Route:** `/login/pin` (Default Application Entry)  
**Author:** Senior Frontend Architect & UI Engineer  
**Date:** November 5, 2026  
**Status:** Approved Implementation Plan  

---

## A. Screen Overview

- **Screen Name**: Cashier PIN Entry Screen (`CashierPinScreen.tsx`)
- **Module**: Authentication
- **Purpose**: Provides a lightning-fast, touch-friendly, and keyboard-friendly numeric PIN authentication interface for cashiers on shift. Enables quick switching between cashiers and unlocks the terminal in under 2 seconds.
- **Route**: `/login/pin` (also redirected from `/` if unauthenticated).
- **User Roles**: Cashier (primary), Administrator (can also log in with PIN if provisioned).
- **Requirement References**: `REQ-AUT-01`, `DEC-12`.

---

## B. Screen Structure

```text
+-------------------------------------------------------------------------+
|                                                                         |
|                     [YOUNES PERFUMES & COSMETICS]                       |
|                       يونس للعطور ومستحضرات التجميل                     |
|                                                                         |
|                 +-------------------------------------+                 |
|                 |       تسجيل دخول الكاشير (رمز PIN)  |                 |
|                 |     أدخل رمز الكاشير السري للمتابعة |                 |
|                 |                                     |                 |
|                 |             [ • • • • • • ]         |                 |
|                 |      (Masked PIN Display Dots)      |                 |
|                 |                                     |                 |
|                 |          [ 1 ]  [ 2 ]  [ 3 ]        |                 |
|                 |          [ 4 ]  [ 5 ]  [ 6 ]        |                 |
|                 |          [ 7 ]  [ 8 ]  [ 9 ]        |                 |
|                 |          [ C ]  [ 0 ]  [ ⌫ ]        |                 |
|                 |                                     |                 |
|                 |     [ دخول الكاشير (Enter) ]        |                 |
|                 |                                     |                 |
|                 |  [-> الدخول بحساب المدير (كلمة المرور)]                |
|                 +-------------------------------------+                 |
|                                                                         |
+-------------------------------------------------------------------------+
```

### Layout Sections:
1. **Brand Ambient Canvas**: Centered luxury card framed on Deep Plum (`#100B18`) background with subtle gold radial glow behind the card.
2. **Header Title & Subtitle**: Store Arabic identity in Gold (`#F2BE45`) and instruction text in Muted Text (`#B9AFC2`).
3. **Masked PIN Dot Indicators**: 6 to 8 luxury gold circles that fill as digits are entered.
4. **On-Screen Touch Numeric Keypad**: $3 \times 4$ tactile buttons for touch terminals.
5. **Action Buttons**: Primary "دخول الكاشير" button and secondary link "الدخول بحساب المدير (اسم المستخدم وكلمة المرور)".

---

## C. Design Requirements

- **Canvas Background**: Deep Plum (`#100B18`).
- **Card Surface**: Muted Purple (`#30213D`) with 1px border in Purple Border (`#453157`), rounded $20\text{ px}$, elevated shadow (`shadow-2xl`).
- **Keypad Buttons**: Dark Purple background (`#1C1426`), Off White text (`#F4EFF8`), border (`#453157`). Active state: scales to 95% with gold highlight border (`border-[#F2BE45]`).
- **Filled PIN Dots**: Golden Yellow (`#F2BE45`) glowing dots (`box-shadow: 0 0 8px #F2BE45`).
- **Empty PIN Dots**: Hollow rings with border `#453157`.
- **Primary Submit Button**: Golden Yellow (`#F2BE45`) with Dark Purple bold text (`#1C1426`).

---

## D. User Interactions

1. **Typing on Physical Keyboard**: Key strokes `0`–`9` immediately append digits; `Backspace` deletes last digit; `Escape` clears all; `Enter` submits PIN.
2. **Tapping Touch Keypad**: Tapping number buttons appends digits; tapping `C` clears input; tapping `⌫` removes previous digit.
3. **Submitting PIN**: Triggers `POST /api/v1/auth/cashier-pin`. On success, redirects to `/dashboard` (or cached `returnUrl`).
4. **Switching to Admin Login**: Clicking the link navigates to `/login/admin`.

---

## E. Data Requirements

### API Contract:
- **HTTP Method**: `POST`
- **Endpoint**: `/api/v1/auth/cashier-pin`
- **Rate Limit**: Governed by backend `AuthRateLimit` policy.
- **Request Body**:
  ```json
  {
    "pin": "123456"
  }
  ```
- **Response Body (`LoginResponseDto`)**:
  ```json
  {
    "token": "eyJhbGciOiJIUzI1NiIs...",
    "username": "cashier1",
    "role": "Cashier",
    "expiresAtUtc": "2026-11-05T22:45:00Z"
  }
  ```

---

## F. Validation

- **Format Regex**: `^[0-9]{6,8}$` (PIN must consist strictly of 6 to 8 numeric digits).
- **Client-Side Errors**:
  - Length $<6$: "يجب أن يتكون الرمز من 6 إلى 8 أرقام."
  - Non-numeric characters: Disallowed at the input interceptor level.
- **Backend Validation Errors (RFC 7807)**:
  - 400 Bad Request: "PIN must be strictly between 6 and 8 numeric digits."
  - 401 Unauthorized: "Invalid Cashier PIN."
  - 401 Locked Out: "Account is temporarily locked due to 5 consecutive failed attempts. Please wait 15 minutes or contact an Administrator."

---

## G. Screen States

1. **Initial**: Empty PIN dots (6 slots displayed by default, expands up to 8). Keypad enabled.
2. **Loading**: Submit button shows gold spinner; keypad disabled; dots display subtle pulsing wave.
3. **Success**: Dots pulse green; instant redirect to `/dashboard`.
4. **Validation Error**: Dots shake horizontally with red glow (`#EF4444`); error message appears below dots.
5. **Unauthorized (Wrong PIN)**: Shake animation; error text: "رمز الكاشير غير صحيح (المحاولات المتبقية: 3)"; input clears automatically.
6. **Account Locked Out State**: Keypad replaced by a prominent Lockout Alert card:
   - Red padlock icon.
   - Text: "تم قفل الحساب مؤقتاً بسبب 5 محاولات خاطئة".
   - Live countdown timer: `14:59 متبقية` (updating every second).
   - "تواصل مع المدير لإعادة تعيين الرمز فوراً" with shortcut to Admin Login.

---

## H. Dependencies

- **Components**: `<NumericKeypad />`, `<Button />`, `<LoadingSpinner />`.
- **Stores**: `useAuthStore` (receives token and role).
- **Backend API**: `POST /api/v1/auth/cashier-pin`.

---

## I. Implementation Tasks

1. **Task 06-01-01**: Build `CashierPinScreen.tsx` with centered luxury card layout.
2. **Task 06-01-02**: Integrate `NumericKeypad` and global keyboard event listener.
3. **Task 06-01-03**: Implement PIN shake animation and masking indicator dots.
4. **Task 06-01-04**: Implement countdown timer for 15-minute lockout state.
5. **Task 06-01-05**: Connect mutation hook calling `POST /api/v1/auth/cashier-pin`.

---

## J. Acceptance Criteria

- Cashier can authenticate in under 2 seconds.
- Physical keyboard and touch keypad are completely synchronized.
- Entering 5 incorrect PINs triggers the lockout screen with live 15-minute countdown.
- Successful login issues JWT, stores Cashier role, and navigates to the POS workspace or Dashboard.
