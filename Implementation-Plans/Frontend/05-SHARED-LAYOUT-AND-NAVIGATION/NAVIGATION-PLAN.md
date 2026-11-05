# Navigation Hierarchy & Route Guards Implementation Plan
## Younes Perfumes & Cosmetics POS System (يونس للعطور ومستحضرات التجميل)

**Document Reference:** `Implementation-Plans/Frontend/05-SHARED-LAYOUT-AND-NAVIGATION/NAVIGATION-PLAN.md`  
**Module:** Shared Layout & Navigation  
**Author:** Senior Frontend Architect  
**Date:** November 5, 2026  
**Status:** Approved Implementation Plan  

---

## 1. Route Table & Hierarchy

The application routing is implemented via **React Router v7** using declarative route objects. The route tree is partitioned into Public Auth routes and Authenticated Application Shell routes:

```text
Router Tree
├── /login/pin                          # Default Cashier PIN Entry (Public)
├── /login/admin                        # Administrator Username/Password (Public)
│
└── / [AppLayout - Protected]           # Requires Valid JWT Token
    ├── /dashboard                      # Operational Home (All Roles)
    ├── /pos                            # Cashier Register / POS (All Roles)
    │
    ├── /sales                          # Historical Sales Review (All Roles)
    │   └── /sales/:id                  # Sales Invoice Details (All Roles)
    │
    ├── /sales/credit                   # Outstanding Invoices (All Roles)
    │   └── /sales/credit/:id/pay       # Collect Subsequent Payment (All Roles)
    │
    ├── /products                       # Product Catalog (All Roles)
    │   ├── /products/create            # Create Product (All Roles / Admin)
    │   ├── /products/:id               # Product Details & Barcode View (All Roles)
    │   └── /products/:id/edit          # Edit Product Commercial Info (All Roles / Admin)
    │
    ├── /inventory                      # Physical Stock List (All Roles)
    │   └── /inventory/:productId       # Single Product Stock Details (All Roles)
    │
    ├── /purchases                      # Supplier Purchases List (All Roles)
    │   ├── /purchases/create           # Create Draft Purchase (All Roles)
    │   ├── /purchases/:id              # Purchase Details (All Roles)
    │   └── /purchases/:id/edit         # Edit Purchase (Admin Only - DEC-09)
    │
    ├── /customers                      # Customer Registry (All Roles)
    │   ├── /customers/:id              # Customer Profile & History (All Roles)
    │   └── /customers/:id/adjust       # Manual Balance Adjustment (All Roles - DEC-08)
    │
    ├── /categories                     # Master Categories (All Roles)
    │
    ├── /returns                        # Returns & Refunds (Admin Only - Pending Backend)
    │
    └── /settings                       # Account & PIN Settings
        ├── /settings/credentials       # Change Username & Password (All Roles)
        └── /settings/pin               # Cashier PIN Self-Service / Admin Reset
```

---

## 2. Route Guarding Architecture

```mermaid
graph TD
    REQ[Incoming Route Request] --> AUTH_CHK{Is User Authenticated?<br>Valid JWT in store?}
    
    AUTH_CHK -->|No| REDIR_LOGIN[Redirect to /login/pin<br>with returnUrl]
    AUTH_CHK -->|Yes| ROLE_CHK{Does Route Require Specific Role?<br>e.g. Admin Only}
    
    ROLE_CHK -->|No / Role Allowed| RENDER[Render Target Route View]
    ROLE_CHK -->|Role Denied| FORBIDDEN[Render 403 Forbidden Screen<br>or Toast & Redirect to /dashboard]
```

### 2.1 Route Guard Components
1. **`ProtectedRoute.tsx`**:
   - Inspects `useAuthStore.getState().token`.
   - Checks token expiration against current UTC timestamp.
   - If invalid or expired: redirects to `/login/pin` preserving requested pathname in location state.
2. **`RoleGuard.tsx`**:
   - Compares user claim `Role` against allowed roles array (e.g. `['Admin']`).
   - If user is `Cashier` attempting to access an Admin-only route (e.g. `/purchases/:id/edit` or `/settings/pin/:userId`):
     - Displays an immediate access-denied alert toast ("غير مصرح لك بالوصول — صلاحيات المدير مطلوبة").
     - Gracefully redirects user back to `/dashboard`.

---

## 3. Retail POS Keyboard Shortcuts for Rapid Navigation

To maximize cashier efficiency and minimize mouse dependency, the navigation engine registers global keyboard hotkeys:

| Hotkey | Action / Destination | Target Route | Context / Scope |
| :---: | :--- | :--- | :--- |
| **F1** | Navigate to Dashboard | `/dashboard` | Global |
| **F2** | Open Cashier Register (New Sale) | `/pos` | Global |
| **F3** | Open Sales History | `/sales` | Global |
| **F4** | Open Product Catalog | `/products` | Global |
| **F5** | Focus Barcode Scanner Search Bar | Current Active Route | POS / Inventory / Purchases |
| **F7** | Open Active Sales Drafts Drawer | `/pos` (Drafts Drawer) | POS / Global |
| **F8** | Quick Lock Terminal (PIN challenge) | `/login/pin` | Global |
| **F9** | Open Outstanding Sales Credit | `/sales/credit` | Global |
| **Escape** | Close open modal or slide-over drawer | Active Modal | Global |

---

## 4. Implementation Tasks

1. **Task 05-04-01**: Implement `Router.tsx` registering full route tree with nested layouts.
2. **Task 05-04-02**: Implement `ProtectedRoute` and `RoleGuard` wrapper components.
3. **Task 05-04-03**: Create `useKeyboardNavigation` global hook binding `F1`–`F9` hotkeys.
4. **Task 05-04-04**: Implement `NotFoundPage` (404) and `ForbiddenPage` (403) with luxury styling.

---

## 5. Acceptance Criteria

- Unauthenticated users cannot navigate to any protected route.
- Cashier users are strictly blocked from Admin-only endpoints/routes (e.g. purchase editing).
- Keyboard shortcuts execute instantly without disrupting active text field inputs.
- Browser back/forward navigation preserves search query filters across list views.
