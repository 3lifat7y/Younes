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
3. **Session & Security State (React Context / Store)**: JWT bearer token, system authorization role (`Admin`), and token expiration status.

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
| **Cancel Purchase** | `POST /api/v1/purchases/{id}/cancel` | `['purchases']`<br>`['inventory']` | Transitions purchase to `Cancelled`, reverses physical inventory stock atomically (DEC-06 & DEC-09). |
| **Adjust Customer Balance** | `POST /api/v1/customers/{id}/balance-adjustment` | `['customers', id]`<br>`['customers', id, 'balance-history']` | Updates customer independent balance and appends audit row (DEC-08). |
| **Create / Edit Category** | `POST /api/v1/categories`<br>`PUT /api/v1/categories/{id}` | `['categories']`<br>`['categories', 'lookup']` | Updates dynamic dropdowns in Product Creation and Inventory Filter immediately. |

---

## 5. Security & Session State Architecture

The frontend separates session, locking, and restoration concerns into three distinct stores to ensure strict security boundaries:

### 5.1 Authentication State Store (`useAuthStore.ts`)
Manages the active JWT bearer token and authorization status.
```typescript
export interface AuthState {
  token: string | null;
  isAuthenticated: boolean;
  role: 'Admin';
  isLoading: boolean;
  error: string | null;
  expiresAtUtc: string | null;

  loginWithPin: (pin: string) => Promise<void>;
  logout: () => void;
  clearError: () => void;
}
```
- **Security Rule**: The JWT token is strictly in-memory and mirrored only to `sessionStorage` during an active session. The shared PIN is NEVER persisted.
- **Lock Invariant**: The JWT token is **strictly purged** upon Auto Lock or Manual Lock. It never survives a lock event.

### 5.2 Terminal Lock State Store (`useLockStore.ts`)
Manages terminal lock awareness and reasons without keeping sensitive credentials:
```typescript
export interface LockState {
  isLocked: boolean;
  lockReason: 'AutoLock' | 'ManualLock' | null;
  lockedAtUtc: string | null;
  
  lockTerminal: (reason: 'AutoLock' | 'ManualLock') => void;
  unlockTerminal: () => void;
}
```

### 5.3 Session Restoration State Store (`sessionRestorationStore.ts`)
Preserves non-sensitive navigation context and active draft pointers across locks:
```typescript
export interface SessionRestorationState {
  previousRoute: string | null;
  searchParams: Record<string, string>;
  activeSalesDraftId: number | null;
  tempCartRecovery: CartItem[] | null;
  
  captureSnapshot: (route: string, params?: Record<string, string>, draftId?: number | null, cart?: CartItem[]) => void;
  consumeSnapshot: () => { route: string | null; params: Record<string, string>; draftId: number | null; cart: CartItem[] | null };
  clearSnapshot: () => void;
}
```

---

## 6. Inactivity Detection Hook Design (`useInactivityLock.ts`)

A dedicated, centralized React hook mounted exclusively in `AppLayout.tsx`:

```typescript
export const INACTIVITY_THRESHOLD_MS = 600_000; // Exactly 10 minutes (600,000 milliseconds)
export const THROTTLE_INTERVAL_MS = 1_000;     // 1 second throttle for event listeners

export function useInactivityLock() {
  // Centralized timer and interaction listener implementation
}
```

### Monitored Hardware & User Events:
- Mouse: `mousemove`, `mousedown`
- Keyboard: `keydown`
- Touchscreen: `touchstart`, `touchmove`, `pointerdown`
- Viewport: `scroll`

### Performance & Stability Controls:
1. **Zero Re-Render Churn**: Event handlers do NOT call `setState` on every mouse move. They update a mutable `useRef<number>` timestamp (`lastActivityRef.current = Date.now()`).
2. **Throttled Updates**: Event listeners are throttled using an internal timestamp interval check ($\ge 1{,}000\text{ ms}$).
3. **Tab Sleep / Visibility Reconciliation**:
   - Listens to `document.addEventListener('visibilitychange', ...)` and `window.addEventListener('focus', ...)`.
   - When tab becomes visible or focused, computes:
     $$\Delta t = \text{Date.now()} - \text{lastActivityRef.current}$$
   - If $\Delta t \ge 600{,}000\text{ ms}$, immediately triggers `lockTerminal('AutoLock')`.
   - If $\Delta t < 600{,}000\text{ ms}$, reschedules the timer for the remaining duration.
4. **Background Exclusions**: Background TanStack Query refetches or HTTP heartbeat pings do not reset the inactivity timer.
5. **Clean Teardown**: Removes all DOM window event listeners on component unmount to prevent memory leaks.

---

## 7. Sales Draft Preservation & Restoration Logic

Retail draft data is persisted on the backend (Decision 04). To ensure seamless continuity when locking occurs during an active sale:

```mermaid
flowchart TD
    LOCK_EVENT["Lock Triggered (Auto or Manual)"] --> CHECK_DRAFT{"Was user on /pos<br>with active items?"}
    
    CHECK_DRAFT -->|No| SAVE_ROUTE["Save previousRoute to Restoration Store"]
    CHECK_DRAFT -->|Yes| HAS_SERVER_ID{"Does draft have<br>currentDraftId?"}
    
    HAS_SERVER_ID -->|Yes| CAPTURE_ID["Record activeSalesDraftId in snapshot"]
    HAS_SERVER_ID -->|No (Unsaved Cart)| AUTO_PERSIST["Auto-persist draft via POST /pos/drafts<br>OR store cart in sessionStorage recovery"]
    
    CAPTURE_ID --> WIPE_AUTH["Purge JWT Token from authStore & sessionStorage"]
    AUTO_PERSIST --> WIPE_AUTH
    SAVE_ROUTE --> WIPE_AUTH
    
    WIPE_AUTH --> NAV_LOGIN["Navigate to /login (Full-page)"]
    
    NAV_LOGIN --> RE_AUTH["User Enters Shared PIN<br>POST /api/v1/auth/login -> New JWT"]
    
    RE_AUTH --> RESTORE_NAV["Navigate back to previousRoute (/pos)"]
    RESTORE_NAV --> FETCH_DRAFT["Fetch GET /api/v1/pos/drafts/{id}<br>(No duplicate draft created)"]
    FETCH_DRAFT --> POPULATE_CART["Populate posTerminalStore with draft items,<br>quantities, unit prices, and customer link"]
```

### Invariants:
1. Re-opening a draft by ID does NOT create a duplicate draft record.
2. Draft items, quantities, and prices remain identical to before the lock.
3. The cashier can immediately resume scanning or proceed to checkout (`F10`).
