# Screen Implementation Plan: Administrator Login Screen
## Younes Perfumes & Cosmetics POS System (يونس للعطور ومستحضرات التجميل)

**Document Reference:** `Implementation-Plans/Frontend/06-AUTHENTICATION/SCREENS/ADMIN-LOGIN-SCREEN.md`  
**Module:** Authentication (`06-AUTHENTICATION`)  
**Screen Name:** Administrator Password Login  
**Route:** `/login/admin`  
**Author:** Senior Frontend Architect  
**Date:** November 5, 2026  
**Status:** Approved Implementation Plan  

---

## A. Screen Overview

- **Screen Name**: Administrator Password Login Screen (`AdminLoginScreen.tsx`)
- **Module**: Authentication
- **Purpose**: Authenticates system administrators and store managers using their unique username and alphanumeric password, granting elevated access (`Admin` role) to purchase cancellations, inventory audits, cashier PIN resets, and system settings.
- **Route**: `/login/admin`
- **User Roles**: Administrator (primarily), Cashiers with standard password accounts.
- **Requirement References**: `REQ-AUT-02`, `DEC-12`.

---

## B. Screen Structure

```text
+-------------------------------------------------------------------------+
|                                                                         |
|                     [YOUNES PERFUMES & COSMETICS]                       |
|                       يونس للعطور ومستحضرات التجميل                     |
|                                                                         |
|                 +-------------------------------------+                 |
|                 |          دخول الإدارة والمدير       |                 |
|                 |      أدخل بيانات حساب الإدارة       |                 |
|                 |                                     |                 |
|                 |  اسم المستخدم (Username)            |                 |
|                 |  [ admin                          ] |                 |
|                 |                                     |                 |
|                 |  كلمة المرور (Password)             |                 |
|                 |  [ ••••••••••••••••••       (eye) ] |                 |
|                 |                                     |                 |
|                 |  [ دخول الإدارة (Login)           ] |                 |
|                 |                                     |                 |
|                 |  [<- العودة لتسجيل دخول الكاشير (PIN)]                |
|                 +-------------------------------------+                 |
|                                                                         |
+-------------------------------------------------------------------------+
```

---

## C. Design Requirements

- **Canvas Background**: Deep Plum (`#100B18`).
- **Container Panel**: Muted Purple (`#30213D`) with 1px border (`#453157`), rounded $20\text{ px}$.
- **Input Fields**: Muted Purple background (`#1C1426`), Off White text (`#F4EFF8`), Warm Gold focus outline (`ring-[#F2BE45]`).
- **Submit Button**: Golden Yellow (`#F2BE45`) with Dark Purple text (`#1C1426`), SemiBold (600).
- **Secondary Link**: Muted Text (`#B9AFC2`) with hover transition to Warm Gold (`#D99B32`).

---

## D. User Interactions

1. **Entering Credentials**: Cashier/Manager types username and password. `Tab` key moves between inputs.
2. **Password Visibility Toggle**: Clicking eye icon toggles password mask between dots and plain text.
3. **Submitting Form**: Pressing `Enter` or clicking "دخول الإدارة" sends `POST /api/v1/auth/login`.
4. **Returning to PIN Entry**: Clicking "العودة لتسجيل دخول الكاشير" navigates back to `/login/pin`.

---

## E. Data Requirements

### API Contract:
- **HTTP Method**: `POST`
- **Endpoint**: `/api/v1/auth/login`
- **Request Body**:
  ```json
  {
    "username": "admin",
    "password": "Password123!"
  }
  ```
- **Response Body (`LoginResponseDto`)**:
  ```json
  {
    "token": "eyJhbGciOiJIUzI1NiIs...",
    "username": "admin",
    "role": "Admin",
    "expiresAtUtc": "2026-11-05T22:45:00Z"
  }
  ```

---

## F. Validation

- **Client Validation (Zod Schema)**:
  - `username`: Required, minimum 3 characters.
  - `password`: Required, minimum 6 characters.
- **Backend Error Responses**:
  - 400 Bad Request: "Username is required." / "Password is required."
  - 401 Unauthorized: "Invalid username or password."

---

## G. Screen States

1. **Initial**: Form empty, cursor auto-focused on Username input.
2. **Loading**: Submit button shows loading spinner; inputs disabled.
3. **Success**: Toast alert ("مرحباً بك، سيادة المدير"); instant redirect to `/dashboard`.
4. **Validation Error**: Red input borders and helper error text below invalid fields.
5. **Unauthorized (Wrong Credentials)**: Alert banner with red background: "اسم المستخدم أو كلمة المرور غير صحيحة".

---

## H. Dependencies

- **Components**: `<Button />`, `<Input />`, `<Toast />`.
- **API Client**: `apiClient.ts` calling `authApi.login`.
- **Store**: `useAuthStore` setting token and Admin role claims.

---

## I. Implementation Tasks

1. **Task 06-02-01**: Build `AdminLoginScreen.tsx` using React Hook Form and Zod.
2. **Task 06-02-02**: Add password visibility toggle component.
3. **Task 06-02-03**: Integrate mutation hook with `POST /api/v1/auth/login`.
4. **Task 06-02-04**: Write form validation and 401 handling unit tests.

---

## J. Acceptance Criteria

- Administrator can log in with valid credentials, receiving the `Admin` role.
- Incorrect credentials display clear Arabic error feedback without page reload.
- Switching between Cashier PIN and Admin Login is instantaneous.
