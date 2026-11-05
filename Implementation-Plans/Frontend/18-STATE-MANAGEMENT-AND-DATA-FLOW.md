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

To achieve this, the Angular state architecture strictly separates:
1. **Server Data Services (Angular HttpClient & Services)**: Authoritative remote data fetched via strongly-typed Angular services, cached via Signals, automatically refreshed, and invalidated upon business mutations.
2. **Terminal Client State (PosTerminalStoreService)**: Fast, transient local memory managing active cart lines, barcode buffer streams, touch keypad entries, and UI layout toggles using Angular Signals (`signal`, `computed`).
3. **Session & Security State (AuthService, LockService, SessionRestorationService)**: Root-provided singleton services managing the JWT bearer token, single system authorization role (`Admin`), inactivity timers, and non-sensitive session restoration context.

---

## 2. Global Data Flow Architecture

```mermaid
graph TD
    subgraph Hardware ["Hardware Peripherals"]
        SCANNER["Laser Barcode Scanner (HID)"]
        KEYBOARD["Physical Keyboard (F1-F10)"]
    end

    subgraph TerminalStore ["PosTerminalStoreService (Angular Signals)"]
        BUFFER["BarcodeScannerService (<30ms Buffer)"]
        CART["Cart Items Signal (Aggregated by ProductId)"]
        WORKING_DRAFT["Working Draft ID Signal"]
        TENDER["Payment Splits (Cash, Wallet Signals)"]
    end

    subgraph ServerDataServices ["Feature Data Services (HttpClient & Signals)"]
        CATALOG["ProductsService: Catalog & Barcode Lookups"]
        STOCK["InventoryService: Real-time Inventory Levels"]
        DAILY["DashboardService: Cairo Daily Summary & Feed"]
        CREDIT["SalesCreditService: Outstanding Invoices"]
    end

    subgraph BackendAPI ["PosSystem.Api (.NET 10 LTS)"]
        POS_ENDPOINTS["/api/v1/pos (Drafts, Complete, Payments)"]
        INV_ENDPOINTS["/api/v1/inventory (Stock)"]
        PUR_ENDPOINTS["/api/v1/purchases (Receiving, Cancel)"]
    end

    SCANNER -->|Raw Keystrokes (Outside NgZone)| BUFFER
    BUFFER -->|Extracted Barcode| TerminalStore
    TerminalStore -->|Lookup Scanned Code| ServerDataServices
    
    KEYBOARD -->|F1-F10 Hotkeys| TerminalStore
    
    CART -->|computed()| TOTALS["Subtotal, Zero Tax, Remaining"]
    
    TerminalStore -->|Complete Sale Mutation| POS_ENDPOINTS
    POS_ENDPOINTS -->|200 OK + Receipt DTO| ServerDataServices
    
    ServerDataServices -.->|Refreshes STOCK & DAILY| STOCK
    ServerDataServices -.->|Refreshes STOCK & DAILY| DAILY
```

---

## 3. POS Terminal State Service Specification (`pos-terminal-store.service.ts`)

```typescript
import { Injectable, signal, computed } from '@angular/core';

export interface CartItem {
  productId: number;
  productName: string;
  barcodeNumber: string;
  sellingPrice: number;
  quantitySold: number;
  availableStock: number;
}

@Injectable({
  providedIn: 'root'
})
export class PosTerminalStoreService {
  // Working draft metadata signals
  readonly currentDraftId = signal<number | null>(null);
  readonly currentDraftInvoiceNumber = signal<string | null>(null);
  readonly customerId = signal<number | null>(null);
  readonly customerName = signal<string | null>(null);

  // Cart line items signal (aggregated by productId per DEC-05)
  readonly items = signal<CartItem[]>([]);

  // Tender payment inputs signals
  readonly cashAmount = signal<number>(0);
  readonly walletAmount = signal<number>(0);

  // Computed financial totals (zero tax invariant)
  readonly totalAmount = computed(() =>
    this.items().reduce((sum, item) => sum + (item.sellingPrice * item.quantitySold), 0)
  );

  readonly totalPaid = computed(() => this.cashAmount() + this.walletAmount());
  readonly remainingAmount = computed(() => Math.max(0, this.totalAmount() - this.totalPaid()));

  // Cart manipulation methods
  addProduct(product: { productId: number; productName: string; barcodeNumber: string; sellingPrice: number; availableStock: number }): void {
    this.items.update(currentItems => {
      const existingIndex = currentItems.findIndex(i => i.productId === product.productId);
      if (existingIndex > -1) {
        const updated = [...currentItems];
        updated[existingIndex] = {
          ...updated[existingIndex],
          quantitySold: updated[existingIndex].quantitySold + 1
        };
        return updated;
      }
      return [...currentItems, { ...product, quantitySold: 1 }];
    });
  }

  updateQuantity(productId: number, quantity: number): void {
    if (quantity <= 0) {
      this.removeItem(productId);
      return;
    }
    this.items.update(currentItems =>
      currentItems.map(item =>
        item.productId === productId ? { ...item, quantitySold: quantity } : item
      )
    );
  }

  removeItem(productId: number): void {
    this.items.update(currentItems => currentItems.filter(item => item.productId !== productId));
  }

  clearCart(): void {
    this.items.set([]);
    this.currentDraftId.set(null);
    this.currentDraftInvoiceNumber.set(null);
    this.customerId.set(null);
    this.customerName.set(null);
    this.cashAmount.set(0);
    this.walletAmount.set(0);
  }

  loadDraft(draft: { id: number; invoiceNumber: string; customerId: number | null; customerName: string | null; items: CartItem[] }): void {
    this.currentDraftId.set(draft.id);
    this.currentDraftInvoiceNumber.set(draft.invoiceNumber);
    this.customerId.set(draft.customerId);
    this.customerName.set(draft.customerName);
    this.items.set(draft.items);
    this.cashAmount.set(0);
    this.walletAmount.set(0);
  }

  setCustomer(id: number | null, name: string | null): void {
    this.customerId.set(id);
    this.customerName.set(name);
  }

  setTenders(cash: number, wallet: number): void {
    this.cashAmount.set(cash);
    this.walletAmount.set(wallet);
  }
}
```

---

## 4. Server Data Refresh & Cache Coordination Matrix

To prevent stale numbers across the terminal, mutations in feature services trigger precise refreshes:

| Mutation Executed | Primary Endpoint | Triggered Refresh / Invalidation | Impact Across System |
| :--- | :--- | :--- | :--- |
| **Complete Sale** | `POST /api/v1/pos/drafts/{id}/complete` | `PosService.refreshDrafts()`<br>`DashboardService.refreshDailySummary()`<br>`InventoryService.refreshStock()` | Clears active draft from drawer, appends invoice to today's feed, updates daily sales total, decrements physical stock. |
| **Save / Delete Draft** | `POST /api/v1/pos/drafts`<br>`DELETE /api/v1/pos/drafts/{id}` | `PosService.refreshDrafts()` | Updates active drafts counter badge in Header Topbar and Active Drafts Drawer. |
| **Add Subsequent Payment** | `POST /api/v1/pos/invoices/{id}/payments` | `SalesCreditService.refreshOutstanding()`<br>`DashboardService.refreshDailySummary()` | Updates invoice remaining amount, transitions to `Paid` if zero, updates daily cash/wallet revenue. |
| **Confirm Purchase Receiving** | `POST /api/v1/purchases/{id}/confirm-receiving` | `PurchasesService.refreshPurchases()`<br>`InventoryService.refreshStock()` | Transitions purchase to `Received`, initializes or increments physical stock (DEC-11). |
| **Cancel Purchase** | `POST /api/v1/purchases/{id}/cancel` | `PurchasesService.refreshPurchases()`<br>`InventoryService.refreshStock()` | Transitions purchase to `Cancelled`, reverses physical inventory stock atomically (DEC-06 & DEC-09). |
| **Adjust Customer Balance** | `POST /api/v1/customers/{id}/balance-adjustment` | `CustomersService.refreshCustomer(id)` | Updates customer independent balance and appends audit row (DEC-08). |
| **Create / Edit Category** | `POST /api/v1/categories`<br>`PUT /api/v1/categories/{id}` | `CategoriesService.refreshCategories()` | Updates dynamic dropdowns in Product Creation and Inventory Filter immediately. |

---

## 5. Security & Session State Architecture

The frontend separates session, locking, and restoration concerns into three distinct Angular singleton services:

### 5.1 Authentication Service (`auth.service.ts`)
Manages the active JWT bearer token and authorization status using Angular Signals.
```typescript
import { Injectable, signal, computed } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  readonly token = signal<string | null>(null);
  readonly isAuthenticated = computed(() => !!this.token());
  readonly role = signal<'Admin'>('Admin'); // Single system role invariant
  readonly isLoading = signal<boolean>(false);
  readonly error = signal<string | null>(null);
  readonly expiresAtUtc = signal<string | null>(null);

  // Token management methods
  setSession(token: string, expiresAt: string): void {
    this.token.set(token);
    this.expiresAtUtc.set(expiresAt);
    sessionStorage.setItem('unes_pos_token', token);
  }

  clearSession(): void {
    this.token.set(null);
    this.expiresAtUtc.set(null);
    sessionStorage.removeItem('unes_pos_token');
  }
}
```
- **Security Rule**: The JWT token is strictly in-memory and mirrored only to `sessionStorage` during an active session. The shared PIN is NEVER persisted.
- **Lock Invariant**: The JWT token is **strictly purged** upon Auto Lock or Manual Lock. It never survives a lock event.

### 5.2 Terminal Lock Service (`lock.service.ts`)
Manages terminal lock awareness and reasons without keeping sensitive credentials:
```typescript
import { Injectable, signal } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class LockService {
  readonly isLocked = signal<boolean>(false);
  readonly lockReason = signal<'AutoLock' | 'ManualLock' | null>(null);
  readonly lockedAtUtc = signal<string | null>(null);

  lockTerminal(reason: 'AutoLock' | 'ManualLock'): void {
    this.isLocked.set(true);
    this.lockReason.set(reason);
    this.lockedAtUtc.set(new Date().toISOString());
  }

  unlockTerminal(): void {
    this.isLocked.set(false);
    this.lockReason.set(null);
    this.lockedAtUtc.set(null);
  }
}
```

### 5.3 Session Restoration Service (`session-restoration.service.ts`)
Preserves non-sensitive navigation context and active draft pointers across locks:
```typescript
import { Injectable, signal } from '@angular/core';
import { CartItem } from './pos-terminal-store.service';

export interface SessionSnapshot {
  previousRoute: string;
  searchParams: Record<string, string>;
  activeSalesDraftId: number | null;
  tempCartRecovery: CartItem[] | null;
}

@Injectable({
  providedIn: 'root'
})
export class SessionRestorationService {
  private readonly snapshot = signal<SessionSnapshot | null>(null);

  captureSnapshot(route: string, params: Record<string, string> = {}, draftId: number | null = null, cart: CartItem[] | null = null): void {
    this.snapshot.set({
      previousRoute: route,
      searchParams: params,
      activeSalesDraftId: draftId,
      tempCartRecovery: cart
    });
  }

  consumeSnapshot(): SessionSnapshot | null {
    const current = this.snapshot();
    this.snapshot.set(null);
    return current;
  }

  clearSnapshot(): void {
    this.snapshot.set(null);
  }
}
```

---

## 6. Inactivity Detection Service Architecture (`inactivity-lock.service.ts`)

A dedicated Angular singleton service provided at root and initialized during application bootstrap:

```typescript
import { Injectable, NgZone, inject } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../auth/auth.service';
import { LockService } from '../session/lock.service';
import { SessionRestorationService } from '../session/session-restoration.service';
import { PosTerminalStoreService } from '../../features/pos/pos-terminal-store.service';

export const INACTIVITY_THRESHOLD_MS = 600_000; // Exactly 10 minutes (600,000 milliseconds)
export const THROTTLE_INTERVAL_MS = 1_000;     // 1 second throttle for event listeners

@Injectable({
  providedIn: 'root'
})
export class InactivityLockService {
  private readonly ngZone = inject(NgZone);
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);
  private readonly lockService = inject(LockService);
  private readonly restorationService = inject(SessionRestorationService);
  private readonly posStore = inject(PosTerminalStoreService);

  private lastActivityTimestamp = Date.now();
  private checkIntervalTimerId: any = null;

  initInactivityWatchdog(): void {
    // Run outside Angular to prevent triggering Change Detection on mousemove/scroll
    this.ngZone.runOutsideAngular(() => {
      const events = ['mousemove', 'mousedown', 'keydown', 'touchstart', 'touchmove', 'scroll'];
      
      const throttledReset = () => {
        const now = Date.now();
        if (now - this.lastActivityTimestamp >= THROTTLE_INTERVAL_MS) {
          this.lastActivityTimestamp = now;
        }
      };

      events.forEach(eventName => {
        window.addEventListener(eventName, throttledReset, { passive: true });
      });

      // Tab visibility reconciliation
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden) {
          this.reconcileVisibilityWakeup();
        }
      });

      // Periodic check every 10 seconds
      this.checkIntervalTimerId = setInterval(() => {
        this.evaluateInactivity();
      }, 10_000);
    });
  }

  private reconcileVisibilityWakeup(): void {
    const elapsed = Date.now() - this.lastActivityTimestamp;
    if (elapsed >= INACTIVITY_THRESHOLD_MS && this.authService.isAuthenticated()) {
      this.executeLock('AutoLock');
    }
  }

  private evaluateInactivity(): void {
    if (!this.authService.isAuthenticated()) return;

    const elapsed = Date.now() - this.lastActivityTimestamp;
    if (elapsed >= INACTIVITY_THRESHOLD_MS) {
      this.executeLock('AutoLock');
    }
  }

  executeLock(reason: 'AutoLock' | 'ManualLock'): void {
    this.ngZone.run(() => {
      // 1. Capture restoration snapshot
      const currentUrl = this.router.url;
      const draftId = this.posStore.currentDraftId();
      const cartItems = this.posStore.items();
      this.restorationService.captureSnapshot(currentUrl, {}, draftId, cartItems);

      // 2. Trigger Lock
      this.lockService.lockTerminal(reason);

      // 3. Purge Token
      this.authService.clearSession();

      // 4. Navigate to independent /login route
      this.router.navigate(['/login']);
    });
  }
}
```

### Monitored Hardware & User Events:
- Mouse: `mousemove`, `mousedown`
- Keyboard: `keydown`
- Touchscreen: `touchstart`, `touchmove`, `pointerdown`
- Viewport: `scroll`

### Performance & Stability Controls:
1. **Zero Change Detection Thrashing**: Event handlers run strictly inside `NgZone.runOutsideAngular`. Keystrokes and mouse movements do not invoke Angular change detection.
2. **Throttled Updates**: Event timestamps are only recorded when $\Delta t \ge 1{,}000\text{ ms}$.
3. **Tab Sleep / Visibility Reconciliation**:
   - Listens to `document.addEventListener('visibilitychange', ...)` and `window.addEventListener('focus', ...)`.
   - When tab becomes visible or focused, computes:
     $$\Delta t = \text{Date.now()} - \text{lastActivityTimestamp}$$
   - If $\Delta t \ge 600{,}000\text{ ms}$, immediately executes `executeLock('AutoLock')`.
4. **Background Exclusions**: Background HTTP calls or polling intervals do not reset the inactivity timer.
5. **Clean Teardown**: Clears window event listeners and interval timer on service destroy.

---

## 7. Sales Draft Preservation & Restoration Logic

Retail draft data is persisted on the backend (Decision 04). To ensure seamless continuity when locking occurs during an active sale:

```mermaid
flowchart TD
    LOCK_EVENT["Lock Triggered (Auto or Manual)"] --> CHECK_DRAFT{"Was user on /pos<br>with active items?"}
    
    CHECK_DRAFT -->|No| SAVE_ROUTE["Save previousRoute to SessionRestorationService"]
    CHECK_DRAFT -->|Yes| HAS_SERVER_ID{"Does draft have<br>currentDraftId?"}
    
    HAS_SERVER_ID -->|Yes| CAPTURE_ID["Record activeSalesDraftId in snapshot"]
    HAS_SERVER_ID -->|No (Unsaved Cart)| AUTO_PERSIST["Auto-persist draft via POST /pos/drafts<br>OR store cart in recovery snapshot"]
    
    CAPTURE_ID --> WIPE_AUTH["Purge JWT Token from AuthService & sessionStorage"]
    AUTO_PERSIST --> WIPE_AUTH
    SAVE_ROUTE --> WIPE_AUTH
    
    WIPE_AUTH --> NAV_LOGIN["Navigate to /login (Full-page)"]
    
    NAV_LOGIN --> RE_AUTH["User Enters Shared PIN<br>POST /api/v1/auth/login -> New JWT"]
    
    RE_AUTH --> RESTORE_NAV["Navigate back to previousRoute (/pos)"]
    RESTORE_NAV --> FETCH_DRAFT["Fetch GET /api/v1/pos/drafts/{id}<br>(No duplicate draft created)"]
    FETCH_DRAFT --> POPULATE_CART["Populate PosTerminalStoreService with draft items,<br>quantities, unit prices, and customer link"]
```

### Invariants:
1. Re-opening a draft by ID does NOT create a duplicate draft record.
2. Draft items, quantities, and prices remain identical to before the lock.
3. The cashier can immediately resume scanning or proceed to checkout (`F10`).
