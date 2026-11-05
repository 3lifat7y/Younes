# Settings & Security Master Implementation Plan
## Younes Perfumes & Cosmetics POS System (يونس للعطور ومستحضرات التجميل)

**Document Reference:** `Implementation-Plans/Frontend/16-SETTINGS/SETTINGS-MASTER-PLAN.md`  
**Module:** Settings & Security (`16-SETTINGS`)  
**Author:** Senior Frontend Architect & Security Engineer  
**Date:** November 5, 2026  
**Status:** Approved Master Plan  

---

## 1. Overview & Strict Scope Boundaries

The Settings Module is strictly confined to system security configuration (Change Shared System PIN) and system health diagnostics. There are no individual user accounts or personal profiles.

```mermaid
graph TD
    SETTINGS_ROOT["Settings Console (/settings)"] --> SUB_VIEWS{Settings Navigation}
    
    SUB_VIEWS --> CHANGE_PIN["Change Shared System PIN (/settings/pin)<br>PUT /api/v1/settings/pin<br>(All Authenticated Users)"]
    
    SUB_VIEWS --> SYS_HEALTH["System Info & Health (/settings/info)<br>GET /api/health (Environment, .NET 10 status)"]
```

### Prohibited Scope Boundaries:
In strict compliance with project specifications, the frontend planning team will **NOT invent**:
- Tax rate or VAT configuration settings (Decision 01 confirms zero sales tax).
- Promotional discount rules or coupons.
- Customer loyalty point tiers.
- Individual user management or role assignment.
- Unapproved custom branding engines.
- Arbitrary store configuration settings.

---

## 2. Approved Capabilities & Endpoints

| Capability | Target Route | API Endpoint | Role Authorization | Description |
| :--- | :--- | :--- | :--- | :--- |
| **Change Shared System PIN** | `/settings/pin` | `PUT /api/v1/settings/pin` | All Authenticated Sessions (`Admin`) | Updates the single shared System PIN across the entire POS application. |
| **Current Operator Profile** | `/settings` | `GET /api/v1/auth/me` | All Authenticated Sessions (`Admin`) | Retrieves system operator identity status. |
| **System Health & Build** | `/settings/info` | `GET /api/health` | All Authenticated Sessions (`Admin`) | Runtime environment diagnostics and .NET 10 backend status. |

---

## 3. Screens in This Module

1. **[Settings Overview Screen](file:///d:/Projects/Unes/Implementation-Plans/Frontend/16-SETTINGS/SCREENS/SETTINGS-OVERVIEW-SCREEN.md)**: Main settings navigation hub showing system operator status and security management cards.
2. **[Change System PIN Screen](file:///d:/Projects/Unes/Implementation-Plans/Frontend/16-SETTINGS/SCREENS/CHANGE-SYSTEM-PIN-SCREEN.md)**: Form for updating the shared System PIN with current PIN verification.

---

## 4. Implementation Tasks

1. **Task 16-00-01**: Implement `SettingsService` (`settings.service.ts`) calling `PUT /api/v1/settings/pin` and `GET /api/health` via `HttpClient`.
2. **Task 16-00-02**: Build `ChangeSystemPinComponent` enforcing Reactive Form numeric 6–8 digit regex (`^[0-9]{6,8}$`) and cross-field confirmation match.
3. **Task 16-00-03**: Build `SettingsOverviewComponent` with clean navigation to security and system info.

---

## 5. Acceptance Criteria

- Authenticated users can update the single shared System PIN with proper validation.
- All authenticated sessions have equal access to the settings module.
- New PIN takes effect immediately for all subsequent logins.
- No unapproved tax, loyalty, or arbitrary marketing settings exist.
