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

### Section B — One-Time Setup (Initial Admin Provisioning & Shared PIN)

When deploying to a brand-new database or bootstrapping the administrator credentials, supply these variables during startup to provision the primary Admin account and credentials:

| Exact Variable Name | Purpose | Safe Placeholder Example | Default if Omitted |
|---|---|---|---|
| `ADMIN_PHONE_NUMBER` | Initial Admin login phone number. (Aliases: `ADMIN_INITIAL_PHONE`, `AdminProvisioning__PhoneNumber`) | `01004799796` | `01004799796` |
| `ADMIN_PASSWORD` | Initial Admin login password. (Aliases: `ADMIN_INITIAL_PASSWORD`, `AdminProvisioning__Password`) | `123456` | `123456` |
| `ADMIN_RESET_PASSWORD_ON_STARTUP` | Force reset the Admin password to the configured value on startup. (Alias: `AdminProvisioning__ResetOnStartup`) | `false` | `false` |
| `ADMIN_RESET_PHONE_ON_STARTUP` | Force reset the Admin phone number to the configured value on startup. | `false` | `false` |
| `SYSTEM_PIN` | Legacy shared POS System PIN (6–8 numeric digits). (Alias: `DEFAULT_SYSTEM_PIN`) | `123456` | `123456` |

#### Provisioning Rules:
1. **Initial Admin Identity**: The primary Admin is provisioned with phone number `01004799796` and role `Admin`.
2. **Password Security**: Password is automatically hashed using PBKDF2 with SHA-256 (100,000 iterations and random salt). Plaintext passwords are never stored or logged.
3. **Password Synchronization**: In Development, if the existing admin password in the database does not match the configured value, it is automatically synchronized to `123456`. In Production, setting `ADMIN_RESET_PASSWORD_ON_STARTUP=true` forces an update if credentials need to be recovered.
4. **Changing Password**: The Admin can change their password at any time via the user profile or settings dialog.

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
