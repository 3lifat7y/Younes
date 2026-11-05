# MASTER BACKEND FIX & CASHIER PIN AUTHENTICATION IMPLEMENTATION PLAN
## Younes Perfumes & Cosmetics POS System

**Date:** November 5, 2026  
**Author:** Senior .NET Backend Engineer & Software Architect  
**Scope:** BACKEND ONLY (No Frontend files will be modified)

---

## 1. CONSOLIDATED ISSUE LIST & ROOT CAUSE ANALYSIS

| Issue ID | Description | Severity | Location | Root Cause | Required Correction | Regression Tests |
|---|---|---|---|---|---|---|
| **ISSUE-01** | Sale Transaction Atomicity | **Critical** | `CompleteSaleCommandHandler.cs`, `InventoryService.cs` | `InventoryService.DeductStockAtomicAsync` commits its own transaction; subsequent invoice save in `CompleteSaleCommandHandler` is outside that transaction. | Use a single coordinated transaction at the handler level. `InventoryService` checks `_context.Database.CurrentTransaction` and participates rather than creating an independent transaction. | Fault injection test: simulate failure in payment persistence and verify inventory deduction is rolled back. |
| **ISSUE-02** | EF Core Global Query Filter Warnings | **Medium** | Configurations: `Barcode`, `BarcodeHistory`, `InventoryItem`, `PurchaseInvoiceItem`, `SalesInvoiceItem`, `BarcodeReservation`, `CustomerBalanceAdjustment`, `SalePayment` | Child entities have required inner join navigations to soft-deletable parents (`Product`, `AppUser`). | Configure navigations with `.IsRequired(false)` on the relationship where appropriate so EF Core uses `LEFT JOIN`, preventing child financial and audit records from disappearing if parent is soft-deleted. | Query filter tests verifying invoice items and payments remain retrievable when parent is soft-deleted. |
| **ISSUE-03** | Default Credentials in Production | **Medium** | `ApplicationDbContextInitializer.cs` | Predictable default accounts (`admin:Admin@123456`, `cashier1:Cashier@123456`) could be seeded in Production. | In Production, do NOT seed default credentials. Require initial admin credentials to be supplied via secure configuration or CLI; only seed in Development/Test. Never log passwords. | Seeding tests verifying Production mode refuses default accounts. |
| **ISSUE-04** | Receipt Contract Conformity | **Medium** | `SimpleSalesReceiptDto.cs`, `GetSimpleReceiptQuery.cs` | Audit noted potential ambiguity around cashier/customer fields. | Verify and enforce strictly 9 approved fields: Store Name, Invoice Number, Cairo Date/Time, Products, Quantities, Unit Selling Prices, Total Amount, Paid Amount, Remaining Amount. Remove any unapproved fields. | Receipt unit and integration tests checking exact JSON payload structure. |
| **ISSUE-05** | Production Configuration Hardening | **Medium** | `Program.cs`, `DependencyInjection.cs`, `launchSettings.json` | Fallback dev JWT key could be used in Production; Swagger might be exposed; launch profile lacked `launchUrl`. | Fail startup if Production JWT key is default or missing. Reject insecure secrets. Ensure Swagger is strictly Development only. Set `launchBrowser: true`, `launchUrl: "swagger"` in `launchSettings.json`. | Config validation unit tests. |
| **ISSUE-06** | Migration Startup Execution Strategy | **Medium** | `ApplicationDbContextInitializer.cs`, `Program.cs` | Auto-migrating on Production startup requires elevated DDL privileges for API runtime user. | Make startup migration configurable via `Database:ApplyMigrationsOnStartup` (default true in Dev, false in Prod). Document migration bundle strategy for Production. | Startup tests verifying migration flag behavior. |
| **ISSUE-07** | Cashier PIN Authentication | **Feature** | `AppUser.cs`, `AuthController.cs`, `SettingsController.cs`, `AppUserConfiguration.cs` | System currently only supports username/password login; Cashier PIN login is missing. | Add `PinHash`, `FailedPinAttempts`, `PinLockoutEndUtc` to `AppUser`. Implement `POST /api/v1/auth/cashier-pin` and `PUT /api/v1/settings/cashier-pin`. Enforce `^[0-9]{6,8}$`, PBKDF2 hashing, rate limiting / lockout. | PIN validation, lockout, authentication, and change PIN unit & integration tests. |
| **ISSUE-08** | Real SQL Server Concurrency Testing | **Medium** | New test project / integration suite | Tests currently run only on EF Core `InMemoryDatabase`. | Add SQL Server integration test suite testing real transactions, conditional SQL update, and the 10 concurrent sales on 3 units concurrency scenario (expecting 3 successes, 7 rejections, stock = 0). | 10-thread concurrency test against real SQL Server. |

---

## 2. STEP-BY-STEP IMPLEMENTATION PHASES

### Phase 1: Domain & Application Model Updates
1. **Domain: `AppUser` Entity**:
   - Add properties: `PinHash` (string?), `FailedPinAttempts` (int), `PinLockoutEndUtc` (DateTime?).
   - Add domain methods: `SetPin(string pinHash)`, `RecordFailedPinAttempt(int maxAttempts, TimeSpan lockoutDuration, DateTime now)`, `ResetPinLockout()`.
   - Update `AppUserConfiguration.cs` with column limits and indexes.
2. **Application: Interfaces & Contracts**:
   - Update `IApplicationDbContext` to expose transaction coordination (e.g. `BeginTransactionAsync`).
   - Add Cashier PIN commands, validators, and DTOs:
     - `CashierPinLoginCommand`: Request with `Pin`, validated by regex `^[0-9]{6,8}$`.
     - `ChangeCashierPinCommand`: Request with `CurrentPin`, `NewPin`.
     - `AdminResetCashierPinCommand`: Request with `UserId`, `NewPin`.

### Phase 2: Transaction Atomicity Fix
1. **`InventoryService.cs`**:
   - Check `_context.Database.CurrentTransaction`. If an ambient transaction exists, participate in it; do not call `BeginTransactionAsync` or `CommitAsync` independently.
   - If no transaction exists, create and commit an internal one as before.
2. **`CompleteSaleCommandHandler.cs`**:
   - Begin a transaction on `_context` at the beginning of the handler.
   - Execute stock deduction, invoice completion, and payment additions.
   - Call `SaveChangesAsync()`.
   - Commit transaction.
   - On exception, roll back and rethrow.
3. **Add Fault Injection Test**:
   - Verify that when `SaveChangesAsync` fails after `DeductStockAtomicAsync`, the stock deduction is completely rolled back.

### Phase 3: EF Core Navigation & Query Filter Warning Fix
1. Inspect the 8 relationships:
   - Configure `.IsRequired(false)` on navigations to soft-deletable entities where the relationship semantics in EF Core represent a child audit record whose parent could be soft-deleted.
   - Retain non-nullable foreign key constraints in database (`ProductId int not null`, `UserId int not null`) to enforce referential integrity.
   - Verify that EF Core tooling warning count drops to 0.

### Phase 4: Production Configuration, Security & Startup Hardening
1. **`ApplicationDbContextInitializer.cs`**:
   - Check `IHostEnvironment`. If Production, check for `SEED_ADMIN_USERNAME` and `SEED_ADMIN_PASSWORD` (or `AdminProvisioning` config). If not provided, do not seed default accounts.
   - Never log passwords.
   - Migration execution governed by `Database:ApplyMigrationsOnStartup`.
2. **`DependencyInjection.cs` & `Program.cs`**:
   - If Production: reject default fallback JWT secret key. Fail startup if key is missing or shorter than 32 characters.
   - Ensure Swagger is only enabled in `builder.Environment.IsDevelopment()`.
   - Update `launchSettings.json` with `launchBrowser: true`, `launchUrl: "swagger"`.

### Phase 5: Receipt DTO & Contract Verification
1. Verify `SimpleSalesReceiptDto` contains strictly the 9 approved fields:
   - Store Name, Invoice Number, Cairo Date/Time, Products, Quantities, Unit Selling Prices, Total Amount, Paid Amount, Remaining Amount.
   - Ensure Cairo time conversion is applied.

### Phase 6: Cashier PIN Authentication Endpoints
1. Implement `POST /api/v1/auth/cashier-pin` in `AuthController.cs`.
2. Implement `PUT /api/v1/settings/cashier-pin` in `SettingsController.cs`.
3. Implement `PUT /api/v1/users/{id}/pin` in `UsersController.cs` (Admin only).
4. Register `SettingsController` and configure Swagger documentation.

### Phase 7: Database Migration
1. Add EF Core migration for `AppUser` PIN fields: `AddCashierPinAuthentication`.
2. Verify migration script generates clean SQL columns on `AppUsers`: `PinHash nvarchar(255) NULL`, `FailedPinAttempts int NOT NULL DEFAULT 0`, `PinLockoutEndUtc datetime2 NULL`.

### Phase 8: Comprehensive Testing & Concurrency Verification
1. Unit tests for Cashier PIN validation, hashing, lockout logic, and receipt formatting.
2. Integration tests for PIN login, PIN change, lockout after failed attempts, and invalidation.
3. Transaction atomicity tests and fault injection tests.
4. Dedicated SQL Server integration tests targeting local SQL Server (`MSSQLSERVER` / `LocalDB`):
   - 10 concurrent sales requesting 1 unit each against initial stock of 3 units.
   - Verifying exactly 3 sales succeed, 7 sales fail, final stock = 0, no negative inventory, no partial invoices.

### Phase 9: Final Verification & Zero Frontend Mutation Check
1. Build solution with `TreatWarningsAsErrors=true`.
2. Run full test suite across all projects.
3. Verify `git status` / file timestamps prove zero modifications to any Frontend files.
