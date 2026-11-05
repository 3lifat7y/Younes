# Authentication & System PIN Master Implementation Plan
## Younes Perfumes & Cosmetics POS System (يونس للعطور ومستحضرات التجميل)

**Document Reference:** `Implementation-Plans/Frontend/06-AUTHENTICATION/AUTHENTICATION-MASTER-PLAN.md`  
**Module:** Authentication & Shared System PIN  
**Author:** Senior Frontend Architect & Security Engineer  
**Date:** November 5, 2026  
**Status:** Approved Master Plan  

---

## 1. Overview & Shared System PIN Architecture

The Younes Perfumes & Cosmetics POS system operates on a **Shared System PIN Authentication Model** with complete session lifecycle management:

```mermaid
graph TD
    AUTH_ENTRY[User Arrives at POS Terminal] --> PIN_PAD[System PIN Login Screen<br>/login<br>6-8 Numeric Digits]
    
    PIN_PAD -->|POST /api/v1/auth/login| API_PIN[Backend PinLoginHandler]
    
    API_PIN -->|200 OK + JWT| SYSTEM_SESSION[Issue System JWT Session<br>Role: Admin, Subject: 1, Name: System]
    
    API_PIN -->|401 Wrong PIN| SHAKE[Shake Animation & Re-enter PIN]
    API_PIN -->|429 Rate Limited| COOLDOWN[Display Temporary IP Cooldown Alert]
    
    SYSTEM_SESSION --> ROUTE_CHECK{Is Previous Route Stored?}
    ROUTE_CHECK -->|Yes| RESTORE[Restore Previous Route & State<br>Re-fetch Active Draft without Duplicate]
    ROUTE_CHECK -->|No| DASHBOARD[Redirect to /dashboard]
    
    RESTORE --> ACTIVE_WORK[Active POS Operation]
    DASHBOARD --> ACTIVE_WORK
    
    ACTIVE_WORK -->|10 Minutes Inactivity (600,000 ms)| AUTO_LOCK[Auto Lock Triggered]
    ACTIVE_WORK -->|Manual Lock Button / Ctrl + L| MANUAL_LOCK[Manual Lock Triggered]
    
    AUTO_LOCK --> LOCK_PROCESS[Capture Route & Navigation Context<br>Purge Active JWT from Memory & Storage<br>Destroy Views from DOM<br>Navigate to /login]
    MANUAL_LOCK --> LOCK_PROCESS
    
    LOCK_PROCESS --> PIN_PAD
```

### Core Architecture Invariants:
1. **Single Shared Secret**: Exactly one shared System PIN is used by all staff to authenticate into the POS terminal. There are no individual user accounts, usernames, or per-cashier PINs.
2. **Single System Role (`Admin`)**: Every authenticated POS user receives the `Admin` role with identical, full permissions across the entire system.
3. **Stateless JWT Tokens**: The backend returns a signed JWT containing claims: `sub: "1"`, `name: "System"`, `role: "Admin"`, and expiration timestamp (`ExpiresAtUtc`, 8 hours standard lifetime).
4. **Rate Limiting Protection**: The backend enforces `AuthRateLimit` per client IP address. The frontend displays informative cooldown feedback if HTTP 429 is encountered, without locking out other terminals.
5. **No Public Registration & No User Selection**: The login interface contains strictly the numeric PIN input; there are no usernames, passwords, emails, user dropdowns, or registration forms.
6. **Inactivity Auto Lock (10 Minutes / 600,000 ms)**: Continuous monitoring of user activity (`mousemove`, `mousedown`, `keydown`, `touchstart`, `touchmove`, `scroll`, `pointerdown`). After 10 consecutive minutes of inactivity, the application purges the JWT and redirects to `/login`.
7. **Instant Manual Lock (`Ctrl + L` / Topbar Lock Button)**: Immediately triggers the lock workflow without waiting for timeout.
8. **Lock Destination**: Separate full-page `/login` route. Prior screen views are completely removed from the DOM; no modal overlay over sensitive business data is permitted.
9. **Seamless Session Restoration**: Re-authenticating restores the previous route, filters, pagination, and active Sales Draft (by ID via `GET /api/v1/pos/drafts/{id}`) without duplicate draft creation.
10. **Shared PIN Change Continuity**: Changing the PIN in Settings requires the current PIN; successful replacement does NOT revoke the current active session.

---

## 2. Inactivity Detection & Lock Architecture (`InactivityLockService`)

The application implements a single centralized inactivity monitoring service:

```typescript
export interface InactivityLockConfig {
  inactivityTimeoutMs: number; // Strictly 600000 ms (10 minutes)
  throttleIntervalMs: number;  // 1000 ms (prevents unnecessary overhead)
}
```

### Monitored User Interactions:
- Mouse: `mousemove`, `mousedown`
- Keyboard: `keydown`
- Touchscreen: `touchstart`, `touchmove`, `pointerdown`
- Viewport: `scroll`

### Design Principles:
1. **Single Centralized Service**: Provided in root and initialized once during application bootstrap. No duplicate timers per module.
2. **Zone-Free Event Listening**: Interaction events run strictly inside `NgZone.runOutsideAngular` to prevent triggering Angular Change Detection on mouse movements or scrolling.
3. **Throttled Timestamp Updates**: Interaction events update an internal timestamp (`lastActivityTimestamp`) throttled to at most once per second.
4. **Tab Sleep & Visibility Handling**: When the user switches tabs or the operating system sleeps, `visibilitychange` and `focus` events calculate elapsed time:
   $$\Delta t = \text{Date.now()} - \text{lastActivityTimestamp}$$
   If $\Delta t \ge 600{,}000\text{ ms}$, it locks immediately. If $\Delta t < 600{,}000\text{ ms}$, it reschedules the remaining timeout without prematurely locking.
5. **Exclusion of Background Traffic**: Background HTTP calls, polling, or silent heartbeats do NOT reset the inactivity timer. Only genuine physical user interactions reset the timer.

---

## 3. Session State Categories & Restoration Strategy

```text
+-----------------------+-------------------------+-----------------------------+
| AUTHENTICATION STATE  | LOCK STATE              | RESTORATION STATE           |
| (Cleared on Lock)     | (Preserved in Lock)     | (Restored on Re-auth)       |
+-----------------------+-------------------------+-----------------------------+
| - token (JWT)         | - isLocked (boolean)    | - previousRoute (string)    |
| - isAuthenticated     | - lockReason            | - searchParams (URLQuery)   |
| - role: 'Admin'       |   ('AutoLock'|'Manual') | - filters & pagination      |
| - expiresAtUtc        | - lockedAtUtc           | - activeSalesDraftId        |
+-----------------------+-------------------------+-----------------------------+
```

### Safety & Security Invariants:
- The JWT is strictly purged upon lock and never stored in the restoration snapshot.
- The shared PIN is never stored in browser storage.
- Protected route views are completely destroyed from the DOM upon lock.

---

## 4. Sales Draft Preservation & Restoration Workflow

1. **Persisted Server Drafts**:
   - If an active draft was saved (`currentDraftId` exists), its ID is stored in `SessionRestorationService.activeSalesDraftId`.
   - On re-authentication, the POS workspace calls `GET /api/v1/pos/drafts/{id}`, restoring products, quantities, prices, and customer associations without creating a duplicate.
2. **Unsaved Client Cart Items**:
   - If items were entered into the POS cart but not yet saved, the cart lines are preserved in a temporary client recovery key (`sessionStorage.getItem('pos_cart_temp_recovery')`).
   - On re-authentication, the POS checks for this recovery payload and re-populates the `PosTerminalStoreService`.

---

## 5. Screens in This Module

1. **[System PIN Login Screen](file:///d:/Projects/Unes/Implementation-Plans/Frontend/06-AUTHENTICATION/SCREENS/SYSTEM-PIN-LOGIN-SCREEN.md)**: The single, unified touch- and keyboard-friendly PIN authentication interface for the POS.

---

## 6. Implementation Tasks

1. **Task 06-00-01**: Implement `AuthService` (`auth.service.ts`) calling `POST /api/v1/auth/login` and managing JWT session signals.
2. **Task 06-00-02**: Implement functional `authInterceptor` injecting Bearer JWT into authorized requests.
3. **Task 06-00-03**: Implement `InactivityLockService` with 10-minute (600,000 ms) idle detection, `NgZone.runOutsideAngular`, and tab visibility checks.
4. **Task 06-00-04**: Implement `SessionRestorationService` managing `previousRoute`, navigation context, and active Sales Draft recovery.
5. **Task 06-00-05**: Implement manual lock trigger in `HeaderComponent` and global `Ctrl + L` hotkey listener.
6. **Task 06-00-06**: Write tests for inactivity timer reset, lock transition, token wipe, and draft rehydration using Angular `TestBed` and `fakeAsync`.

---

## 7. Acceptance Criteria

- System automatically locks after exactly 10 minutes (600,000 ms) of continuous inactivity.
- Any physical mouse, keyboard, touch, or scroll interaction resets the 10-minute countdown.
- Clicking the Topbar lock button or pressing `Ctrl + L` immediately locks the terminal.
- Under lock, the screen navigates to a separate full-page `/login` route, the JWT is destroyed, and previous views are hidden.
- Re-entering the shared PIN restores the previous route, active filters, and open Sales Draft without duplicate creation.
- Changing the shared PIN in Settings requires the current PIN and does not terminate the active session.
