# Architectural Decision Record: Shared System PIN Authentication
## Younes Perfumes & Cosmetics POS Backend

**Date:** 2026-11-05  
**Status:** Approved & Implemented  
**Scope:** Backend Authentication, Authorization, Domain Models, Persistence, and API Contracts  

---

## 1. Context and Problem Statement

Previously, the POS backend was configured with a multi-role model distinguishing between `Admin` and `Cashier` user accounts, with per-user passwords and experimental per-user PIN lookup hashes (`PinLookupHash`).

In actual perfume and cosmetics store operations at Younes Perfumes:
- All cashier staff, managers, and store operators operate the physical POS counter using a shared physical terminal.
- There are no separate cashier accounts, individual usernames, or personal PINs.
- Having to select or type different user identities introduces operational friction and unnecessary account administration overhead.
- All store staff using the POS require identical operational permissions to perform sales, drafts, lookups, inventory intakes, and cancellations.

## 2. Mandatory Business Decisions

The following mandatory business decisions were approved and codified into the architecture:

1. **Single Role**: The system has only one role: `Admin`. The `Cashier` role is permanently removed.
2. **Exactly ONE Shared PIN**: There is exactly one shared PIN for the entire POS application.
3. **Identical Credentials**: All people using the POS enter the same shared PIN.
4. **No Individual Accounts**: There are no individual user accounts.
5. **No Individual PINs**: Per-user PINs and per-user lookup indexes are eliminated.
6. **Equal Permissions**: All authenticated users have identical permissions.
7. **Single PIN Login Screen**: The login experience consists solely of entering the shared PIN.
8. **Settings PIN Update**: The shared PIN can be updated atomically from the Settings page.
9. **No Admin/Cashier Distinction**: All business operations are authorized for all authenticated sessions.
10. **System-Wide Access**: The shared PIN authenticates access to the entire POS system.
11. **System Identity**: `Admin` is the single system role, representing the system operator rather than a personal user account.

---

## 3. Implemented Architecture

### 3.1 Domain Model
- **`Roles.cs`**:
  Contains only `Admin = "Admin"`. `Roles.All = [Admin]`. `Cashier` is completely removed.
- **`SystemAuthSetting.cs`**:
  A singleton domain entity (`Id = 1`) inheriting from `AuditableEntity<int>, IAggregateRoot` that stores:
  - `PinHash` (string, max 500 chars)
  - `PinLastChangedAtUtc` (DateTime?)
  - `SetPinHash(string pinHash, DateTime? pinLastChangedAtUtc = null)`
- **`AppUser.cs`**:
  Retains the default system user identity (`system`, role: `Admin`) for referential integrity across audit columns (`CreatedByUserId`, `CashierUserId`, `AdjustedByUserId`, `CollectedByUserId`). Per-user PIN fields (`PinHash`, `PinLookupHash`, `FailedPinAttempts`, `PinLockoutEndUtc`) and lockout logic were completely removed.

### 3.2 Cryptographic Security & Hashing
- **PIN Hashing**: Uses PBKDF2 (SHA-256) with 100,000 iterations and cryptographically random salt via `IPasswordHasher`.
- **Constant-Time Verification**: Uses `CryptographicOperations.FixedTimeEquals` to protect against timing attacks.
- **No Plain SHA-256**: No raw or un-salted hashes are used.
- **Pepper Removal**: Deterministic blind-indexing HMAC pepper (`IPinSecurityService` / `PinSecurityService`) was retired as per-user lookup indexing is obsolete.

### 3.3 Rate Limiting & Brute-Force Protection
- Instead of account-level lockout that could lock out the entire physical store if one client misbehaves, brute-force mitigation is handled via ASP.NET Core `AddRateLimiter` (`"AuthRateLimit"`):
  - Partitioned strictly by client IP address (`RemoteIpAddress`).
  - Limits invalid attempts per client window without impacting other POS counters or terminals.

### 3.4 API Endpoints
- **`POST /api/v1/auth/login`**:
  Primary login endpoint accepting `{ "pin": "..." }`. Validates against `SystemAuthSettings.PinHash` using PBKDF2, issuing a JWT bearer token with claims `sub: "1"`, `name: "System"`, `role: "Admin"`.
- **`POST /api/v1/auth/cashier-pin`**:
  Backward-compatible route alias accepting the exact same `{ "pin": "..." }` model.
- **`PUT /api/v1/settings/pin`**:
  Settings endpoint requiring `[Authorize]`. Accepts `{ "newPin": "...", "currentPin": "..." }` (where `currentPin` is optional). Validates 6–8 numeric digits (`^[0-9]{6,8}$`), verifies current PIN if provided, securely hashes the new PIN, updates `SystemAuthSettings` atomically, and immediately invalidates the previous PIN.
- **`PUT /api/v1/settings/cashier-pin`**:
  Backward-compatible route alias for updating the shared PIN.
- **Obsolete Endpoints Removed**:
  `PUT /api/v1/settings/cashier-pin/{userId}` (`AdminResetCashierPin`) has been permanently deleted.

### 3.5 Database Migration
Migration `20261105134518_AddSharedSystemPinAuthentication` was scaffolded and applied:
- Drops index `UX_AppUsers_PinLookupHash_Active` on `AppUsers`.
- Drops columns `FailedPinAttempts`, `PinHash`, `PinLockoutEndUtc`, `PinLookupHash` from `AppUsers`.
- Sets default value of `AppUsers.Role` to `"Admin"`.
- Creates table `SystemAuthSettings` with primary key `Id` (value generated never).

---

## 4. Verification & Test Certification

All automated test suites were updated and certified:

| Test Project | Passed | Failed | Skipped | Status |
|---|:---:|:---:|:---:|:---:|
| `PosSystem.UnitTests` | 169 | 0 | 0 | **PASS** |
| `PosSystem.IntegrationTests` | 89 | 0 | 0 | **PASS** |
| `PosSystem.SqlServerTests` | 8 | 0 | 0 | **PASS** |
| **Total** | **266** | **0** | **0** | **100% PASS** |

- Verified PIN format validation (strictly 6–8 numeric digits).
- Verified atomic PIN replacement and instant invalidation of previous PIN.
- Verified rate limiting and IP partition isolation.
- Verified end-to-end POS workflow (sales drafts, invoice completion, payment collection, receipts, purchases, Cairo local timezone) with system token.
