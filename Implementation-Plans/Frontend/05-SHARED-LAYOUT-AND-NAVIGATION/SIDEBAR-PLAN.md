# Global Sidebar Implementation Plan
## Younes Perfumes & Cosmetics POS System (يونس للعطور ومستحضرات التجميل)

**Document Reference:** `Implementation-Plans/Frontend/05-SHARED-LAYOUT-AND-NAVIGATION/SIDEBAR-PLAN.md`  
**Module:** Shared Layout & Navigation  
**Author:** Senior Frontend Architect & UI Systems Analyst  
**Date:** November 5, 2026  
**Status:** Approved Implementation Plan  

---

## 1. Overview & Navigational Invariants

The global navigation Sidebar serves as the primary route selector for Younes Perfumes & Cosmetics. It is anchored to the left (or right in RTL Arabic mode), utilizing Dark Purple (`#1C1426`) with a subtle Purple Border (`#453157`).

### Core Requirements & Invariants:
1. **Visual Theming**: Surfaces styled in Dark Purple (`#1C1426`). Active navigation items are highlighted with a Golden Yellow (`#F2BE45`) background pill and Dark Purple text, or a warm gold accent bar with gold icon.
2. **Universal Authenticated Access**: All navigation items are accessible to all authenticated sessions with identical permissions under the single system role `Admin`. There are no hidden or disabled menu items based on user roles.
3. **Perfume Showcase Integration**: The lower section permanently hosts the supplied perfume visual asset (`media_1793882774252_cf4ecf8f.jpg`) with subtle botanical motion.
4. **Ergonomic Scroll**: If the menu list exceeds viewport height, only the navigation links section scrolls vertically; the store brand header and lower perfume showcase remain visually anchored.

---

## 2. Navigation Menu Structure & Role Access

| Order | Menu Label (Arabic / English) | Destination Route | Icon (Lucide) | Role Access | Badge / Indicator | Source Requirement |
| :---: | :--- | :--- | :--- | :--- | :--- | :--- |
| **1** | **الرئيسية**<br>Dashboard | `/dashboard` | `LayoutDashboard` | All (Admin) | None | `REQ-HOM-01`, `REQ-HOM-02` |
| **2** | **نقطة البيع (الكاشير)**<br>POS Register | `/pos` | `ShoppingBag` | All (Admin) | Active Drafts Counter (e.g., "3 Drafts") | `DEC-04`, `REQ-POS-01` |
| **3** | **المبيعات**<br>Sales History | `/sales` | `Receipt` | All (Admin) | None | `REQ-SAL-01` to `REQ-SAL-04` |
| **4** | **آجل المبيعات**<br>Sales Credit / Outstanding | `/sales/credit` | `CreditCard` | All (Admin) | Unpaid Invoices Counter | `REQ-CRD-01`, `REQ-CRD-02` |
| **5** | **المنتجات**<br>Products | `/products` | `Sparkles` / `Package` | All (Admin) | None | `REQ-PRD-01`, `DEC-01` |
| **6** | **المخزون**<br>Inventory | `/inventory` | `Boxes` | All (Admin) | None | `REQ-INV-01`, `DEC-11` |
| **7** | **المشتريات**<br>Purchases | `/purchases` | `Truck` / `FileInput` | All (Admin) | None | `REQ-PUR-01`, `DEC-05`, `DEC-09` |
| **8** | **العملاء**<br>Customers | `/customers` | `Users` | All (Admin) | None | `REQ-CST-01`, `DEC-08` |
| **9** | **التصنيفات**<br>Categories | `/categories` | `Tags` | All (Admin) | None | `REQ-CAT-01` |
| **10**| **المرتجعات**<br>Returns | `/returns` | `RotateCcw` | All (Admin) | "Pending API" Badge | `REQ-RET-01` (Backend Gap) |
| **11**| **الإعدادات**<br>Settings | `/settings` | `Settings` | All (Admin) | None | `REQ-SET-02` |

---

## 3. Sidebar Anatomy & Layout Breakdown

```text
+-------------------------------------------------------------+
| [LOGO / BRAND HEADER]                                       |
| - Icon: Perfume Flacon / Crown in Gold (#F2BE45)            |
| - Title: يونس للعطور ومستحضرات التجميل                      |
| - Subtitle: YOUNES PERFUMES POS                             |
+-------------------------------------------------------------+
| [NAVIGATION LINKS LIST] (Scrollable flex container)         |
|                                                             |
|   [ ] الرئيسية (Dashboard)                                  |
|   [*] نقطة البيع (POS Register)  [3 DRAFTS - Gold Pill]     |
|   [ ] المبيعات (Sales History)                              |
|   [ ] آجل المبيعات (Sales Credit) [2 UNPAID]                |
|   [ ] المنتجات (Products)                                   |
|   [ ] المخزون (Inventory)                                   |
|   [ ] المشتريات (Purchases)                                 |
|   [ ] العملاء (Customers)                                   |
|   [ ] التصنيفات (Categories)                                |
|   [ ] المرتجعات (Returns)                                   |
|   [ ] الإعدادات (Settings)                                  |
|                                                             |
+-------------------------------------------------------------+
| [PERFUME SHOWCASE COMPONENT] (Anchored above footer)        |
| - Reference Image B Asset with subtle botanical motion      |
| - Gradient dissolve into Dark Purple background             |
| - "Collection Privée" luxury caption                        |
+-------------------------------------------------------------+
| [USER SESSION QUICK BAR / LOGOUT]                           |
| - User Avatar / Cashier Badge                               |
| - "Cashier: Ahmed" / "Role: Admin"                          |
| - Lock Terminal / Switch PIN Icon                           |
+-------------------------------------------------------------+
```

---

## 4. Interaction & Styling Specifications

### 4.1 State Styling Rules
- **Default State**:
  - Background: Transparent
  - Text: Muted Text (`#B9AFC2`)
  - Icon: `#B9AFC2`
- **Hover State**:
  - Background: Muted Purple (`#30213D`)
  - Text: Off White (`#F4EFF8`)
  - Icon: Warm Gold (`#D99B32`)
  - Transition: `all 150ms ease-in-out`
- **Active State (Current Route)**:
  - Background: Golden Yellow (`#F2BE45`)
  - Text: Dark Purple (`#1C1426`) with font weight `600` (SemiBold)
  - Icon: Dark Purple (`#1C1426`)
  - Border Left (or Right in RTL): `4px solid #D99B32` (or encapsulated pill)
  - Box Shadow: `0 2px 10px rgba(242, 190, 69, 0.3)`
- **Focus-Visible State**:
  - Outline: `2px solid #F2BE45` with `2px offset`

---

## 5. Implementation Tasks

1. **Task 05-02-01**: Implement `SidebarComponent` (`sidebar.component.ts`) Standalone container with fixed width (`w-64 xl:w-72`), Dark Purple background (`#1C1426`), and border (`#453157`).
2. **Task 05-02-02**: Implement navigation items using `routerLink` and `routerLinkActive` with gold highlight pill (`#F2BE45`) and badge renderer.
3. **Task 05-02-03**: Integrate `<app-perfume-showcase>` in the lower slot with atmospheric gradient transition masks.
4. **Task 05-02-04**: Add collapsed rail state with accessible tooltip labels on icon hover.
5. **Task 05-02-05**: Connect live active drafts count signal from `PosService` to display real-time badge on POS menu item.

---

## 6. Acceptance Criteria

- Clicking any menu item immediately navigates to the target route.
- Active navigation item displays the high-contrast Golden Yellow (`#F2BE45`) background pill with `#1C1426` text.
- Navigation links section scrolls smoothly if screen height is constrained without pushing the perfume visual off-screen completely.
- Role-based items are cleanly hidden or disabled for unauthorized users.
- RTL Arabic layout mirrors navigation icons and padding accurately.
