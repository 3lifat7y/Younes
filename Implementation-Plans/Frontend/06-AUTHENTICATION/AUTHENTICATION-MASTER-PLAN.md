# Authentication & Cashier PIN Master Implementation Plan
## Younes Perfumes & Cosmetics POS System (يونس للعطور ومستحضرات التجميل)

**Document Reference:** `Implementation-Plans/Frontend/06-AUTHENTICATION/AUTHENTICATION-MASTER-PLAN.md`  
**Module:** Authentication & Cashier PIN Entry  
**Author:** Senior Frontend Architect & Security Engineer  
**Date:** November 5, 2026  
**Status:** Approved Master Plan  

---

## 1. Overview & Dual-Auth Architecture

The Younes Perfumes & Cosmetics POS system requires two distinct authentication workflows:

```mermaid
graph TD
    AUTH_ENTRY[User Arrives at POS Terminal] --> AUTH_CHOICE{Select Authentication Method}
    
    AUTH_CHOICE -->|Default Cashier Mode| PIN_PAD[Cashier PIN Entry Screen<br>6-8 Numeric Digits]
    AUTH_CHOICE -->|Manager / Admin Mode| ADMIN_FORM[Admin Login Screen<br>Username & Password]
    
    PIN_PAD -->|POST /api/v1/auth/cashier-pin| API_PIN[Backend CashierPinLoginHandler]
    ADMIN_FORM -->|POST /api/v1/auth/login| API_ADMIN[Backend LoginHandler]
    
    API_PIN -->|200 OK + JWT| CASHIER_SESSION[Issue Cashier JWT Session<br>Role: Cashier]
    API_ADMIN -->|200 OK + JWT| ADMIN_SESSION[Issue Admin JWT Session<br>Role: Admin]
    
    API_PIN -->|401 Locked Out| LOCKOUT[Display 15-Minute Countdown Lockout Screen]
    API_PIN -->|401 Wrong PIN| RETRY[Display Failed Attempts Counter (e.g. 2/5)]
```

### Core Architecture Invariants:
1. **Default Terminal State**: The POS terminal defaults directly to the **Cashier PIN Entry Screen** for rapid, frictionless cashier shift starts and unlocks.
2. **Stateless JWT Tokens**: The backend returns a signed JWT containing claims: `sub`, `unique_name`, `role` (`Cashier` or `Admin`), and expiration timestamp (`ExpiresAtUtc`).
3. **Account Lockout Policy**: After 5 consecutive failed PIN attempts, the backend locks the cashier account for 15 minutes (`PinLockoutEndUtc`). The frontend parses this and renders a live countdown timer.
4. **Rate Limiting**: The backend enforces `AuthRateLimit`. The frontend displays informative cooldown feedback if HTTP 429 is encountered.
5. **No Public Registration**: Account registration does not exist; accounts are provisioned exclusively via database seeding or admin management.

---

## 2. Token Storage & Lifecycle Management

- **Storage Location**: In-memory state managed by `useAuthStore` (Zustand), mirrored to `sessionStorage` or secure HTTP-only cookies where applicable.
- **Axios Request Interceptor**: Automatically attaches `Authorization: Bearer <Token>` to every outgoing API request.
- **Axios Response Interceptor**: Intercepts HTTP 401 Unauthorized responses. If a 401 is received during an active session, the interceptor clears the token, displays an alert ("انتهت صلاحية الجلسة"), and redirects immediately to `/login/pin`.
- **Inactivity Timeout**: Configurable auto-lock after 10 minutes of cashier terminal idle time (no mouse move, touch, or keystrokes).

---

## 3. Screens in This Module

1. **[Cashier PIN Entry Screen](file:///d:/Projects/Unes/Implementation-Plans/Frontend/06-AUTHENTICATION/SCREENS/CASHIER-PIN-ENTRY-SCREEN.md)**: Fast numeric keypad interface for cashiers.
2. **[Admin Password Login Screen](file:///d:/Projects/Unes/Implementation-Plans/Frontend/06-AUTHENTICATION/SCREENS/ADMIN-LOGIN-SCREEN.md)**: Username & password interface for store administrators and inventory managers.

---

## 4. Implementation Tasks

1. **Task 06-00-01**: Implement `authApi.ts` calling `POST /api/v1/auth/cashier-pin`, `POST /api/v1/auth/login`, and `GET /api/v1/auth/me`.
2. **Task 06-00-02**: Implement `authStore.ts` managing token, current user, role, and lockout status.
3. **Task 06-00-03**: Implement automatic token expiration watchdog and idle auto-lock hook (`useIdleTimer`).
4. **Task 06-00-04**: Write unit tests for PIN validation regex (`^[0-9]{6,8}$`) and lockout countdown.

---

## 5. Acceptance Criteria

- Cashier can log in under 3 seconds using the touch keypad or physical numeric keyboard.
- Correct role is assigned (`Cashier` vs `Admin`), controlling feature accessibility.
- Failed attempts show clear feedback; 5 failed attempts locks out the UI with a live countdown timer.
- Logging out or locking terminal immediately purges the active token from memory.
