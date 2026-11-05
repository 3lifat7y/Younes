# Minimal Production Environment Variables
## Younes Perfumes & Cosmetics POS Backend

This document defines the absolute minimum environment variables required to run the Backend in a secure Production environment. All non-sensitive configuration defaults (Serilog, CORS policies, JWT issuer/audience, rate limits, pagination) are encapsulated directly in `appsettings.json`.

---

### Section A — Required for Production (Steady-State)

For normal, secure Production operation, **exactly two (2)** environment variables are required:

| Exact Variable Name | Purpose | Safe Placeholder Example | Startup Fails if Missing? |
|---|---|---|:---:|
| `ConnectionStrings__DefaultConnection` | SQL Server connection string for the Production database. | `Server=tcp:sql.younes.com,1433;Database=YounesPosProd;User Id=pos_app;Password=YOUR_STRONG_DB_PASSWORD;TrustServerCertificate=False;Encrypt=True;` | **YES** |
| `Jwt__SecretKey` | Cryptographic secret key ($\ge 32$ chars) used for signing JWT bearer tokens issued upon PIN authentication. | `YounesPerfumes_Production_Jwt_Secret_Key_2026_Min_32_Chars!` | **YES** |

> **Shared System PIN Authentication Model**:  
> The POS application authenticates via a single shared System PIN stored securely in the `SystemAuthSettings` table with PBKDF2 (SHA-256, 100,000 iterations, random salt). Every authenticated session receives the single role `Admin`. No individual user accounts, per-user PINs, or HMAC pepper keys are required.

---

### Section B — One-Time Setup (Initial Shared PIN & Admin Provisioning)

When deploying to a brand-new database, supply these temporary variables during the first startup to bootstrap the shared System PIN and the system user identity:

| Exact Variable Name | Purpose | Safe Placeholder Example | Lifecycle |
|---|---|---|---|
| `SYSTEM_PIN` | Initial shared POS System PIN (6–8 numeric digits). (Alias: `DEFAULT_SYSTEM_PIN`) | `849201` | **Remove after first launch** |
| `AdminProvisioning__Username` | Initial system administrator username. (Alias: `SEED_ADMIN_USERNAME`, default: `admin`) | `admin` | **Remove after first launch** |
| `AdminProvisioning__Password` | Initial system administrator password. (Alias: `SEED_ADMIN_PASSWORD`) | `Admin@SecurePass2026!` | **Remove after first launch** |

#### Provisioning Rules:
1. **One-Time Only**: Once the initial System PIN is created in `SystemAuthSettings`, `ApplicationDbContextInitializer` detects existing configuration and bypasses provisioning on all subsequent startups.
2. **Safe to Remove**: Immediately remove `SYSTEM_PIN` from your hosting environment (Azure App Service, Docker, Kubernetes, etc.) after the first container/service launch.
3. **No Passwords or PINs Logged**: Secrets are never printed to console or logs.
4. **Changing the PIN**: The shared System PIN can subsequently be changed at any time by authenticated users via the Settings page (`PUT /api/v1/settings/pin`).

---

### Section C — Optional Integrations & Overrides

These variables are **optional**. Normal Production startup succeeds without them:

| Exact Variable Name | Purpose | Safe Placeholder Example | Default if Omitted |
|---|---|---|---|
| `Database__ApplyMigrationsOnStartup` | Auto-apply EF Core migrations during container startup. | `false` | `false` in Production (database updates should typically run via CI/CD release pipeline). |
| `Cors__AllowedOrigins__0` | Production Frontend domain origin. | `https://pos.younes.com` | No external browser origins allowed if empty. |

---

### Section D — Final Minimal Setup (Copy-Ready)

For standard steady-state Production hosting, configure **only these two lines**:

```env
ConnectionStrings__DefaultConnection=Server=tcp:YOUR_SQL_SERVER,1433;Database=YounesPosProd;User Id=YOUR_DB_USER;Password=YOUR_DB_PASSWORD;Encrypt=True;TrustServerCertificate=False;
Jwt__SecretKey=YOUR_CRYPTOGRAPHICALLY_STRONG_SECRET_AT_LEAST_32_CHARACTERS_LONG_2026!
```
