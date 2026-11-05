# Physical Inventory Master Implementation Plan
## Younes Perfumes & Cosmetics POS System (يونس للعطور ومستحضرات التجميل)

**Document Reference:** `Implementation-Plans/Frontend/11-INVENTORY/INVENTORY-MASTER-PLAN.md`  
**Module:** Physical Inventory (`11-INVENTORY`)  
**Author:** Senior Frontend Architect & Inventory Specialist  
**Date:** November 5, 2026  
**Status:** Approved Master Plan  

---

## 1. Overview & System Invariants

The Inventory Module provides real-time monitoring of available physical perfume stock for Younes Perfumes & Cosmetics.

```mermaid
graph TD
    PROD_CREATE["Product Creation (Catalog)"] -->|DEC-11: No stock row created!| UNRECEIVED["Product is Unreceived<br>(GET /by-product/{id} returns 404)"]
    
    PURCHASE_INTAKE["Supplier Purchase Invoice Intake<br>(/purchases/create)"] --> CONFIRM_RCV["Confirm Receiving Action<br>(POST /purchases/{id}/confirm-receiving)"]
    
    CONFIRM_RCV -->|First Receiving (DEC-11)| INIT_STOCK["Initializes InventoryItem record<br>AvailableQuantity = ReceivedQuantity"]
    CONFIRM_RCV -->|Subsequent Receiving| INCR_STOCK["Increments AvailableQuantity += ReceivedQuantity"]
    
    SALE_COMPLETE["Cashier Sale Completed<br>(POST /pos/drafts/{id}/complete)"] --> DECR_STOCK["Conditional Decrement:<br>WHERE AvailableQuantity >= SoldQty<br>(Zero Negative Stock Allowed!)"]
    
    PURCHASE_CANCEL["Admin Reversible Cancel<br>(POST /purchases/{id}/cancel)"] --> REVERSE_STOCK["Atomically Reverses Received Stock<br>(Rejected if stock would become negative!)"]
```

### Core Approved Invariants:
1. **First-Receiving Initialization (DEC-11)**: Creating a product does NOT create an `InventoryItems` record. Physical inventory is initialized strictly upon the first confirmed purchase receiving operation with the received quantity. Unreceived catalog products do NOT appear in the physical inventory table.
2. **Absolute Overselling Prevention**: The system strictly prohibits negative inventory ($\text{AvailableQuantity} \ge 0$). Stock deductions execute atomically on backend with duplicate line item aggregation.
3. **No Arbitrary Manual Stock Adjustments**: The backend does NOT expose manual stock override endpoints; stock changes occur strictly via confirmed Purchase Receiving, completed Sales Checkout, and Admin Purchase Cancellation. The frontend will NOT invent fake manual stock editing tools.
4. **Multi-Criteria Search**: Supports querying physical stock by Barcode Number, Product Name, Category, and Supplier.

---

## 2. Screens in This Module

1. **[Inventory Multi-Criteria List Screen](file:///d:/Projects/Unes/Implementation-Plans/Frontend/11-INVENTORY/SCREENS/INVENTORY-LIST-SCREEN.md)**: Physical stock overview, search, low-stock visual badges, and supplier/category filtering.
2. **[Product Stock Details Screen](file:///d:/Projects/Unes/Implementation-Plans/Frontend/11-INVENTORY/SCREENS/PRODUCT-STOCK-DETAILS-SCREEN.md)**: Dedicated single-product stock audit view explaining atomic lifecycle and current stock level.

---

## 3. Implementation Tasks

1. **Task 11-00-01**: Implement `InventoryService` (`inventory.service.ts`) calling `GET /api/v1/inventory` and `GET /api/v1/inventory/by-product/{productId}` via `HttpClient`.
2. **Task 11-00-02**: Build `InventoryListComponent` with multi-criteria search and low-stock badge indicators using Signals.
3. **Task 11-00-03**: Integrate `BarcodeScannerService` listener on inventory page to filter stock immediately upon scanning.
4. **Task 11-00-04**: Build stock status audit view verifying Decision 11 compliance.

---

## 4. Acceptance Criteria

- Inventory displays strictly received products with available quantities.
- Scanning a barcode filters directly to that perfume flacon.
- Unreceived products handle 404 gracefully with Decision 11 explanation.
- No unapproved manual stock adjustment forms exist.
