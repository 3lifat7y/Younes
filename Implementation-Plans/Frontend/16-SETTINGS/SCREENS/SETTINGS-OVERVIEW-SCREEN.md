# Screen Implementation Plan: Settings Overview Screen
## Younes Perfumes & Cosmetics POS System (يونس للعطور ومستحضرات التجميل)

**Document Reference:** `Implementation-Plans/Frontend/16-SETTINGS/SCREENS/SETTINGS-OVERVIEW-SCREEN.md`  
**Module:** Settings & Security (`16-SETTINGS`)  
**Screen Name:** Settings Hub & Security Overview  
**Route:** `/settings`  
**Author:** Senior Frontend Architect & Security Engineer  
**Date:** November 5, 2026  
**Status:** Approved Implementation Plan  

---

## A. Screen Overview

- **Screen Name**: Settings Overview Screen (`SettingsOverviewComponent` — `settings-overview.component.ts`)
- **Module:** Settings & Security
- **Purpose**: Acts as the central navigation hub for system security and operational parameters. Displays active system operator status (`Admin`) and presents modular cards to navigate to System PIN Management and System Health.
- **Route**: `/settings`
- **User Roles**: Single role `Admin` (all authenticated sessions).
- **Requirement References**: `REQ-SET-02`, `DEC-12`.

---

## B. Screen Structure

```text
+-----------------------------------------------------------------------------------------+
| [SETTINGS HEADER]                                                                       |
| - Title: إعدادات النظام والأمان (Settings & Security)                                   |
| - Subtitle: إدارة رمز PIN المشترك للنظام وفحص تفاصيل الخادم التشغيلي                     |
+-----------------------------------------------------------------------------------------+
| [SYSTEM OPERATOR STATUS CARD] (Muted Purple Card)                                       |
|                                                                                         |
|  جلسة العمل الحالية: مشغل النظام (System Operator)                                      |
|  نوع الصلاحية: [مشرف عام - Admin Role (صلاحيات كاملة لكافة العمليات)]                   |
|  حالة الاتصال: [متصل بالخادم - Online]                                                  |
|  طريقة الدخول: رمز PIN المشترك للنظام                                                   |
+-----------------------------------------------------------------------------------------+
| [SETTINGS NAVIGATION CARDS GRID]                                                        |
|                                                                                         |
|  +------------------------------------+  +------------------------------------+         |
|  | [🔢 الرمز السري المشترك (System PIN)] |  | [ℹ️ معلومات الخادم والنظام]        |         |
|  | تحديث رمز PIN المشترك (6 إلى 8     |  | فحص صحة اتصال السيرفر (.NET 10 LTS)|         |
|  | أرقام) لجميع موظفي نقطة البيع.     |  | وبيئة التشغيل وإصدار البرنامج.     |         |
|  | [ إدارة رمز PIN المشترك -> ]       |  | [ فحص حالة الاتصال -> ]            |         |
|  +------------------------------------+  +------------------------------------+         |
|                                                                                         |
+-----------------------------------------------------------------------------------------+
```

---

## C. Design Requirements

- **Canvas Background**: Deep Plum (`#100B18`).
- **Cards**: Muted Purple background (`#30213D`), Purple Border (`#453157`), rounded $16\text{ px}$. Hover: subtle gold glow and border highlight (`hover:border-[#F2BE45]/60`).
- **Status Badge**: Warm Gold outline pill (`border-[#D99B32] text-[#F2BE45] font-semibold`).

---

## D. User Interactions

1. **Clicking "الرمز السري المشترك" Card**: Navigates to `/settings/pin`.
2. **Clicking "معلومات الخادم" Card**: Opens health dialog or navigates to `/settings/info` polling `GET /api/health`.

---

## E. Data Requirements

### API Contract:
- **Fetch Profile**: `GET /api/v1/auth/me`
- **Response Body (`UserProfileDto`)**:
  ```json
  {
    "id": 1,
    "username": "System",
    "role": "Admin",
    "isActive": true,
    "createdAtUtc": "2026-11-05T01:00:00Z"
  }
  ```

---

## F. Validation & Scope Boundaries

- **Strict Scope Boundary**: Excludes individual user profiles or mock configuration cards (e.g. tax, discounts, marketing). Only approved backend settings are displayed.

---

## G. Screen States

1. **Loading**: Skeleton placeholder cards.
2. **Success**: Operator status and navigation cards loaded.
3. **Error**: Red alert banner with retry button.

---

## H. Dependencies

- **Components**: `<app-card>`, `<app-button>`, `<app-badge>`.
- **Services**: `AuthService`, `SettingsService`.

---

## I. Implementation Tasks

1. **Task 16-01-01**: Build `SettingsOverviewComponent` (`settings-overview.component.ts`) with operator status panel using Signals.
2. **Task 16-01-02**: Connect `AuthService` role and expiration signals.
3. **Task 16-01-03**: Integrate responsive navigation cards with `routerLink` to `/settings/pin` and `/settings/info`.

---

## J. Acceptance Criteria

- Displays active system session status with single role `Admin`.
- Card links navigate cleanly to Change System PIN and System Health sub-views.
- No unapproved individual user or marketing settings are exposed.
