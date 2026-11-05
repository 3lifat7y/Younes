# Screen Implementation Plan: System PIN Login Screen
## Younes Perfumes & Cosmetics POS System (يونس للعطور ومستحضرات التجميل)

**Document Reference:** `Implementation-Plans/Frontend/06-AUTHENTICATION/SCREENS/SYSTEM-PIN-LOGIN-SCREEN.md`  
**Module:** Authentication (`06-AUTHENTICATION`)  
**Screen Name:** System PIN Quick Login / Terminal Unlock  
**Route:** `/login` (Default Application Entry Point)  
**Author:** Senior Frontend Architect & UI Engineer  
**Date:** November 5, 2026  
**Status:** Approved Implementation Plan  

---

## A. Screen Overview

- **Screen Name**: System PIN Login Screen (`SystemPinLoginComponent` — `system-pin-login.component.ts`)
- **Module**: Authentication
- **Purpose**: Provides the single, centralized, lightning-fast numeric PIN authentication interface for the entire POS application. Serves both initial system login and re-authentication after an **Inactivity Auto Lock (10 minutes)** or **Manual Lock (`Ctrl + L` / Topbar Lock Button)**. When locked, previous application views are completely removed from the DOM and the active JWT is destroyed. Upon successful re-authentication, the screen seamlessly restores the user's previous route, navigation state, and active Sales Draft.
- **Route**: `/login` (Default application entry point and full-page lock destination).
- **User Roles**: Single role `Admin` assigned to all authenticated sessions.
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
|                 | [LOCK STATUS BANNER - IF LOCKED]    |                 |
|                 | 🔒 تم قفل نقطة البيع لعدم النشاط    |                 |
|                 | وقت القفل: 04:15 م (بتوقيت القاهرة) |                 |
|                 +-------------------------------------+                 |
|                 |         تسجيل الدخول إلى النظام     |                 |
|                 |     أدخل رمز PIN المشترك لبدء العمل |                 |
|                 |                                     |                 |
|                 |          [ • • • • • • ] (👁)       |                 |
|                 |      (Masked PIN Display & Toggle)  |                 |
|                 |                                     |                 |
|                 |          [ 1 ]  [ 2 ]  [ 3 ]        |                 |
|                 |          [ 4 ]  [ 5 ]  [ 6 ]        |                 |
|                 |          [ 7 ]  [ 8 ]  [ 9 ]        |                 |
|                 |          [ C ]  [ 0 ]  [ ⌫ ]        |                 |
|                 |                                     |                 |
|                 |       [ دخول النظام (Enter) ]       |                 |
|                 |                                     |                 |
|                 |   نظام آمن • صلاحيات كاملة للإدارة   |                 |
|                 +-------------------------------------+                 |
|                                                                         |
+-------------------------------------------------------------------------+
```

### Layout Sections:
1. **Brand Ambient Canvas**: Centered luxury card framed on Deep Plum (`#100B18`) background with subtle gold radial glow behind the card. Zero underlying application screens or sidebars rendered.
2. **Lock Status Banner (Conditional)**: Renders when the user was redirected due to an Auto Lock or Manual Lock event:
   - Auto Lock: Amber/Gold lock badge with *"تم قفل نقطة البيع تلقائياً لعدم النشاط (10 دقائق)"*.
   - Manual Lock: Purple/Gold badge with *"تم قفل الشاشة يدوياً (Ctrl + L)"*.
   - Timestamp: Displays local Cairo time of the lock trigger.
3. **Header Title & Subtitle**: Store Arabic identity in Gold (`#F2BE45`) and clear instruction text in Muted Text (`#B9AFC2`).
4. **Masked PIN Dot Indicators**: 6 to 8 luxury gold circles that fill as digits are entered, with an optional show/hide toggle icon.
5. **On-Screen Touch Numeric Keypad**: $3 \times 4$ tactile buttons for touch terminals.
6. **Action Button**: Primary "دخول النظام" button triggering instant verification.

---

## C. Design Requirements

- **Canvas Background**: Deep Plum (`#100B18`).
- **Card Surface**: Muted Purple (`#30213D`) with 1px border in Purple Border (`#453157`), rounded $20\text{ px}$, elevated shadow (`shadow-2xl`).
- **Lock Notice Container**: Muted Amber/Purple container (`#78350F`/30 or `#453157`/50) with subtle Gold border (`#D99B32`), rounded $10\text{ px}$.
- **Keypad Buttons**: Dark Purple background (`#1C1426`), Off White text (`#F4EFF8`), border (`#453157`). Active state: scales to 95% with gold highlight border (`border-[#F2BE45]`).
- **Filled PIN Dots**: Golden Yellow (`#F2BE45`) glowing dots (`box-shadow: 0 0 8px #F2BE45`).
- **Empty PIN Dots**: Hollow rings with border `#453157`.
- **Primary Submit Button**: Golden Yellow (`#F2BE45`) with Dark Purple bold text (`#1C1426`).

---

## D. User Interactions & Session Restoration Workflow

1. **Typing on Physical Keyboard**: Key strokes `0`–`9` immediately append digits; `Backspace` deletes last digit; `Escape` clears all; `Enter` submits PIN.
2. **Tapping Touch Keypad**: Tapping number buttons appends digits; tapping `C` clears input; tapping `⌫` removes previous digit.
3. **Show/Hide PIN Option**: Clicking the eye toggle icon switches the display between masked luxury gold dots and clear tabular digits.
4. **Submitting PIN**: Triggers `POST /api/v1/auth/login` (or alias `POST /api/v1/auth/cashier-pin`).
5. **Post-Authentication Session Restoration**:
   - Stores newly issued JWT in `AuthService`.
   - Inspects `LockService` and `SessionRestorationService`:
     - If `previousRoute` exists (e.g., `/pos`, `/purchases`, `/inventory`), the router navigates back to `previousRoute`.
     - Non-sensitive filters, search queries, and pagination parameters are rehydrated from the restoration service.
     - **Sales Draft Restoration**: If returning to `/pos` with a preserved `activeSalesDraftId`, triggers `PosService` to fetch `GET /api/v1/pos/drafts/{id}`, restoring all line items, quantities, and prices without creating a duplicate draft.
     - If no `previousRoute` exists, navigates to the default `/dashboard`.
   - Clears lock state (`LockService.unlockTerminal()`).

---

## E. Data Requirements

### API Contract:
- **HTTP Method**: `POST`
- **Endpoint**: `/api/v1/auth/login` (Alias: `/api/v1/auth/cashier-pin`)
- **Rate Limit**: Governed by backend `AuthRateLimit` policy per client IP.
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
    "username": "System",
    "role": "Admin",
    "expiresAtUtc": "2026-11-05T23:30:00Z"
  }
  ```

---

## F. Validation & Security

- **Format Regex**: `^[0-9]{6,8}$` (PIN must consist strictly of 6 to 8 numeric digits).
- **Client-Side Errors**:
  - Length $<6$: "يجب أن يتكون رمز PIN من 6 إلى 8 أرقام."
  - Non-numeric characters: Disallowed at the input interceptor level.
- **Backend Error Responses (RFC 7807)**:
  - `400 Bad Request`: "PIN must be strictly between 6 and 8 numeric digits."
  - `401 Unauthorized`: "Invalid PIN."
  - `429 Too Many Requests`: "تم تجاوز عدد المحاولات المسموح بها مؤقتاً، يرجى الانتظار دقيقة قبل المحاولة مرة أخرى."

---

## G. Screen States

1. **Initial**: Empty PIN dots (6 slots displayed by default, expands up to 8). Keypad enabled.
2. **Locked State**: Displays lock status banner ("🔒 تم قفل نقطة البيع لعدم النشاط / يدوياً") with Cairo timestamp. Keypad active for re-authentication.
3. **Loading**: Submit button shows gold spinner; keypad disabled; dots display subtle pulsing wave.
4. **Success**: Dots pulse green; router seamlessly restores previous route or redirects to `/dashboard`.
5. **Validation Error**: Dots shake horizontally with red glow (`#EF4444`); error message appears below dots: "رمز PIN غير صحيح".
6. **Rate-Limited State (HTTP 429)**: Keypad temporarily disabled with warning toast and cooldown timer:
   - Amber alert: "تم إيقاف المحاولات مؤقتاً لحماية النظام".

---

## H. Dependencies

- **Components**: `<app-touch-keypad>`, `<app-button>`, `<app-loading-spinner>`, `<app-badge>`.
- **Services**: `AuthService` (stores JWT, `role: 'Admin'`), `LockService` (lock status and trigger reason), `SessionRestorationService` (restorable navigation state and active draft ID), `InactivityLockService`.
- **Backend API**: `POST /api/v1/auth/login`.

---

## I. Implementation Tasks

1. **Task 06-01-01**: Build `SystemPinLoginComponent` (`system-pin-login.component.ts`) with centered luxury card layout, lock banner, and Arabic RTL typography.
2. **Task 06-01-02**: Integrate Reactive Form (`loginForm`) with `pinValidator()` (6–8 digits) and touch keypad / physical keyboard listeners.
3. **Task 06-01-03**: Implement PIN shake animation, masking indicator dots, and show/hide toggle.
4. **Task 06-01-04**: Implement client-side rate limit and cooldown handling for HTTP 429.
5. **Task 06-01-05**: Connect `AuthService.loginWithPin()` calling `POST /api/v1/auth/login`.
6. **Task 06-01-06**: Integrate session restoration redirect to `previousRoute` and active Sales Draft rehydration via `SessionRestorationService`.

---

## J. Acceptance Criteria

- All POS staff authenticate with the single shared System PIN.
- Authentication takes under 2 seconds.
- Physical keyboard and touch keypad are completely synchronized.
- Incorrect PIN triggers immediate horizontal shake feedback and clears input.
- HTTP 429 displays a non-blocking temporary cooldown message without storewide terminal lockout.
- When arriving from an Auto Lock or Manual Lock event, renders the locked terminal indicator banner.
- Under lock, the active JWT is completely cleared, and underlying views are invisible.
- Successful authentication restores the previous route, active filters, and open Sales Draft without creating duplicate drafts.
