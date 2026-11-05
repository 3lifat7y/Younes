# Settings & Security Master Implementation Plan
## Younes Perfumes & Cosmetics POS System (يونس للعطور ومستحضرات التجميل)

**Document Reference:** `Implementation-Plans/Frontend/16-SETTINGS/SETTINGS-MASTER-PLAN.md`  
**Module:** Settings & User Administration (`16-SETTINGS`)  
**Author:** Senior Frontend Architect & Security Engineer  
**Date:** November 5, 2026  
**Status:** Approved Master Plan  

---

## 1. Overview & Strict Scope Boundaries

The Settings Module is strictly confined to user account maintenance, credential updates, and Cashier PIN management.

```mermaid
graph TD
    SETTINGS_ROOT["Settings Console (/settings)"] --> TABS{Sub-Views}
    
    TABS --> CREDENTIALS["Change Credentials (/settings/credentials)<br>POST /api/v1/auth/change-username<br>POST /api/v1/auth/change-password<br>(All Authenticated Users)"]
    
    TABS --> CASHIER_PIN_SELF["Cashier PIN Self-Service (/settings/pin)<br>PUT /api/v1/settings/cashier-pin<br>(Cashiers Only: Current PIN + New PIN)"]
    
    TABS --> ADMIN_PIN_RESET["Admin Cashier PIN Reset (/settings/pin)<br>PUT /api/v1/settings/cashier-pin/{userId}<br>(Admin Only: Reset any Cashier PIN)"]
    
    TABS --> SYS_HEALTH["System Info & Health (/settings/info)<br>GET /api/health (Environment, .NET 10 status)"]
```

### Prohibited Scope Boundaries:
In strict compliance with project specifications, the frontend planning team will **NOT invent**:
- Tax rate or VAT configuration settings (Decision 01 confirms zero sales tax).
- Promotional discount rules or coupons.
- Customer loyalty point tiers.
- Unapproved custom branding engines.
- Arbitrary store configuration settings.

---

## 2. Approved Capabilities & Endpoints

| Capability | Target Route | API Endpoint | Role Authorization |
| :--- | :--- | :--- | :--- |
| **Change Username** | `/settings/credentials` | `POST /api/v1/auth/change-username` | All Authenticated Users |
| **Change Password** | `/settings/credentials` | `POST /api/v1/auth/change-password` | All Authenticated Users |
| **Cashier PIN Self-Service** | `/settings/pin` | `PUT /api/v1/settings/cashier-pin` | `Cashier` Role Only |
| **Admin Cashier PIN Reset** | `/settings/pin` | `PUT /api/v1/settings/cashier-pin/{userId}` | `Admin` Role Only |
| **Current User Profile** | `/settings` | `GET /api/v1/auth/me` | All Authenticated Users |
| **System Health & Build** | `/settings/info` | `GET /api/health` | All Authenticated Users |

---

## 3. Screens in This Module

1. **[Settings Overview Screen](file:///d:/Projects/Unes/Implementation-Plans/Frontend/16-SETTINGS/SCREENS/SETTINGS-OVERVIEW-SCREEN.md)**: Main settings navigation hub showing profile info and sub-module cards.
2. **[Change Credentials Screen](file:///d:/Projects/Unes/Implementation-Plans/Frontend/16-SETTINGS/SCREENS/CHANGE-CREDENTIALS-SCREEN.md)**: Forms for changing authenticated username and login password.
3. **[Cashier PIN Management Screen](file:///d:/Projects/Unes/Implementation-Plans/Frontend/16-SETTINGS/SCREENS/CASHIER-PIN-SETTINGS-SCREEN.md)**: Cashier PIN update interface with Cashier self-service and Admin reset capabilities.

---

## 4. Implementation Tasks

1. **Task 16-00-01**: Implement `settingsApi.ts` calling all credential and PIN endpoints.
2. **Task 16-00-02**: Build `ChangeCredentialsForm.tsx` with current password verification.
3. **Task 16-00-03**: Build `CashierPinSettingsForm.tsx` enforcing numeric 6–8 digit regex (`^[0-9]{6,8}$`).
4. **Task 16-00-04**: Build Admin PIN reset selector with cashier account list.

---

## 5. Acceptance Criteria

- Authenticated users can update their username and password with proper validation.
- Cashiers can update their own numeric PIN.
- Administrators can reset any cashier's PIN without knowing the previous PIN.
- No unapproved tax, loyalty, or marketing settings exist.
