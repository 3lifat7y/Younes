# Screen Implementation Plan: Settings Overview Screen
## Younes Perfumes & Cosmetics POS System (يونس للعطور ومستحضرات التجميل)

**Document Reference:** `Implementation-Plans/Frontend/16-SETTINGS/SCREENS/SETTINGS-OVERVIEW-SCREEN.md`  
**Module:** Settings & User Administration (`16-SETTINGS`)  
**Screen Name:** Settings Hub & Account Overview  
**Route:** `/settings`  
**Author:** Senior Frontend Architect & Security Engineer  
**Date:** November 5, 2026  
**Status:** Approved Implementation Plan  

---

## A. Screen Overview

- **Screen Name**: Settings Overview Screen (`SettingsOverviewScreen.tsx`)
- **Module:** Settings & Security
- **Purpose**: Acts as the central navigation hub for account security and operational parameters. Displays active user profile claims (Username, Role, Creation Date) and presents modular cards to navigate to Credential Updates, Cashier PIN Management, and System Health.
- **Route**: `/settings`
- **User Roles**: Cashier, Administrator.
- **Requirement References**: `REQ-SET-01`, `REQ-SET-02`, `REQ-SET-03`, `DEC-12`.

---

## B. Screen Structure

```text
+-----------------------------------------------------------------------------------------+
| [SETTINGS HEADER]                                                                       |
| - Title: إعدادات الحساب والأمان (Settings & Security)                                   |
| - Subtitle: إدارة بيانات الدخول والرمز السري للكاشير وتفاصيل النظام التشغيلي            |
+-----------------------------------------------------------------------------------------+
| [CURRENT USER PROFILE CARD] (Muted Purple Card)                                         |
|                                                                                         |
|  المستخدم الحالي: cashier1 (كاشير المتجر)                                               |
|  نوع الصلاحية: [كاشير - Cashier Role]                                                   |
|  حالة الحساب: [نشط - Active]                                                            |
|  تاريخ إنشاء الحساب: 05 نوفمبر 2026                                                     |
+-----------------------------------------------------------------------------------------+
| [SETTINGS NAVIGATION CARDS GRID]                                                        |
|                                                                                         |
|  +------------------------------------+  +------------------------------------+         |
|  | [🔑 بيانات الدخول (اسم وكلمة المرور)]|  | [🔢 الرمز السري للكاشير (PIN)]     |         |
|  | تغيير اسم المستخدم وكلمة المرور لحساب|  | تحديث الرمز الرقمي السريع (6-8     |         |
|  | الدخول الحالي مع التحقق من الأمان.  |  | أرقام) أو إعادة تعيينه للموظفين.   |         |
|  | [ الانتقال لتعديل البيانات -> ]    |  | [ إدارة رمز PIN -> ]               |         |
|  +------------------------------------+  +------------------------------------+         |
|                                                                                         |
|  +------------------------------------+                                                 |
|  | [ℹ️ معلومات الخادم والنظام]        |                                                 |
|  | فحص صحة اتصال السيرفر (.NET 10 LTS)|                                                 |
|  | وبيئة التشغيل وإصدار البرنامج.     |                                                 |
|  | [ فحص حالة الاتصال -> ]            |                                                 |
|  +------------------------------------+                                                 |
+-----------------------------------------------------------------------------------------+
```

---

## C. Design Requirements

- **Canvas Background**: Deep Plum (`#100B18`).
- **Cards**: Muted Purple background (`#30213D`), Purple Border (`#453157`), rounded $16\text{ px}$. Hover: subtle gold glow and border highlight (`hover:border-[#F2BE45]/60`).
- **Profile Avatar**: Muted Purple circle with Warm Gold border and initials.

---

## D. User Interactions

1. **Clicking "بيانات الدخول" Card**: Navigates to `/settings/credentials`.
2. **Clicking "الرمز السري للكاشير" Card**: Navigates to `/settings/pin`.
3. **Clicking "معلومات الخادم" Card**: Opens health dialog polling `GET /api/health`.

---

## E. Data Requirements

### API Contract:
- **Fetch Profile**: `GET /api/v1/auth/me`
- **Response Body (`UserProfileDto`)**:
  ```json
  {
    "id": 2,
    "username": "cashier1",
    "role": "Cashier",
    "isActive": true,
    "createdAtUtc": "2026-11-05T01:00:00Z"
  }
  ```

---

## F. Validation & Scope Boundaries

- **Strict Scope Boundary**: Hides any mock configuration cards (e.g. tax, discounts, marketing). Only approved backend settings are linked.

---

## G. Screen States

1. **Loading**: Skeleton placeholder cards.
2. **Success**: Profile and navigation cards loaded.
3. **Error**: Red alert banner with retry button.

---

## H. Dependencies

- **Components**: `<Card />`, `<Button />`, `<Badge />`.
- **API**: `authApi.getCurrentUser`.

---

## I. Implementation Tasks

1. **Task 16-01-01**: Build `SettingsOverviewScreen.tsx` with user profile panel.
2. **Task 16-01-02**: Connect `useCurrentUser` query.
3. **Task 16-01-03**: Integrate responsive navigation cards grid.

---

## J. Acceptance Criteria

- Displays logged-in user profile, role, and active status.
- Card links navigate cleanly to Credential and PIN sub-views.
- No unapproved system settings are exposed.
