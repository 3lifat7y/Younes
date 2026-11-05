# Navigation Hierarchy & Route Protection Implementation Plan
## Younes Perfumes & Cosmetics POS System (يونس للعطور ومستحضرات التجميل)

**Document Reference:** `Implementation-Plans/Frontend/05-SHARED-LAYOUT-AND-NAVIGATION/NAVIGATION-PLAN.md`  
**Module:** Shared Application Shell & Navigation Engine  
**Author:** Senior Frontend Architect & UI Systems Engineer  
**Date:** November 5, 2026  
**Status:** Approved Implementation Plan  

---

## 1. Application Route Tree

The POS application utilizes **Angular Router** (`@angular/router`) with lazy-loaded standalone component routes, functional authentication guards (`canActivateFn`), and identical full permissions for all authenticated sessions:

```text
Router Tree
├── /login                                  # Shared System PIN Login (Public)
│
└── / [AppLayout - Protected]               # Requires Valid JWT Token (Role: Admin)
    ├── /dashboard                          # Operational Home & Daily Summary
    ├── /pos                                # POS Cashier Register & Sales Workspace
    │
    ├── /sales                              # Historical Sales Review
    │   └── /sales/:id                      # Sales Invoice Details
    │
    ├── /sales/credit                       # Outstanding Sales Credit Invoices
    │   └── /sales/credit/:id/pay           # Collect Subsequent Payment
    │
    ├── /products                           # Product Catalog & Search
    │   ├── /products/create                # Create Product
    │   ├── /products/:id                   # Product Details & Barcode View
    │   └── /products/:id/edit              # Edit Product Commercial Info
    │
    ├── /inventory                          # Physical Stock Monitoring
    │   └── /inventory/:productId           # Single Product Stock Details
    │
    ├── /purchases                          # Supplier Purchases & Intake
    │   ├── /purchases/create               # Create Draft Purchase
    │   ├── /purchases/:id                  # Purchase Details
    │   └── /purchases/:id/edit             # Edit Purchase Invoice
    │
    ├── /customers                          # Customer Registry
    │   ├── /customers/:id                  # Customer Profile & History
    │   └── /customers/:id/adjust           # Manual Balance Adjustment (DEC-08)
    │
    ├── /categories                         # Master Categories & Taxonomies
    │
    ├── /returns                            # Returns & Refunds (Pending Backend Extension)
    │
    └── /settings                           # System Security & Diagnostics
        ├── /settings/pin                   # Change Shared System PIN
        └── /settings/info                  # System Info & Backend Diagnostics
```

---

## 2. Route Guarding Architecture

All authenticated POS sessions share the single system role `Admin`. Therefore, route protection is strictly authentication-based without arbitrary permission barriers between staff:

```mermaid
graph TD
    REQ[Incoming Route Request] --> AUTH_CHK{Is Session Authenticated?<br>Valid JWT in store?}
    
    AUTH_CHK -->|No| REDIR_LOGIN[Redirect to /login<br>with returnUrl in location state]
    AUTH_CHK -->|Yes| RENDER[Render Target Route View<br>All Authenticated Sessions Have Full Access]
```

### 2.1 Functional Route Guards (`auth.guard.ts`)
1. **`authGuard: CanActivateFn`**:
   - Injects `AuthService`, `LockService`, `SessionRestorationService`, and `Router`.
   - Inspects `authService.token()` and `authService.isAuthenticated()`.
   - Checks token expiration against current UTC timestamp.
   - Checks lock status via `lockService.isLocked()`.
   - If invalid, expired, missing, or locked:
     - Captures `state.url` and active draft context into `SessionRestorationService`.
     - Ensures protected route views are completely removed from the DOM.
     - Navigates immediately to `/login`.
     - Returns `false`.
   - On successful re-authentication, `SystemPinLoginComponent` consumes the saved state, restores the previous route, and feature services reload server data.

---

## 3. Retail POS Keyboard Shortcuts for Rapid Navigation

To maximize POS efficiency and minimize mouse dependency, the navigation engine registers global keyboard hotkeys:

| Hotkey | Action / Destination | Target Route | Context / Scope |
| :---: | :--- | :--- | :--- |
| **Ctrl + L** | Manual Terminal Lock (Purges JWT & navigates to `/login`) | `/login` | Global |
| **F1** | Navigate to Dashboard | `/dashboard` | Global |
| **F2** | Open POS Register (New Sale) | `/pos` | Global |
| **F3** | Open Sales History | `/sales` | Global |
| **F4** | Open Product Catalog | `/products` | Global |
| **F5** | Focus Barcode Scanner Search Bar | Current Active Route | POS / Inventory / Purchases |
| **F7** | Open Active Sales Drafts Drawer | `/pos` (Drafts Drawer) | POS / Global |
| **F8** | Alternative Quick Lock Trigger | `/login` | Global |
| **F9** | Open Outstanding Sales Credit | `/sales/credit` | Global |
| **Escape** | Close open modal or slide-over drawer | Active Modal | Global |

---

## 4. Implementation Tasks

1. **Task 05-04-01**: Implement `app.routes.ts` registering the full route tree with lazy loading (`loadComponent: () => import(...)`) and `<router-outlet>`.
2. **Task 05-04-02**: Implement functional `authGuard` (`canActivateFn`) validating token presence, expiration, and lock status with state preservation.
3. **Task 05-04-03**: Create `HotkeyService` and `hotkey.directive.ts` binding `Ctrl + L` and `F1`–`F9` hotkeys outside NgZone.
4. **Task 05-04-04**: Implement `NotFoundComponent` (404) with luxury styling.

---

## 5. Acceptance Criteria

- Unauthenticated or locked users cannot navigate to any protected route; attempting access redirects to `/login`.
- All authenticated users have identical permissions across all modules.
- Keyboard shortcuts execute instantly without disrupting active text field inputs.
- Browser back/forward navigation preserves search query filters across list views.
- Manual Lock (`Ctrl + L` or Topbar button) immediately clears active credentials and returns to full-page `/login`.
- Re-authentication seamlessly returns to the previous route and context.
