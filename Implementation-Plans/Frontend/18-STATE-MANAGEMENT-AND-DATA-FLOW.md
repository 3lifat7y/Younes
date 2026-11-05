# State Management & Data Flow Architecture
## Younes Perfumes & Cosmetics POS System (يونس للعطور ومستحضرات التجميل)

**Document Reference:** `Implementation-Plans/Frontend/18-STATE-MANAGEMENT-AND-DATA-FLOW.md`  
**Module:** Cross-Cutting Frontend Architecture  
**Author:** Senior Frontend Architect  
**Date:** November 5, 2026  
**Status:** Approved Architecture Baseline  

---

## 1. Overview & Separation of State Concerns

Retail Point of Sale applications require high reactivity, optimistic UI updates, and sub-millisecond local feedback during peak customer rushes, balanced against absolute financial integrity with the server database.

To achieve this, the state architecture strictly separates:
1. **Server State (TanStack Query)**: Authoritative remote data, cached locally, automatically re-synchronized, and invalidated upon business mutations.
2. **Terminal Client State (Zustand)**: Fast, transient local memory managing active cart lines, barcode buffer streams, touch keypad entries, and UI layout toggles.
3. **Session & Security State (React Context / Store)**: JWT bearer token, active cashier claims (`Role`), and security lockout timers.

---

## 2. Global Data Flow Architecture

```mermaid
graph TD
    subgraph Hardware ["Hardware Peripherals"]
        SCANNER["Laser Barcode Scanner (HID)"]
        KEYBOARD["Physical Keyboard (F1-F10)"]
    end

    subgraph TerminalStore ["Zustand Terminal Store (Local Memory)"]
        BUFFER["Scanner Keystroke Buffer (<30ms)"]
        CART["Cart Lines (Aggregated by ProductId)"]
        WORKING_DRAFT["Working Draft ID (Nullable)"]
        TENDER["Payment Splits (Cash, Wallet)"]
    end

    subgraph ServerCache ["TanStack Query (Remote Cache)"]
        CATALOG["Product Catalog & Dynamic Lookups"]
        STOCK["Real-time Inventory Levels"]
        DAILY["Cairo Daily Summary & Invoices Feed"]
        CREDIT["Outstanding Invoices Ledger"]
    end

    subgraph BackendAPI ["PosSystem.Api (.NET 10 LTS)"]
        POS_ENDPOINTS["/api/v1/pos (Drafts, Complete, Payments)"]
        INV_ENDPOINTS["/api/v1/inventory (Stock)"]
        PUR_ENDPOINTS["/api/v1/purchases (Receiving, Cancel)"]
    end

    SCANNER -->|Raw Keystrokes| BUFFER
    BUFFER -->|Extracted Barcode| TerminalStore
    TerminalStore -->|Lookup Scanned Code| ServerCache
    
    KEYBOARD -->|F1-F10 Shortcuts| TerminalStore
    
    CART -->|Auto-calculate| TOTALS["Subtotal, Zero Tax, Remaining"]
    
    TerminalStore -->|Complete Sale Mutation| POS_ENDPOINTS
    POS_ENDPOINTS -->|200 OK + Receipt DTO| ServerCache
    
    ServerCache -.->|Invalidates STOCK & DAILY| STOCK
    ServerCache -.->|Invalidates STOCK & DAILY| DAILY
```

---

## 3. Zustand Terminal Store Specification (`posTerminalStore.ts`)

```typescript
export interface CartItem {
  productId: number;
  productName: string;
  barcodeNumber: string;
  sellingPrice: number;
  quantitySold: number;
  availableStock: number;
}

export interface PosTerminalState {
  // Working draft metadata
  currentDraftId: number | null;
  currentDraftInvoiceNumber: string | null;
  customerId: number | null;
  customerName: string | null;

  // Cart line items (aggregated by productId per DEC-05)
  items: CartItem[];

  // Tender payment inputs
  cashAmount: number;
  walletAmount: number;

  // Actions
  addProduct: (product: { productId: number; productName: string; barcodeNumber: string; sellingPrice: number; availableStock: number }) => void;
  updateQuantity: (productId: number, quantity: number) => void;
  removeItem: (productId: number) => void;
  clearCart: () => void;
  loadDraft: (draft: { id: number; invoiceNumber: string; customerId: number | null; customerName: string | null; items: CartItem[] }) => void;
  setCustomer: (customerId: number | null, customerName: string | null) => void;
  setTenders: (cash: number, wallet: number) => void;
}
```

### Cart Aggregation Logic (Decision 05):
```typescript
addProduct: (product) => {
  set((state) => {
    const existingIndex = state.items.findIndex(i => i.productId === product.productId);
    if (existingIndex > -1) {
      const updated = [...state.items];
      updated[existingIndex].quantitySold += 1;
      return { items: updated };
    }
    return {
      items: [
        ...state.items,
        { ...product, quantitySold: 1 }
      ]
    };
  });
}
```

---

## 4. TanStack Query Server Cache & Invalidation Matrix

To prevent stale numbers across the terminal, mutations trigger precise query invalidations:

| Mutation Executed | Primary Endpoint | Query Keys Invalidated | Impact Across System |
| :--- | :--- | :--- | :--- |
| **Complete Sale** | `POST /api/v1/pos/drafts/{id}/complete` | `['pos', 'drafts']`<br>`['pos', 'invoices', 'today']`<br>`['dashboard', 'daily-summary']`<br>`['inventory']` | Clears active draft from drawer, appends invoice to today's feed, updates daily sales total, decrements physical stock. |
| **Save / Delete Draft** | `POST /api/v1/pos/drafts`<br>`DELETE /api/v1/pos/drafts/{id}` | `['pos', 'drafts']` | Updates active drafts counter badge in Header Topbar and Active Drafts Drawer. |
| **Add Subsequent Payment** | `POST /api/v1/pos/invoices/{id}/payments` | `['sales']`<br>`['dashboard', 'daily-summary']`<br>`['sales', 'credit']` | Updates invoice remaining amount, transitions to `Paid` if zero, updates daily cash/wallet revenue. |
| **Confirm Purchase Receiving** | `POST /api/v1/purchases/{id}/confirm-receiving` | `['purchases']`<br>`['inventory']`<br>`['products']` | Transitions purchase to `Received`, initializes or increments physical stock (DEC-11). |
| **Cancel Purchase (Admin)** | `POST /api/v1/purchases/{id}/cancel` | `['purchases']`<br>`['inventory']` | Transitions purchase to `Cancelled`, reverses physical inventory stock atomically. |
| **Adjust Customer Balance** | `POST /api/v1/customers/{id}/balance-adjustment` | `['customers', id]`<br>`['customers', id, 'balance-history']` | Updates customer independent balance and appends audit row (DEC-08). |
| **Create / Edit Category** | `POST /api/v1/categories`<br>`PUT /api/v1/categories/{id}` | `['categories']`<br>`['categories', 'lookup']` | Updates dynamic dropdowns in Product Creation and Inventory Filter immediately. |

---

## 5. Security & Session State (`authStore.ts`)

- **State Held**: `token: string | null`, `user: { id: number; username: string; role: 'Admin' | 'Cashier' } | null`, `pinLockoutEndUtc: string | null`.
- **Stateless Storage**: Stored in `sessionStorage` (cleared on browser tab close) or encrypted browser storage.
- **Auto-Lock Trigger**: Listens to user activity (clicks, keypresses, touches). If idle for $>10\text{ minutes}$, invalidates session and navigates to `/login/pin`.
- **Logout / Terminal Switch**: Clears active token, resets terminal Zustand cart, and redirects to `/login/pin`.
