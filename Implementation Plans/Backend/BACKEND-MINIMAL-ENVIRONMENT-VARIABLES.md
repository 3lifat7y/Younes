# Minimal Production Environment Variables
## Younes Perfumes & Cosmetics POS Backend

This document defines the absolute minimum environment variables required to run the Backend in a secure Production environment. All non-sensitive configuration defaults (Serilog, CORS policies, JWT issuer/audience, rate limits, pagination) are encapsulated directly in `appsettings.json`.

---

### Section A — Required for Production (Steady-State)

For normal, secure Production operation, **exactly two (2)** environment variables are required:

| Exact Variable Name | Purpose | Safe Placeholder Example | Startup Fails if Missing? |
|---|---|---|:---:|
| `ConnectionStrings__DefaultConnection` | SQL Server connection string for the Production database. | `Server=tcp:sql.younes.com,1433;Database=YounesPosProd;User Id=pos_app;Password=YOUR_STRONG_DB_PASSWORD;TrustServerCertificate=False;Encrypt=True;` | **YES** |
| `Jwt__SecretKey` | Cryptographic secret key ($\ge 32$ chars) used for signing JWT bearer tokens and securely deriving the deterministic Cashier PIN blind-index HMAC pepper. | `YounesPerfumes_Production_Jwt_Secret_Key_2026_Min_32_Chars!` | **YES** |

> **Cryptographic Separation Note on PIN Pepper**:  
> The Cashier PIN blind lookup index derives its 256-bit HMAC pepper from `Jwt__SecretKey` using SHA-256 with domain separation (`"PosSystem_CashierPinPepper_Salt_{jwtSecret}"`). If you prefer an independently managed pepper for PIN hashing, you can optionally provide `Security__PinPepper` (see Section C).

---

### Section B — One-Time Setup (Initial Admin Provisioning)

When deploying to a brand-new database with zero user accounts, supply these **two temporary variables** during the first startup to bootstrap the initial Administrator account:

| Exact Variable Name | Purpose | Safe Placeholder Example | Lifecycle |
|---|---|---|---|
| `AdminProvisioning__Username` | Initial Admin username. (Alias: `SEED_ADMIN_USERNAME`) | `superadmin` | **Remove after first launch** |
| `AdminProvisioning__Password` | Initial Admin strong password. (Alias: `SEED_ADMIN_PASSWORD`) | `Admin@SecurePass2026!` | **Remove after first launch** |

#### Provisioning Rules:
1. **One-Time Only**: Once the initial Administrator is created, `ApplicationDbContextInitializer` detects existing accounts and permanently bypasses seeding on all subsequent startups.
2. **Safe to Remove**: Immediately remove these two variables from your hosting environment (Azure App Service, Docker, Kubernetes, etc.) after the first container/service launch. Existing administrator accounts will never be overwritten.
3. **No Passwords Logged**: Credentials are never printed to console or logs.

---

### Section C — Optional Integrations & Overrides

These variables are **optional**. Normal Production startup succeeds without them:

| Exact Variable Name | Purpose | Safe Placeholder Example | Default if Omitted |
|---|---|---|---|
| `Security__PinPepper` | Dedicated HMAC-SHA256 pepper for Cashier PIN blind indexing. | `Cashier_Pin_Dedicated_Hmac_Pepper_Key_2026!` | Derived deterministically from `Jwt__SecretKey` with domain separation. |
| `Database__ApplyMigrationsOnStartup` | Auto-apply EF Core migrations during container startup. | `false` | `false` in Production (database updates should typically run via CI/CD release pipeline). |
| `Cors__AllowedOrigins__0` | Production Frontend domain origin. | `https://pos.younes.com` | No external browser origins allowed if empty. |

---

### Section D — Final Minimal Setup (Copy-Ready)

For standard steady-state Production hosting, configure **only these two lines**:

```env
ConnectionStrings__DefaultConnection=Server=tcp:YOUR_SQL_SERVER,1433;Database=YounesPosProd;User Id=YOUR_DB_USER;Password=YOUR_DB_PASSWORD;Encrypt=True;TrustServerCertificate=False;
Jwt__SecretKey=YOUR_CRYPTOGRAPHICALLY_STRONG_SECRET_AT_LEAST_32_CHARACTERS_LONG_2026!
```
