# Header & Topbar Implementation Plan
## Younes Perfumes & Cosmetics POS System (يونس للعطور ومستحضرات التجميل)

**Document Reference:** `Implementation-Plans/Frontend/05-SHARED-LAYOUT-AND-NAVIGATION/HEADER-AND-TOPBAR-PLAN.md`  
**Module:** Shared Layout & Navigation  
**Author:** Senior Frontend Architect  
**Date:** November 5, 2026  
**Status:** Approved Implementation Plan  

---

## 1. Overview & Operational Responsibilities

The Topbar sits persistently at the top of the application viewport. In a busy retail perfume boutique, the cashier and store manager require immediate situational awareness without leaving their current screen. 

The Header fulfills 5 critical responsibilities:
1. **Store Identity**: Prominently displays the Arabic commercial name: **يونس للعطور ومستحضرات التجميل** (*Younes Perfumes & Cosmetics*).
2. **Local Cairo Operational Clock**: Displays live local date and time in **Africa/Cairo** (Egypt Standard Time), ensuring cashiers are constantly aware of daily closing cutoffs.
3. **Active Drafts Counter & Drawer Trigger**: Real-time counter badge showing open server-persisted sales drafts (`SalesInvoices.Status = 'Draft'`) per Decision 04. Clicking immediately opens the Active Drafts Drawer.
4. **Backend Health & Connectivity Status**: Real-time beacon polling `GET /api/health` to confirm active connectivity to the .NET 10 API.
5. **System Operator Status & Manual Lock Controls**: Displays the single system operator badge (`مشغل النظام | Admin`) and provides an immediate manual terminal lock trigger (via dedicated button or `Ctrl + L`) that purges active JWT authentication and redirects to `/login`.

---

## 2. Topbar Layout & Component Anatomy

```text
+-----------------------------------------------------------------------------------------+
| [=]  YOUNES PERFUMES & COSMETICS       [LIVE CAIRO CLOCK]   [DRAFTS: 3] [OK]  [ADMIN] [🔒]|
| Menu يونس للعطور ومستحضرات التجميل     05 Nov 2026 14:45    Gold Badge  Net    مشغل   قفل |
+-----------------------------------------------------------------------------------------+
```

### Component Breakdown (Left to Right / RTL Right to Left)
1. **Mobile Menu Toggle (`<SidebarTrigger />`)**: Visible only on tablet and mobile viewports ($<1024\text{ px}$).
2. **Store Brand Identity**:
   - Primary Arabic Heading: `text-lg font-bold text-[#F4EFF8] tracking-wide`
   - Secondary English Subtitle: `text-xs text-[#D99B32] font-medium tracking-widest uppercase` ("YOUNES PERFUMES")
3. **Live Cairo Clock (`<CairoClock />`)**:
   - Evaluated using `Intl.DateTimeFormat` with `timeZone: "Africa/Cairo"`.
   - Displays format: `الخميس، 5 نوفمبر 2026 | 02:45 م`.
   - Updates every second via local interval without causing re-renders in sibling components.
4. **Active Drafts Quick Trigger (`<ActiveDraftsBadge />`)**:
   - Queries `GET /api/v1/pos/drafts` via TanStack Query (`refetchInterval: 15000`).
   - If count $>0$: Displays a Golden Yellow pill with shopping bag icon and count (e.g., `3 مسودات نشطة`).
   - Clicking opens the slide-out Active Drafts Drawer.
5. **System Connectivity Indicator (`<ApiStatusIndicator />`)**:
   - Green pulsing dot: Connected to .NET 10 API.
   - Amber / Red dot with tooltip: Offline or connection degraded.
6. **System Operator Status & Manual Lock Button (`<SystemSessionPill />`)**:
   - System Operator Badge: Luxury badge (`bg-[#30213D] border-[#F2BE45] text-[#F4EFF8] font-medium`) displaying "مشغل النظام (Admin)" representing the single system authorization role with identical permissions.
   - **Dedicated Manual Lock Button (`<app-lock-terminal-button>`)**: High-visibility lock button with tooltip *"قفل الشاشة فوراً (Ctrl + L)"*. On click or when `Ctrl + L` is triggered:
     - Captures current route and restorable UI state into `SessionRestorationService`.
     - Purges active JWT token and authentication claims from `AuthService` and `sessionStorage`.
     - Sets `LockService.isLocked = true` with `lockReason = 'ManualLock'`.
     - Navigates immediately to the full-page `/login` screen.

---

## 3. Design Tokens & Styling

- **Surface Background**: Dark Purple with slight opacity & blur: `bg-[#1C1426]/95 backdrop-blur-md`
- **Bottom Border**: `border-b border-[#453157]`
- **Height**: Fixed $64\text{ px}$ (`h-16`) on desktop, $56\text{ px}$ (`h-14`) on mobile.
- **Elevation**: `z-20` (below modals and drawers `z-50`, above main canvas `z-0`).

---

## 4. Implementation Tasks

1. **Task 05-03-01**: Create `HeaderComponent` (`header.component.ts`) Standalone component with sticky positioning and responsive layout.
2. **Task 05-03-02**: Implement `CairoClockComponent` and `CairoDateService` using `Intl.DateTimeFormat` configured with Egypt local time (`Africa/Cairo`).
3. **Task 05-03-03**: Implement `ActiveDraftsBadgeComponent` reading draft count signal from `PosService`.
4. **Task 05-03-04**: Implement `UserSessionPillComponent` reading system `Admin` role signal from `AuthService`.
5. **Task 05-03-05**: Implement `LockTerminalButtonComponent` and `Ctrl + L` keyboard shortcut handler triggering `InactivityLockService.executeLock('ManualLock')`, session snapshot capture, token wipe, and `/login` navigation.

---

## 5. Acceptance Criteria

- Topbar renders with correct store name in Arabic and English.
- Clock accurately computes and displays local time in `Africa/Cairo` across all client timezones.
- Active drafts badge dynamically updates when a draft is saved, completed, or deleted in POS.
- Lock Terminal button (and `Ctrl + L`) instantly invalidates the session, purges the JWT, and navigates to the separate `/login` page with full viewport coverage.
