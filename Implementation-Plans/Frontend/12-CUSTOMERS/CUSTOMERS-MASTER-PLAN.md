# Customers & Independent Balance Master Implementation Plan
## Younes Perfumes & Cosmetics POS System (يونس للعطور ومستحضرات التجميل)

**Document Reference:** `Implementation-Plans/Frontend/12-CUSTOMERS/CUSTOMERS-MASTER-PLAN.md`  
**Module:** Customers Registry & Balance Management (`12-CUSTOMERS`)  
**Author:** Senior Frontend Architect & Business Analyst  
**Date:** November 5, 2026  
**Status:** Approved Master Plan  

---

## 1. Overview & Decoupled Balance Invariant

The Customers Module manages client accounts and independent balance tracking for Younes Perfumes & Cosmetics.

```mermaid
graph TD
    CST_ENTITY["Customer Record<br>Name, PhoneNumber (Unique), OutstandingBalance"] --> INDEP_MANAGE["Independent Balance Management<br>(DEC-08)"]
    
    subgraph DecoupledBoundary ["STRICT BOUNDARY (DEC-08)"]
        INDEP_MANAGE -.->|NOT Modified By| SALE_CHECKOUT["Sales Invoices / Partial Payments"]
        INDEP_MANAGE -.->|NOT Modified By| SUBSEQ_PAY["Subsequent Invoice Payments"]
    end
    
    MANUAL_ADJ["Manual Balance Adjustment Action<br>(POST /api/v1/customers/{id}/balance-adjustment)"] --> RECORD_ADJ["Creates CustomerBalanceAdjustment Record<br>Stores: BalanceBefore, AdjustmentAmount, BalanceAfter, Reason, UserId"]
    
    RECORD_ADJ --> UPDATE_BAL["Updates Customer.OutstandingBalance"]
```

### Core Approved Invariants:
1. **Customer Record Attributes**: Captures Customer Name, unique Phone Number, and `OutstandingBalance`.
2. **Decoupled Balance Management (DEC-08)**: `Customers.OutstandingBalance` is managed independently through dedicated manual operations. It is **never** automatically increased or decreased when sales invoices are created, partially paid, completed, or settled via subsequent payments.
3. **Mandatory Audit Reason on Adjustments**: Adjusting a customer balance requires a non-empty `Reason` string, permanently recorded in `CustomerBalanceAdjustments` alongside the authorizing user's ID.
4. **Fast POS Autocomplete**: Provides high-speed customer lookup via `GET /api/v1/customers/lookup?query=...` for cashier register linking.
5. **No Marketing or Loyalty Tiers**: The system strictly excludes marketing campaigns, loyalty points, or VIP tiers.

---

## 2. Screens in This Module

1. **[Customers List Screen](file:///d:/Projects/Unes/Implementation-Plans/Frontend/12-CUSTOMERS/SCREENS/CUSTOMERS-LIST-SCREEN.md)**: Search by name or phone, view outstanding balances, and access customer records.
2. **[Customer Create / Edit Screen](file:///d:/Projects/Unes/Implementation-Plans/Frontend/12-CUSTOMERS/SCREENS/CUSTOMER-CREATE-EDIT-SCREEN.md)**: Modal form for creating and updating customer contact details.
3. **[Customer Details & History Screen](file:///d:/Projects/Unes/Implementation-Plans/Frontend/12-CUSTOMERS/SCREENS/CUSTOMER-DETAILS-SCREEN.md)**: Comprehensive customer profile and complete audit table of historical balance adjustments.
4. **[Manual Balance Adjustment Modal](file:///d:/Projects/Unes/Implementation-Plans/Frontend/12-CUSTOMERS/SCREENS/CUSTOMER-BALANCE-ADJUSTMENT-MODAL.md)**: Modal enforcing Decision 08 rules with mandatory adjustment reason.

---

## 3. Implementation Tasks

1. **Task 12-00-01**: Implement `CustomersService` (`customers.service.ts`) covering CRUD, fast lookup, balance history, and balance adjustment via `HttpClient`.
2. **Task 12-00-02**: Build `CustomersListComponent` with name and phone search using Signals.
3. **Task 12-00-03**: Build `CustomerBalanceAdjustmentModalComponent` calculating projected balances before submission.
4. **Task 12-00-04**: Build `BalanceHistoryTableComponent` displaying audit trail.

---

## 4. Acceptance Criteria

- Customer phone number uniqueness is strictly enforced.
- Adjusting customer balance requires a mandatory audit reason.
- Sales transactions and subsequent invoice payments verify zero impact on customer balance (Decision 08).
- Audit trail displays exact before/after balances and authorized user IDs.
