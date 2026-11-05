# Main Dashboard Master Implementation Plan
## Younes Perfumes & Cosmetics POS System (يونس للعطور ومستحضرات التجميل)

**Document Reference:** `Implementation-Plans/Frontend/07-DASHBOARD/DASHBOARD-MASTER-PLAN.md`  
**Module:** Main Dashboard / Home (`07-DASHBOARD`)  
**Author:** Senior Frontend Architect & Business Analyst  
**Date:** November 5, 2026  
**Status:** Approved Master Plan  

---

## 1. Overview & Operational Role

The Dashboard acts as the store's primary operational command center upon cashier or administrator login. Designed around Egypt local time (**`Africa/Cairo`**), it provides an immediate pulse on the store's daily financial health, cashier activity, active sales drafts, and inventory status without cluttering the screen with unnecessary or unapproved corporate financial metrics.

### Approved Core Responsibilities:
1. **Cairo Calendar Daily Metrics**: Summarizes today's gross sales revenue, total cash collected, electronic wallet payments, remaining credit, and transaction counts bounded strictly by Cairo local calendar day boundaries ($[\text{StartUtc}, \text{EndUtc})$).
2. **Today's Completed Invoices Feed**: A live feed of all completed sales executed today in Cairo time (`GET /api/v1/pos/invoices/today`), showing time, invoice number, cashier, customer, total, paid, and remaining amounts.
3. **Active Terminal Drafts Alert**: Real-time card/drawer highlighting open, uncompleted sales drafts awaiting cashier continuation (Decision 04).
4. **Fast Operational Shortcuts**: One-click quick actions to open the Cashier Register (`/pos`), create a new product (`/products/create`), intake a purchase invoice (`/purchases/create`), or search stock (`/inventory`).
5. **Inventory Stock Status**: Integrates with inventory query APIs (`/api/v1/inventory`) to display low-stock warnings for high-turnover perfumes.

---

## 2. Screens in This Module

1. **[Dashboard Overview Screen](file:///d:/Projects/Unes/Implementation-Plans/Frontend/07-DASHBOARD/SCREENS/DASHBOARD-OVERVIEW-SCREEN.md)**: The central operational overview screen (`/dashboard`).

---

## 3. Implementation Tasks

1. **Task 07-00-01**: Implement `dashboardApi.ts` aggregating calls to `GET /api/v1/dashboard/daily-summary` and `GET /api/v1/pos/invoices/today`.
2. **Task 07-00-02**: Build real-time summary cards with luxury gold accents.
3. **Task 07-00-03**: Implement Today's Invoices data table with quick receipt reprinting and details view.
4. **Task 07-00-04**: Add polling interval (30 seconds) via TanStack Query for live cashier feed updates.

---

## 4. Acceptance Criteria

- Financial metrics match Cairo local calendar boundaries without time offset distortion.
- Today's completed feed updates automatically upon sale completion in the POS module.
- Quick actions navigate immediately to the intended workflows.
