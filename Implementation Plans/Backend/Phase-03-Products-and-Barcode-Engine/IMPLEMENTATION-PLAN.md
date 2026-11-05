# Phase 03 — Products & Barcode Generation Engine
`Implementation Plans/Backend/Phase-03-Products-and-Barcode-Engine/IMPLEMENTATION-PLAN.md`
**Store Business Identity**: Younes Perfumes & Cosmetics — يونس للعطور ومستحضرات التجميل
**Target Framework Baseline**: .NET 10 LTS (`net10.0`) | Entity Framework Core 10.0

## 1. Phase Overview
Phase 03 implements the core **Products** catalog and the decoupled **Code 128 Sequential Barcode Engine with Unified Master Reservation** for **Younes Perfumes & Cosmetics**. In strict compliance with the authoritative report and approved Decisions 01, 02, 03, 10, 11, and 12:
- Product creation is strictly isolated: captures basic commercial attributes and default reference pricing. It does **not** create inventory stock, does **not** create an `InventoryItem` record (Decision 11), and does **not** auto-generate barcodes.
- Barcode generation is an explicit action generating sequential numeric **Code 128** barcodes (starting at `100001`) backed by database sequence `BarcodeSequence` (Decisions 02 & 03).
- **Unified Master Reservation (Correction 2)**: Every barcode number ever generated or assigned is permanently registered in a dedicated **`BarcodeReservations`** table where `BarcodeNumber` is the Primary Key. Replacing a barcode moves its status in `BarcodeReservations` to `'Historical'` and archives it into `BarcodeHistories`. A barcode number can **never** be reassigned to any other product, eliminating cross-table reuse at the database constraint level.
- Barcode labels display strictly the product's **Selling Price** (Decision 01), Product Name, Barcode Image, and Barcode Number. Purchase Price and Supplier Name are strictly excluded.

---

## 2. Objectives
1. Implement Product catalog CRUD under **.NET 10 LTS** capturing strictly: Name, Supplier, Category, Default Purchase Price, and Selling Price.
2. Enforce the invariant that product creation does **not** accept or generate a barcode, and does **not** insert an inventory record.
3. Implement sequential numeric **Code 128 Barcode Generation** (`100001`, `100002`...) backed by database sequence `BarcodeSequence`.
4. Implement the **`BarcodeReservations` master registry** permanently locking every assigned barcode number against reassignment.
5. Record barcode replacements into `BarcodeHistories` with timestamps and user references.
6. Provide the exact 4-field **Barcode Label** payload displaying the product's **Selling Price**, strictly excluding Purchase Price and Supplier Name.
7. Provide a high-performance **Barcode Lookup API** returning product data upon scanner input for use across Purchases and POS.
8. Support multi-copy barcode printing payloads.

---

## 3. Scope

### Included Work
- Domain entities: `Product`, `BarcodeReservation`, `Barcode`, `BarcodeHistory`.
- Database sequence `BarcodeSequence` (starts at `100001`, increments by 1).
- Unified master reservation pipeline in EF Core 10 model configuration.
- Code 128 generator service (`IBarcodeService`) emitting standard 1D linear Base64 PNG streams.
- Replacement confirmation workflow and permanent reservation enforcement.
- Barcode label DTO containing strictly: Product Name, Selling Price, Barcode Image, and Barcode Number.
- Barcode lookup endpoint (`/api/v1/barcodes/lookup/{barcodeNumber}`).
- Product management endpoints (List, Search, GetById, Update, Delete).
- Database migration: `20261105_AddProductsAndBarcodes`.

### Excluded Work
- Displaying Purchase Price on barcode label (strictly prohibited by Decision 01).
- QR Code generation or non-Code-128 symbologies (Decision 02).
- Automatic barcode generation at product creation time.
- Inventory record creation upon product insertion (deferred to Phase 05 / first confirmed purchase receiving).

### Modules Affected
- **Products (المنتجات)** (Section 3 of Requirements Report).
- Barcode engine utilized across Purchases (Phase 04) and Home POS (Phase 07).

---

## 4. Prerequisites and Dependencies
- **Required Completed Phases**: Phase 02 (Suppliers & Categories).
- **External Dependencies**: ZXing.Net / SkiaSharp for Code 128 rendering under `net10.0`.

---

## 5. Technical Analysis & Architectural Decisions

### Unified Barcode Reservation Architecture (Decisions 02, 03, 10 + Correction 2)
```mermaid
sequenceDiagram
    actor Admin as Store Manager
    participant API as Products API
    participant Handler as BarcodeHandler
    participant DB as SQL Server (Sequence & Master Reservation)

    Admin->>API: POST /api/v1/products/{id}/barcode
    alt Product already has a barcode
        Handler->>DB: Query Barcodes table
        DB-->>Handler: Existing Barcode Found (e.g. 100001)
        Handler-->>API: Return existing barcode (No replacement)
    else Product has no barcode
        Handler->>DB: SELECT NEXT VALUE FOR BarcodeSequence
        DB-->>Handler: 100002
        Handler->>DB: INSERT INTO BarcodeReservations (BarcodeNumber: '100002', ProductId, Status: 'Active')
        Handler->>DB: INSERT INTO Barcodes (ProductId, BarcodeNumber: '100002', Format: 'CODE_128')
        DB-->>Handler: Committed
        Handler-->>API: Return 200 OK (Barcode: 100002)
    end

    opt Explicit Barcode Replacement
        Admin->>API: POST /api/v1/products/{id}/barcode (ConfirmReplacement=true, Reason="Damaged sticker")
        Handler->>DB: SELECT NEXT VALUE FOR BarcodeSequence -> 100003
        Handler->>DB: UPDATE BarcodeReservations SET Status = 'Historical' WHERE BarcodeNumber = '100002'
        Handler->>DB: INSERT INTO BarcodeReservations (BarcodeNumber: '100003', ProductId, Status: 'Active')
        Handler->>DB: INSERT INTO BarcodeHistories (ProductId, OldBarcodeNumber: '100002', NewBarcodeNumber: '100003', Reason)
        Handler->>DB: UPDATE Barcodes SET BarcodeNumber = '100003' WHERE ProductId = {id}
        DB-->>Handler: Committed
        Handler-->>API: Return 200 OK (New Barcode: 100003)
    end
```

- **Unified Master Constraint**: `BarcodeReservations.BarcodeNumber` is the Primary Key. Because every barcode ever assigned (active or historical) resides permanently in `BarcodeReservations`, any attempt to insert or assign an existing number to another product violates the primary key / foreign key constraint, making cross-table reuse physically impossible at the database engine level.

---

## 6. Database Changes

### Entities Involved
- `Products`
- `BarcodeReservations`
- `Barcodes`
- `BarcodeHistories`
- `BarcodeSequence` (Database Sequence)

### Entity Schema: `BarcodeReservations` (Correction 2)
| Column | Type | Constraints | Default | Description |
| :--- | :--- | :--- | :--- | :--- |
| `BarcodeNumber` | `VARCHAR(50)` | PK (Clustered) | — | Globally reserved barcode string |
| `ProductId` | `INT` | NOT NULL, FK to `Products(Id)` | — | Product to which code was assigned |
| `Status` | `VARCHAR(20)` | NOT NULL | `'Active'` | `'Active'`, `'Historical'` |
| `ReservedAtUtc` | `DATETIME2(7)` | NOT NULL | `GETUTCDATE()` | Reservation timestamp |
| `CreatedByUserId` | `INT` | NOT NULL, FK to `AppUsers(Id)` | — | User who generated reservation |

### Entity Schema: `Barcodes`
| Column | Type | Constraints | Default | Description |
| :--- | :--- | :--- | :--- | :--- |
| `Id` | `INT` | PK, Identity(1,1) | — | Primary Key |
| `ProductId` | `INT` | NOT NULL, FK to `Products(Id)`, Unique | — | 1-to-1 with Product |
| `BarcodeNumber` | `VARCHAR(50)` | NOT NULL, Unique, FK to `BarcodeReservations(BarcodeNumber)` | — | Active sequential barcode (Decision 03) |
| `BarcodeFormat` | `VARCHAR(20)` | NOT NULL | `'CODE_128'`| Code 128 symbology (Decision 02) |
| `GeneratedAtUtc`| `DATETIME2(7)` | NOT NULL | `GETUTCDATE()` | Generation timestamp |
| `LastModifiedAtUtc`| `DATETIME2(7)`| NULL | NULL | Last modification timestamp |

### Entity Schema: `BarcodeHistories`
| Column | Type | Constraints | Default | Description |
| :--- | :--- | :--- | :--- | :--- |
| `Id` | `INT` | PK, Identity(1,1) | — | Primary Key |
| `ProductId` | `INT` | NOT NULL, FK to `Products(Id)` | — | Product association |
| `OldBarcodeNumber` | `VARCHAR(50)`| NOT NULL, FK to `BarcodeReservations(BarcodeNumber)` | — | Permanently reserved old barcode |
| `NewBarcodeNumber` | `VARCHAR(50)`| NOT NULL | — | Newly assigned barcode |
| `Reason` | `NVARCHAR(250)`| NULL | NULL | User-provided replacement reason |
| `ReplacedAtUtc` | `DATETIME2(7)` | NOT NULL | `GETUTCDATE()` | Replacement timestamp |
| `ReplacedByUserId` | `INT` | NOT NULL, FK to `AppUsers(Id)` | — | User who authorized replacement |

### Indexes
- `PK_BarcodeReservations` (Clustered PK on `BarcodeNumber`).
- `UX_Barcodes_ProductId` (Unique non-clustered).
- `UX_Barcodes_BarcodeNumber` (Unique non-clustered).
- `IX_BarcodeHistories_ProductId` (Non-clustered).

---

## 7. Business Logic

### Confirmed Business Rules
1. **Creation Invariants (Decision 11)**:
   - Captures Name, SupplierId, CategoryId, DefaultPurchasePrice, SellingPrice.
   - Rejects payloads containing quantity or manual barcode.
   - Does **NOT** insert an `InventoryItems` record upon product creation.
2. **Barcode Generation & Symbology (Decisions 02 & 03)**:
   - Symbology is strictly **Code 128**.
   - Numbers generated sequentially from `BarcodeSequence` (`100001`, `100002`...).
   - Calling generate on a product with an active barcode returns the active barcode.
3. **Unified Master Reservation & No Reuse (Decision 10 + Correction 2)**:
   - Every generated code is inserted into `BarcodeReservations`.
   - Barcode replacement requires explicit user confirmation (`confirmReplacement = true`).
   - Old barcode is marked `'Historical'` in `BarcodeReservations` and archived in `BarcodeHistories`.
   - Historical codes cannot be assigned or reused on any other product.
4. **Barcode Label Composition (Decision 01)**:
   - Label contains strictly 4 fields: Product Name, **Selling Price** (`Products.SellingPrice`), Barcode Image, and Barcode Number below image.
   - Purchase Price and Supplier Name are strictly excluded.

---

## 8. API Design

### 8.1 Create Product (REQ-PRD-01)
- **Route**: `POST /api/v1/products`
- **Request Body**:
  ```json
  {
    "name": "Oud Royal EDP 100ml",
    "supplierId": 2,
    "categoryId": 1,
    "defaultPurchasePrice": 250.00,
    "sellingPrice": 450.00
  }
  ```

### 8.2 Generate / Replace Barcode (Decisions 02, 03, 10 + Correction 2)
- **Route**: `POST /api/v1/products/{id}/barcode`
- **Request Body**:
  ```json
  {
    "confirmReplacement": false,
    "replacementReason": null
  }
  ```
- **Response 200 OK**:
  ```json
  {
    "productId": 105,
    "barcodeNumber": "100001",
    "barcodeFormat": "CODE_128",
    "barcodeImageBase64": "data:image/png;base64,...",
    "isNewlyAssigned": true
  }
  ```

### 8.3 Barcode Label Payload (Decision 01)
- **Route**: `GET /api/v1/products/{id}/barcode/label`
- **Response 200 OK**:
  ```json
  {
    "productName": "Oud Royal EDP 100ml",
    "sellingPrice": 450.00,
    "barcodeImageBase64": "data:image/png;base64,...",
    "barcodeNumber": "100001"
  }
  ```
  *(Note: Selling Price strictly displayed. No purchase price, no supplier name).*

---

## 9. Implementation Tasks and Subtasks
- `TASK-03-01`: Implement `Product`, `BarcodeReservation`, `Barcode`, and `BarcodeHistory` domain entities under `net10.0`.
- `TASK-03-02`: Configure `BarcodeSequence` and `PK_BarcodeReservations` in EF Core 10 model builder.
- `TASK-03-03`: Code 128 linear barcode generation service (`IBarcodeService`).
- `TASK-03-04`: Sequential barcode generation handler with unified reservation check and replacement confirmation.
- `TASK-03-05`: Permanent reservation audit logging into `BarcodeReservations` and `BarcodeHistories`.
- `TASK-03-06`: Barcode label payload formatter with **Selling Price**.
- `TASK-03-07`: High-performance Barcode scanner lookup endpoint.

---

## 10. Validation and Error Handling
- Barcode replacement without confirmation flag $\to$ Returns existing barcode.
- Attempting to reuse or assign a reserved/historical barcode $\to$ `409 Conflict` ("Barcode number is permanently reserved and cannot be reassigned.").
- Lookup non-existent barcode $\to$ `404 Not Found`.

---

## 11. Security Considerations
- Barcode replacement restricted to Manager/Admin role.
- Audit logging captures user ID.

---

## 12. Testing Strategy
- Unit tests: Code 128 formatting, sequence incrementing.
- Integration tests: Selling Price on label, sequential number uniqueness, cross-table historical number reuse rejection via `BarcodeReservations`.

---

## 13. Acceptance Criteria
1. Products created without quantity or barcode. No inventory record created.
2. Barcode symbology is Code 128; numbers generate sequentially (`100001`...).
3. Every generated barcode is registered in `BarcodeReservations`.
4. Barcode label strictly contains Product Name, Selling Price, Image, and Number.
5. Historical barcode numbers can never be reassigned to another product.

---

## 14. Definition of Done
Phase 03 is complete when product cataloging, sequential Code 128 barcode generation, label retrieval with Selling Price, and unified master reservation pass all integration tests.

---

## 15. Next Phase Handoff
Phase 03 provides the product entities and barcode lookup engine required by **Phase 04: Purchases & Goods Receiving Workflow**.
