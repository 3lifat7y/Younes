# Application Shell Implementation Plan
## Younes Perfumes & Cosmetics POS System (يونس للعطور ومستحضرات التجميل)

**Document Reference:** `Implementation-Plans/Frontend/05-SHARED-LAYOUT-AND-NAVIGATION/APPLICATION-SHELL-PLAN.md`  
**Module:** Shared Application Layout  
**Author:** Senior Frontend Architect & UI Designer  
**Date:** November 5, 2026  
**Status:** Approved Implementation Plan  

---

## 1. Overview & Purpose

The Application Shell provides the persistent framing for the authenticated user experience across all modules of the Younes Perfumes & Cosmetics POS system. It establishes:
- The persistent global **Sidebar** containing navigation links and the lower **Perfume Showcase Component**.
- The persistent **Header / Topbar** displaying store identity, real-time Cairo local clock, active terminal draft badges, and the authenticated user profile.
- The flexible **Main Content Viewport** with luxury theme styling (Deep Plum `#100B18` canvas), scroll isolation, and container padding.
- Responsive breakpoint transitions (Desktop expanded, Desktop compact, Tablet drawer, Mobile sheet).
- A specialized **Fullscreen POS Layout mode** that maximizes cashier canvas area while keeping essential quick navigation accessible.

---

## 2. Shell Architecture & Layout Grid

```text
+-----------------------------------------------------------------------------------------+
|                                    APPLICATION SHELL                                    |
+-------------------+---------------------------------------------------------------------+
|      SIDEBAR      |                                TOPBAR                               |
|   (Dark Purple    |   - Store Title: "يونس للعطور ومستحضرات التجميل"                       |
|     #1C1426)      |   - Real-time Cairo Clock (Africa/Cairo)                            |
|                   |   - Active Drafts Pill (Badge counter)                             |
|  - Logo / Header  |   - System Operator Badge (Role: Admin) & Lock Terminal Action      |
|                   +---------------------------------------------------------------------+
|  - Navigation     |                        MAIN CONTENT VIEWPORT                        |
|    Links          |                       (Deep Plum Canvas #100B18)                    |
|    (Dashboard,    |                                                                     |
|     Sales,        |   [ Page Content / High-Density Data Tables / Forms / Cards ]       |
|     POS,          |                                                                     |
|     Products,     |                                                                     |
|     Inventory,    |                                                                     |
|     Purchases,    |                                                                     |
|     Customers,    |                                                                     |
|     Categories,   |                                                                     |
|     Settings)     |                                                                     |
|                   |                                                                     |
|  - PERFUME        |                                                                     |
|    SHOWCASE       |                                                                     |
|    (Visual Asset  |                                                                     |
|    + Botanical    |                                                                     |
|    Sway Motion)   |                                                                     |
+-------------------+---------------------------------------------------------------------+
```

### CSS Grid / Flexbox Structure
- **Container**: `min-h-screen w-full bg-[#100B18] text-[#F4EFF8] flex overflow-hidden`
- **Sidebar Element**: Fixed or sticky `w-64 xl:w-72 flex-shrink-0 bg-[#1C1426] border-r border-[#453157] flex flex-col justify-between transition-all duration-300`
- **Right Work Area**: `flex-1 flex flex-col min-w-0 h-screen overflow-hidden`
- **Header Element**: `h-16 px-6 bg-[#1C1426]/90 backdrop-blur border-b border-[#453157] flex items-center justify-between flex-shrink-0 z-20`
- **Viewport Canvas**: `flex-1 overflow-y-auto p-4 md:p-6 lg:p-8 bg-[#100B18] focus:outline-none`

---

## 3. Layout Modes & Screen States

| Mode | Target Routes | Behavior |
| :--- | :--- | :--- |
| **Standard App Shell** | Dashboard, Products, Inventory, Purchases, Customers, Categories, Settings, Sales History | Full sidebar ($260\text{ px}$), standard header ($64\text{ px}$), standard scrollable padding ($24\text{ px}$). |
| **Cashier POS Fullscreen** | `/pos` (New Sale Workspace) | Sidebar can be collapsed to icon-only rail ($72\text{ px}$) or hidden into a drawer to allocate $>90\%$ horizontal canvas to the product scanner and cart table. Topbar condensed to $48\text{ px}$. |
| **Auth Shell** | `/login` | Clean, centered single container on Deep Plum background with luxury perfume ambient glow; no sidebar or header. Completely unmounts all protected application views when locked. |

---

## 4. Responsive Breakpoints & Drawer Behavior

- **Desktop Large ($\ge 1280\text{ px}$)**: Full persistent Sidebar ($280\text{ px}$ width). Full perfume visual asset rendered with atmospheric gradient dissolve.
- **Desktop Standard ($1024\text{ px} - 1279\text{ px}$)**: Compact Sidebar ($240\text{ px}$ width).
- **Tablet ($768\text{ px} - 1023\text{ px}$)**: Collapsible sidebar rail ($72\text{ px}$ width) showing icons only, or toggleable drawer overlay with backdrop blur.
- **Mobile ($<768\text{ px}$)**: Sidebar completely hidden off-canvas. Triggered via hamburger icon in header as a slide-out drawer (`z-50`).

---

## 5. Implementation Tasks

1. **Task 05-01-01**: Implement `AppShellComponent` (`app-shell.component.ts`) as a Standalone component using Tailwind CSS flex/grid layout matching Deep Plum (`#100B18`) and Dark Purple (`#1C1426`).
2. **Task 05-01-02**: Integrate `<router-outlet>` from `@angular/router` with global error handling and route change scroll reset.
3. **Task 05-01-03**: Initialize centralized `InactivityLockService` in `AppShellComponent` with 10-minute (600,000 ms) idle detection (`NgZone.runOutsideAngular`) and `Ctrl + L` hotkey listener.
4. **Task 05-01-04**: Implement layout toggle state signals (Sidebar expanded vs collapsed, POS fullscreen mode).
5. **Task 05-01-05**: Implement responsive drawer backdrop and focus trapping for mobile/tablet screens.

---

## 6. Acceptance Criteria

- Shell renders with correct `#100B18` canvas background and `#1C1426` sidebar background.
- Main viewport scrolls independently without causing window-level scrollbar double-scrolling.
- Responsive collapse functions cleanly on tablet and mobile viewports.
- Keyboard navigation (Tab key) flows naturally from Header to Navigation to Main Viewport.
- Inactivity or manual lock triggers complete unmounting of protected layouts and immediately routes to `/login`.
