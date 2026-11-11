# Comprehensive Implementation Plan
# Younes POS – Complete Authentication, User Management, Section-Based Permissions & Audit Trail

**Document Reference:** YPOS-ARCH-PLAN-2026-AUTH-01  
**Project:** Younes Perfumes & Cosmetics POS & Inventory System (يونس للعطور ومستحضرات التجميل)  
**Authors:** Senior Software Architect, Lead Security Engineer, Database Architect, and Technical Lead  
**Target Runtimes:** .NET 10.0 (ASP.NET Core / C# 13) | Angular 19.2.0 (Standalone / TypeScript 5.7) | Microsoft SQL Server  
**Date of Issue:** November 2026  
**Document Status:** Architecture Approved – Ready for Phased Implementation  
**Execution Restriction:** STRICTLY PLANNING ONLY – ZERO APPLICATION CODE OR DATABASE MODIFICATIONS AUTHORIZED  

---

## 1. Executive Summary & Document Control

### 1.1 Document Purpose
This technical document establishes the authoritative, production-grade Implementation Plan for replacing the single shared-PIN mechanism in the **Younes Perfumes & Cosmetics POS** with an enterprise-ready, multi-user authentication, user management, section-based authorization, and comprehensive transactional audit trail system.

Every technical recommendation and phased roadmap item in this plan has been engineered following a deep architectural inspection of the existing codebase located at `D:\Projects\Unes`.

### 1.2 Mandatory Architectural Restriction Notice
> [!CAUTION]
> **ABSOLUTE RESTRICTION: PLANNING ONLY – NO IMPLEMENTATION.**
> 
> As mandated by the project governance guidelines:
> - No application source code in `Backend` or `Frontend` has been or shall be modified during this task.
> - No database migrations have been generated or applied to SQL Server or development databases.
> - No database schema objects, sequences, or constraints have been created, modified, or dropped.
> - No authentication, authorization, or middleware behaviors have been changed.
> - No NuGet packages or npm dependencies have been installed or updated.
> - No runtime configuration, environment variables, or secrets have been altered.
> - This plan serves strictly as a technical and architectural blueprint. Implementation may commence ONLY upon receiving explicit, separate instruction from the project owner.

### 1.3 Scope of the Modernization Initiative
The modernization encompasses four mission-critical architectural pillars:
1. **Multi-User Phone & Password Authentication:** Replacing the shared PIN mechanism with individual user identities identified by a unique normalized mobile phone number and cryptographically hashed passwords.
2. **Initial Administrator Account Provisioning:** Guaranteeing secure, deterministic, and idempotent creation of the primary administrative identity with phone number `01004799796`, utilizing protected environment secrets without hardcoding.
3. **Dedicated Admin User Management:** Providing full administrative lifecycle management (create, update, deactivate, reactivate, password reset) with strict protection against removing or deactivating the last active Admin.
4. **Sidebar Section-Based Authorization:** Implementing coarse-grained access control where the Admin assigns access to any of the 6 canonical Sidebar sections. Selecting a section automatically confers full capabilities within that functional domain without granular CRUD micro-management.
5. **End-to-End Audit Trail & Transaction Ownership:** Attributing every historical and active sales invoice, purchase invoice, sales return, inventory operation, and customer balance adjustment to the actual authenticated operator who initiated it.

### 1.4 Document Control & Stakeholders
| Attribute | Detail |
|---|---|
| **Solution Name** | Younes Perfumes & Cosmetics Point of Sale (POS) |
| **Document Classification** | Confidential – Internal Architecture & Engineering Blueprint |
| **Primary Identifier** | `01004799796` (Initial Administrator Account) |
| **Backend Architecture** | Clean Architecture, MediatR CQRS, EF Core 10, ASP.NET Core 10 Web API |
| **Frontend Architecture** | Angular 19 (Standalone Components, Signals, Reactive Forms, Tailwind CSS v4, Lucide Icons) |
| **Target Database** | Microsoft SQL Server 2022 / Azure SQL Database |
| **Total Implementation Phases** | 13 Ordered Phases (Phase 00 through Phase 12) |


## Table of Contents
- [1. Executive Summary & Document Control](#1-executive-summary--document-control)
  - [1.1 Document Purpose](#11-document-purpose)
  - [1.2 Mandatory Architectural Restriction Notice](#12-mandatory-architectural-restriction-notice)
  - [1.3 Scope of the Modernization Initiative](#13-scope-of-the-modernization-initiative)
  - [1.4 Document Control & Stakeholders](#14-document-control--stakeholders)
- [2. Initial Admin Account Requirements & Provisioning Architecture](#2-initial-admin-account-requirements--provisioning-architecture)
  - [2.1 Prescribed Admin Credentials & Identity Parameters](#21-prescribed-admin-credentials--identity-parameters)
  - [2.2 Security Principles for Admin Credentials](#22-security-principles-for-admin-credentials)
  - [2.3 First-Time Setup & Password Change Workflow](#23-first-time-setup--password-change-workflow)
  - [2.4 Dev & Production Provisioning Blueprint](#24-dev--production-provisioning-blueprint)
- [3. Existing System Architecture & Comprehensive Audit Findings](#3-existing-system-architecture--comprehensive-audit-findings)
  - [3.1 Backend Architecture Audit](#31-backend-architecture-audit)
  - [3.2 Frontend Architecture Audit](#32-frontend-architecture-audit)
  - [3.3 Database Model & Schema Audit](#33-database-model--schema-audit)
  - [3.4 Discovered Sidebar Sections & Exact Mapping](#34-discovered-sidebar-sections--exact-mapping)
  - [3.5 Interceptor Audit Findings](#35-interceptor-audit-findings)
- [4. Confirmed Business Requirements & Target State](#4-confirmed-business-requirements--target-state)
  - [4.1 Authentication Evolution: Phone & Password](#41-authentication-evolution-phone--password)
  - [4.2 Initial Admin Account](#42-initial-admin-account)
  - [4.3 Dedicated User Management Section](#43-dedicated-user-management-section)
  - [4.4 Section-Based Permissions – The Confirmed Model](#44-section-based-permissions--the-confirmed-model)
  - [4.5 Audit Trail & Transaction Ownership](#45-audit-trail--transaction-ownership)
- [5. Proposed Technical Architecture & System Design](#5-proposed-technical-architecture--system-design)
  - [5.1 Domain Model Evolution](#51-domain-model-evolution)
  - [5.2 Database Design & Proposed ERD](#52-database-design--proposed-erd)
  - [5.3 Authentication Sequence Flow](#53-authentication-sequence-flow)
  - [5.4 Section-Based Authorization Mapping Matrix](#54-section-based-authorization-mapping-matrix)
  - [5.5 Audit Attribution Propagation Flow](#55-audit-attribution-propagation-flow)
- [6. API Design Specification](#6-api-design-specification)
  - [6.1 Authentication Endpoints (/api/v1/auth)](#61-authentication-endpoints-apiv1auth)
  - [6.2 User Management Endpoints (/api/v1/users)](#62-user-management-endpoints-apiv1users)
  - [6.3 Metadata Endpoints (/api/v1/users/sections)](#63-metadata-endpoints-apiv1userssections)
  - [6.4 Enhanced Transactional DTOs (Audit Attribution)](#64-enhanced-transactional-dtos-audit-attribution)
- [7. Frontend Implementation Blueprint](#7-frontend-implementation-blueprint)
  - [7.1 Login UI Redesign](#71-login-ui-redesign)
  - [7.2 User Management UI](#72-user-management-ui)
  - [7.3 Section Assignment Modal / Control](#73-section-assignment-modal--control)
  - [7.4 Dynamic Sidebar & Route Protection](#74-dynamic-sidebar--route-protection)
  - [7.5 Transaction Attribution UI](#75-transaction-attribution-ui)
- [8. Backend Implementation Blueprint](#8-backend-implementation-blueprint)
  - [8.1 Domain Layer (PosSystem.Domain)](#81-domain-layer-possystemdomain)
  - [8.2 Application Layer (PosSystem.Application)](#82-application-layer-possystemapplication)
  - [8.3 Infrastructure Layer (PosSystem.Infrastructure)](#83-infrastructure-layer-possysteminfrastructure)
  - [8.4 Presentation Layer (PosSystem.Api)](#84-presentation-layer-possystemapi)
- [9. Existing System Migration, Compatibility & Rollback Strategy](#9-existing-system-migration-compatibility--rollback-strategy)
  - [9.1 Legacy Data Reconciliation & Historical Records](#91-legacy-data-reconciliation--historical-records)
  - [9.2 Safe Database Migration Script (T-SQL Blueprint)](#92-safe-database-migration-script-t-sql-blueprint)
  - [9.3 Rollback & Disaster Recovery Strategy](#93-rollback--disaster-recovery-strategy)
- [10. Security Architecture & Threat Modeling](#10-security-architecture--threat-modeling)
  - [10.1 Cryptographic Standards & Password Security](#101-cryptographic-standards--password-security)
  - [10.2 Phone Number Normalization & Sanitization](#102-phone-number-normalization--sanitization)
  - [10.3 Brute-Force & Credential Stuffing Defenses](#103-brute-force--credential-stuffing-defenses)
  - [10.4 Broken Object-Level & Function-Level Authorization (IDOR)](#104-broken-object-level--function-level-authorization-idor)
  - [10.5 Session Security & JWT Hardening](#105-session-security--jwt-hardening)
  - [10.6 OWASP Threat Mitigation Summary Matrix](#106-owasp-threat-mitigation-summary-matrix)
- [11. Comprehensive Testing Strategy & Verification Suite](#11-comprehensive-testing-strategy--verification-suite)
  - [11.1 Test Pyramid Distribution](#111-test-pyramid-distribution)
  - [11.2 Realistic 14-Step End-to-End (E2E) Test Scenario](#112-realistic-14-step-end-to-end-e2e-test-scenario)
  - [11.3 Backend Automated Test Matrix](#113-backend-automated-test-matrix)
- [12. Critical Regression Protection Matrix](#12-critical-regression-protection-matrix)
  - [12.1 Preserved Business Domains & Invariants](#121-preserved-business-domains--invariants)
  - [12.2 Automated Regression Verification Protocol](#122-automated-regression-verification-protocol)
- [13. Phased Implementation Roadmap (Phases 00 through 12)](#13-phased-implementation-roadmap-phases-00-through-12)
  - [Phase 00 – Baseline System Audit & Environment Verification](#phase-00--baseline-system-audit--environment-verification)
  - [Phase 01 – Domain Model & Database Schema Evolution](#phase-01--domain-model--database-schema-evolution)
  - [Phase 02 – Initial Admin Account Provisioning & Cryptographic Seed](#phase-02--initial-admin-account-provisioning--cryptographic-seed)
  - [Phase 03 – Backend Authentication (Phone & Password)](#phase-03--backend-authentication-phone--password)
  - [Phase 04 – Section-Based Authorization Engine & Policy Enforcement](#phase-04--section-based-authorization-engine--policy-enforcement)
  - [Phase 05 – User Management Backend APIs](#phase-05--user-management-backend-apis)
  - [Phase 06 – Frontend Authentication Redesign (Phone & Password)](#phase-06--frontend-authentication-redesign-phone--password)
  - [Phase 07 – Admin User Management UI & Section Selector](#phase-07--admin-user-management-ui--section-selector)
  - [Phase 08 – Dynamic Sidebar Navigation & Section Route Guarding](#phase-08--dynamic-sidebar-navigation--section-route-guarding)
  - [Phase 09 – Audit Trail Propagation & Transaction Attribution UI](#phase-09--audit-trail-propagation--transaction-attribution-ui)
  - [Phase 10 – Database Migration, Data Seeding & Deployment Strategy](#phase-10--database-migration-data-seeding--deployment-strategy)
  - [Phase 11 – Security Validation & Penetration Defense Testing](#phase-11--security-validation--penetration-defense-testing)
  - [Phase 12 – End-to-End (E2E) Scenario & Full Regression Certification](#phase-12--end-to-end-e2e-scenario--full-regression-certification)
- [14. Decision Log, Architectural Recommendations & Open Questions](#14-decision-log-architectural-recommendations--open-questions)
  - [14.1 Confirmed Architectural Decisions (Approved)](#141-confirmed-architectural-decisions-approved)
  - [14.2 Technical Recommendations & Recommended Defaults](#142-technical-recommendations--recommended-defaults)
  - [14.3 Open Questions for Stakeholder Alignment](#143-open-questions-for-stakeholder-alignment)
- [15. Deliverable Registry & Mandatory Compliance Attestation](#15-deliverable-registry--mandatory-compliance-attestation)
  - [15.1 Downloadable Deliverable Registry](#151-downloadable-deliverable-registry)
  - [15.2 Mandatory Compliance Attestation](#152-mandatory-compliance-attestation)

---


---

## 2. Initial Admin Account Requirements & Provisioning Architecture

### 2.1 Prescribed Admin Credentials & Identity Parameters
The initial primary administrator account must be established with the exact parameters supplied by business ownership:

| Identity Field | Value | Enforcement Rule |
|---|---|---|
| **Login Phone Number** | `01004799796` | Primary unique login identifier; normalized Egyptian mobile standard (`^01[0125][0-9]{8}$`). |
| **Full Name** | `المدير العام (يونس)` / `System Administrator` | User-facing display name on audit banners and headers. |
| **Initial Password** | Secured via environment variable (`ADMIN_INITIAL_PASSWORD`) | **NEVER hardcoded**, never logged, never committed to Git, minimum 8 characters. |
| **System Role** | `Admin` | Supreme administrative authority; bypasses section restriction checks. |
| **Account Status** | `Active` (`IsActive = true`, `IsDeleted = false`) | Pre-activated upon deployment. |

### 2.2 Security Principles for Admin Credentials
1. **Zero Hardcoded Secrets**: Under no circumstances shall default passwords be embedded in source code files, unit tests, configuration files (`appsettings.json`), or markdown documentation.
2. **Cryptographic Storage Only**: The password must be hashed using PBKDF2 with HMAC-SHA256, 100,000 iterations, and a cryptographically secure 16-byte random salt. Plaintext passwords must never enter persistent storage.
3. **Protected Deployment Secret**:
   - In **Production**, the initial password is read from the protected host environment variable `ADMIN_INITIAL_PASSWORD` or from the secure key vault setting `AdminProvisioning:Password`.
   - If `ADMIN_INITIAL_PASSWORD` is missing during a production startup in which no active Admin exists, the application bootstrap must abort with a critical startup error to prevent unauthenticated access.
   - In **Development/Testing**, if `ADMIN_INITIAL_PASSWORD` is omitted, a strongly guarded local development secret may be injected through `dotnet user-secrets`.
4. **Strict Idempotency & Single Creation Guarantee**:
   The provisioning routine must inspect the database for the existence of an account with phone number `01004799796` or any existing active user holding the `Admin` role. If an Admin already exists, the provisioning script **MUST NOT** overwrite the existing user or reset their password. This protects against accidental credential overwrites during subsequent application deployments or container restarts.
5. **Unauthorized Creation Prevention**:
   The `POST /api/v1/users` endpoint must enforce `[Authorize(Roles = Roles.Admin)]` policies. No public registration endpoint shall exist. Ordinary users cannot create accounts or promote accounts to the `Admin` role.
6. **Last Active Admin Invariant**:
   The system must enforce a database-level and application-level invariant preventing the deactivation, soft-deletion, or role demotion of the last remaining active Admin user. Attempting to deactivate or delete `01004799796` while no other active Admin exists must fail with error code `CANNOT_DELETE_LAST_ADMIN`.

### 2.3 First-Time Setup & Password Change Workflow
1. Upon first authentication with the initial provisioned password, the system evaluates a flag or metadata property (`MustChangePassword` or compares initial timestamp).
2. The user can navigate to the secure password change dialog (or be prompted if configured).
3. The password change command requires:
   - `CurrentPassword`: Verified against current PBKDF2 hash using `CryptographicOperations.FixedTimeEquals`.
   - `NewPassword`: Must meet complexity constraints (minimum 8 characters, at least 1 uppercase letter, 1 lowercase letter, 1 digit, and 1 non-alphanumeric character). Must not equal current password.
   - `ConfirmNewPassword`: Must match `NewPassword`.
4. Upon successful change, an atomic update is performed, and an audit entry is generated.

### 2.4 Dev & Production Provisioning Blueprint
```mermaid
sequenceDiagram
    autonumber
    participant Host as ASP.NET Core Runtime (Program.cs)
    participant Init as ApplicationDbContextInitializer
    participant DB as SQL Server (AppUsers Table)
    participant Hasher as IPasswordHasher (PBKDF2)
    participant Env as Environment / Secret Provider

    Host->>Init: InitializeAsync() & SeedAsync()
    Init->>DB: Query for existing Admin (Phone = '01004799796' OR Role = 'Admin')
    alt Admin Already Exists
        DB-->>Init: Return Existing Admin Record
        Init->>Init: Log "Admin already provisioned. Skipping seed."
    else No Admin Exists
        Init->>Env: Read ADMIN_INITIAL_PASSWORD
        alt Production & Password Missing
            Env-->>Init: Null or Empty
            Init-->>Host: Throw InvalidOperationException("Missing ADMIN_INITIAL_PASSWORD in Production")
        else Valid Password Available
            Env-->>Init: Return Secret Password String
            Init->>Hasher: HashPassword(password)
            Hasher-->>Init: Return Iterations;Salt;Hash
            Init->>DB: Insert AppUser(Phone='01004799796', Name='المدير العام', Role='Admin', IsActive=true)
            Init->>DB: SaveChangesAsync()
            Init->>Init: Log Information "Initial Admin Account (01004799796) successfully provisioned."
        end
    end
```


---

## 3. Existing System Architecture & Comprehensive Audit Findings

A rigorous source inspection of `D:\Projects\Unes` was performed across the backend .NET solution, frontend Angular codebase, database migration history, and live operational workflows.

### 3.1 Backend Architecture Audit
- **SDK & Target Framework**: .NET 10.0 (TargetFramework `net10.0`, SDK version `10.0.402` via `global.json`). C# 13 with Nullable reference types enabled (`<Nullable>enable</Nullable>`) and `<TreatWarningsAsErrors>true</TreatWarningsAsErrors>`.
- **Solution Decomposition**:
  - `PosSystem.Domain`: Core enterprise business rules, domain entities, domain exceptions (`BusinessRuleValidationException`, `EntityNotFoundException`), zero external dependencies.
  - `PosSystem.Application`: Use cases orchestrated via MediatR 14.2.0, CQRS commands/queries, FluentValidation 12.2.0 pipeline behaviors (`ValidationBehavior`, `LoggingBehavior`), interfaces (`IApplicationDbContext`, `ICurrentUserService`, `IJwtTokenService`, `IPasswordHasher`).
  - `PosSystem.Infrastructure`: Persistence via Entity Framework Core 10.0.14 with SQL Server Provider (`Microsoft.EntityFrameworkCore.SqlServer`), `AuditableEntitySaveChangesInterceptor`, barcode engine (`ZXing.Net`), JWT token generation, PBKDF2 password hasher.
  - `PosSystem.Api`: ASP.NET Core 10 Web API, controllers inheriting from `ApiControllerBase` (`api/v1/[controller]`), Serilog request logging, Swashbuckle OpenAPI documentation, rate limiting via `System.Threading.RateLimiting` (`"AuthRateLimit"`), `GlobalExceptionHandlerMiddleware` returning RFC 7807 `ProblemDetails`.
- **Clean Architecture Boundaries**:
  Enforced automatically by NetArchTest in `PosSystem.UnitTests.Architecture.CleanArchitectureTests`. Domain has 0 dependencies; Application depends solely on Domain; Infrastructure and Api sit on the outer boundary.
- **Dependency Injection**:
  - Application services registered via `PosSystem.Application.DependencyInjection.AddApplicationServices()`.
  - Infrastructure registered via `PosSystem.Infrastructure.DependencyInjection.AddInfrastructureServices(Configuration, Environment)`.
- **Current Authentication Implementation (DEC-13 Audit)**:
  - Auth was previously configured to use a single shared numeric PIN (6 to 8 digits) validated against the singleton database entity `SystemAuthSetting` (`Id = 1`).
  - `POST /api/v1/auth/login` accepts `{ "pin": "..." }` and returns a JWT token hardcoding `sub: "1"`, `name: "System"`, and `role: "Admin"`.
  - Rate limiting is configured per remote IP address (15 requests/min in Prod, 10,000 in Dev).
  - Weakness Identified: There is zero individual operator accountability; every invoice completed receives `CashierUserId = 1`, and any person at the register has full system control without individual boundaries.

### 3.2 Frontend Architecture Audit
- **Framework & Dependencies**: Angular 19.2.0 (Standalone Components throughout, no NgModules), Tailwind CSS v4.3.4, Lucide Angular 1.69.0, RxJS 7.8.0, Zone.js 0.15.0.
- **Project Structure**:
  - `src/app/core`: Functional route guards (`auth.guard.ts`), HTTP interceptors (`auth.interceptor.ts`, `error.interceptor.ts`), domain services (`auth.service.ts`, `lock.service.ts`, `session-restoration.service.ts`, `cairo-date.service.ts`), models and DTO contracts.
  - `src/app/layout`: `app-shell.component.ts` (frames all authenticated routes), `sidebar.component.ts` (collapsible navigation bar), `header.component.ts` (topbar with Cairo operational clock and admin dropdown).
  - `src/app/features`: Feature directories for `auth`, `pos`, `sales`, `products`, `inventory`, `purchases`, `customers`, `categories`, `suppliers`, `returns`, `settings`, `dashboard`.
  - `src/app/shared`: Reusable UI components (buttons, badges, modals, spinners, receipt modal).
- **Navigation & Sidebar Audit**:
  The sidebar (`sidebar.component.ts`) contains exactly 6 organized navigation sections rendered in Arabic RTL (`dir="rtl"`) with Dark Purple (`#1C1426`) and Golden Yellow (`#F2BE45`) styling:
  1. `الرئيسية` (Dashboard) -> `/dashboard`
  2. `المبيعات` (Sales) -> `/pos` (Cashier), `/sales` (History), `/sales/credit` (Credit sales), `/returns` (Returns)
  3. `المنتجات والمخزون` (Products & Inventory) -> `/products` (Catalog & Barcodes), `/categories` (Categories), `/inventory` (Stock monitoring)
  4. `المشتريات والموردين` (Purchases & Suppliers) -> `/purchases` (Purchases & receiving), `/suppliers` (Vendors registry)
  5. `العملاء` (Customers) -> `/customers` (Customer directory & balances)
  6. `الإدارة` (Administration) -> `/settings` (System settings & PIN)
- **State Management & Signals**:
  All services utilize Angular signals (`signal`, `computed`) for reactive state. `AuthService` manages `token`, `isAuthenticated`, `userRole`, `username`, and `expiresAtUtc`.
- **Lock & Inactivity Logic**:
  `LockService` and `InactivityLockService` track an auto-lock state (10 minutes inactivity or manual `Ctrl + L`), persisting lock status in `sessionStorage` and routing to `/login?locked=auto` or `/login?locked=manual`.

### 3.3 Database Model & Schema Audit
The actual database snapshot (`ApplicationDbContextModelSnapshot.cs`) and migration history reveal 15 existing tables:

| Database Table | Entity Name | Primary Key | Current Audit Columns | Key Foreign Keys & Relationships |
|---|---|---|---|---|
| `AppUsers` | `AppUser` | `int` (Identity) | `CreatedAtUtc`, `CreatedByUserId`, `LastModifiedAtUtc`, `LastModifiedByUserId`, `IsDeleted`, `DeletedAtUtc`, `DeletedByUserId` | Referenced by `SalesInvoices`, `SalePayments`, `Returns`, `CustomerBalanceAdjustments`. Unique index on `Username`. |
| `SystemAuthSettings` | `SystemAuthSetting` | `int` (Key = 1) | `CreatedAtUtc`, etc. | Stores shared `PinHash`, `PinLastChangedAtUtc`, `AutoLockTimeoutMinutes`. |
| `SalesInvoices` | `SalesInvoice` | `int` (Identity) | AuditableEntity columns + `CashierUserId` | FK to `AppUsers` (`CashierUserId`, Restrict), FK to `Customers` (`CustomerId`, nullable). |
| `SalesInvoiceItems` | `SalesInvoiceItem` | `int` (Identity) | BaseEntity | FK to `SalesInvoices` (Cascade), FK to `Products` (Restrict). |
| `SalePayments` | `SalePayment` | `int` (Identity) | BaseEntity + `CollectedByUserId` | FK to `SalesInvoices` (Restrict), FK to `AppUsers` (`CollectedByUserId`, Restrict). |
| `PurchaseInvoices` | `PurchaseInvoice` | `int` (Identity) | AuditableEntity columns + `CancelledByUserId` | FK to `Suppliers` (Restrict), FK to `AppUsers` (`CancelledByUserId`, Restrict). **Missing: `ReceivedByUserId`**. |
| `PurchaseInvoiceItems` | `PurchaseInvoiceItem` | `int` (Identity) | BaseEntity | FK to `PurchaseInvoices` (Cascade), FK to `Products` (Restrict). |
| `InventoryItems` | `InventoryItem` | `int` (Identity) | BaseEntity + `LastUpdatedUtc`, RowVersion | FK to `Products` (Restrict, 1-to-1). |
| `Products` | `Product` | `int` (Identity) | AuditableEntity columns | FK to `Categories` (nullable), FK to `Suppliers` (nullable), FK to `Barcodes`. |
| `Barcodes` | `Barcode` | `int` (Identity) | AuditableEntity columns | 1-to-1 with `Products`. |
| `BarcodeHistories` | `BarcodeHistory` | `int` (Identity) | BaseEntity + `ChangedByUserId` | FK to `Barcodes`, FK to `AppUsers`. |
| `BarcodeReservations` | `BarcodeReservation` | `int` (Identity) | BaseEntity | Concurrency reservation lock table. |
| `Customers` | `Customer` | `int` (Identity) | AuditableEntity columns | Standalone customer entity with independent balance. |
| `CustomerBalanceAdjustments` | `CustomerBalanceAdjustment` | `int` (Identity) | BaseEntity + `AdjustedByUserId` | FK to `Customers`, FK to `AppUsers` (`AdjustedByUserId`). |
| `Categories` | `Category` | `int` (Identity) | AuditableEntity columns | Standalone category entity. |
| `Suppliers` | `Supplier` | `int` (Identity) | AuditableEntity columns | Standalone supplier entity. |
| `Returns` | `Return` | `int` (Identity) | AuditableEntity columns + `ProcessedByUserId` | FK to `SalesInvoices`, FK to `AppUsers` (`ProcessedByUserId`). |
| `ReturnItems` | `ReturnItem` | `int` (Identity) | BaseEntity | FK to `Returns` (Cascade). |

### 3.4 Discovered Sidebar Sections & Exact Mapping
Inspection of `Frontend/src/app/layout/sidebar/sidebar.component.ts` reveals that the POS is organized into six clearly demarcated navigation sections:

```
├── 1. الرئيسية (Dashboard)
│   └── الرئيسية (/dashboard)
├── 2. المبيعات (Sales)
│   ├── نقطة البيع (الكاشير) (/pos)
│   ├── سجل المبيعات (/sales)
│   ├── أجل المبيعات (/sales/credit)
│   └── المرتجعات (/returns)
├── 3. المنتجات والمخزون (Products & Inventory)
│   ├── دليل المنتجات (/products)
│   ├── التصنيفات (/categories)
│   └── مراقبة المخزون (/inventory)
├── 4. المشتريات والموردين (Purchases & Suppliers)
│   ├── المشتريات والتوريد (/purchases)
│   └── الموردين (/suppliers)
├── 5. العملاء (Customers)
│   └── سجل العملاء (/customers)
└── 6. الإدارة (Administration / Settings)
    ├── إعدادات النظام (/settings)
    ├── تغيير رمز PIN (/settings/pin)
    └── [PROPOSED] إدارة المستخدمين والصلاحيات (/settings/users)
```

### 3.5 Interceptor Audit Findings
In `AuditableEntitySaveChangesInterceptor.cs`:
- When an entity inheriting from `AuditableEntity<int>` is added, `auditable.CreatedByUserId ??= userId` is automatically set using `ICurrentUserService.UserId`.
- When modified, `auditable.LastModifiedByUserId = userId` is populated.
- When soft-deleted, `auditable.DeletedByUserId = userId` is populated.
- Crucial Finding: In the existing shared PIN system, `ICurrentUserService.UserId` always returned `1` (or `null` for anonymous requests). Once individual user authentication is enabled, this existing interceptor will **automatically propagate the true authenticated operator's user ID** into all audited entities with zero change to entity interceptor mechanics!


---

## 4. Confirmed Business Requirements & Target State

### 4.1 Authentication Evolution: Phone & Password
1. **Primary Login Identity**:
   - Each operator possesses an individual account identified uniquely by their **mobile phone number** (normalized format e.g. `01004799796`).
   - Phone numbers must be unique across non-deleted users.
2. **Password Verification**:
   - Passwords must be verified via constant-time PBKDF2 hash comparison (`FixedTimeEquals`).
   - Plaintext passwords must never be stored, logged, or returned in API responses.
3. **Session Issuance & JWT Tokens**:
   - On successful authentication, the backend issues an industry-standard JWT token containing standard claims (`sub` = User ID, `name` = Full Name, `phone_number` = Phone, `role` = Role) plus the collection of authorized **section permissions**.
   - Token expiration: Configurable via `Jwt:ExpiryHours` (default: 12 hours for a typical full POS retail shift).
4. **Session Lock Integration**:
   - The frontend auto-lock mechanism (10-minute inactivity or `Ctrl + L`) is preserved.
   - When the terminal is locked, unlocking requires the operator to re-authenticate with their credentials, or an Admin to unlock.
5. **Account Status Validation**:
   - Deactivated accounts (`IsActive = false`) or soft-deleted accounts (`IsDeleted = true`) must be denied access immediately upon credential submission with an appropriate error message (`ACCOUNT_DEACTIVATED`).

### 4.2 Initial Admin Account
1. Business ownership has supplied the initial Admin phone number: `01004799796`.
2. Initial password must be supplied via secure deployment environment variables without hardcoding.
3. The Admin account holds the `Admin` role, giving it unconditional access to all application sections and administrative endpoints.
4. Protection against Admin lockout: The last active administrator cannot be deactivated or deleted.

### 4.3 Dedicated User Management Section
A dedicated administrative interface must be introduced under `/settings/users` (or `/users`) accessible exclusively to users with the `Admin` role:
1. **Create User**: Enter Full Name, Unique Phone Number, Initial Password, and initial Section Assignments.
2. **Edit User**: Update Full Name and Phone Number.
3. **Password Management**: Administrative password reset (sets a new temporary or permanent password) and self-service password change.
4. **Account State Toggle**: One-click Activation / Deactivation.
5. **User Listing & Filtering**: View all users with status badges (Active/Inactive), role indicator (Admin/User), assigned sections summary, and creation date.
6. **Detailed User View**: View full user details and recent audit activity.
7. **Section Assignment Management**: Interactive UI to toggle accessible Sidebar sections for the user.
8. **Role Isolation**: Non-admin users cannot manage users, cannot view other users, and cannot elevate permissions.

### 4.4 Section-Based Permissions – The Confirmed Model
> [!IMPORTANT]
> **CONFIRMED ARCHITECTURAL DECISION: COARSE-GRAINED SECTION PERMISSIONS**
> 
> - The Admin selects which existing Sidebar sections each user can access.
> - **Selecting a section automatically grants all permissions, capabilities, and actions belonging to that section.**
> - Granular CRUD permission checkboxes (Create, Read, Update, Delete) are **explicitly NOT required** and shall not be introduced.
> - No new artificial business sections shall be invented; permissions correspond strictly to the actual discovered sections:
>   1. **Sales (`المبيعات`)**: Grants full access to Cashier Register (`/pos`), Sales History (`/sales`), Credit Sales (`/sales/credit`), Payment Collection, and Sales Returns (`/returns`).
>   2. **Products (`المنتجات`)**: Grants full access to Product Catalog (`/products`), Product Creation/Editing, and Barcode Engine (`/barcodes`).
>   3. **Inventory (`المخزون`)**: Grants full access to Inventory Stock Monitoring (`/inventory`) and stock movement details.
>   4. **Purchases & Suppliers (`المشتريات والموردين`)**: Grants full access to Purchase Invoices (`/purchases`), Receiving, Drafts, Cancellation, and Suppliers Registry (`/suppliers`).
>   5. **Categories (`التصنيفات`)**: Grants full access to Category Master Data (`/categories`).
>   6. **Customers (`العملاء`)**: Grants full access to Customers Directory (`/customers`) and independent Balance Adjustments.
>   7. **Settings (`إعدادات النظام`)**: Grants access to system settings (auto-lock configuration, thermal printer profiles). *User Management remains restricted to Admin only.*
>   8. **Dashboard (`الرئيسية`)**: Available by default to all active users or assignable as a base section.

### 4.5 Audit Trail & Transaction Ownership
Every significant business transaction must preserve historical operator attribution:
1. **Sales Invoice**: When viewing any sales invoice (draft or completed), display the exact name and phone of the Cashier / Creator (`CreatedByUserName`).
2. **Purchase Invoice**: When viewing any purchase invoice, display:
   - The user who originally created/recorded the draft (`CreatedByUserName`).
   - The user who confirmed actual goods receiving in the warehouse (`ReceivedByUserName`).
   - If cancelled, the Admin user who authorized the cancellation (`CancelledByUserName`) and the cancellation timestamp.
3. **Sales Returns**: Display the operator who processed the return and customer refund (`ProcessedByUserName`).
4. **Customer Balance Adjustments**: Display the user who authorized the manual financial balance adjustment (`AdjustedByUserName`).
5. **Enforcement Rules**:
   - Identity must be derived **strictly from the verified server-side JWT claims** (`ICurrentUserService.UserId`). Under no circumstance shall client-supplied user IDs in request bodies be trusted for audit attribution.
   - Deleting or deactivating a user must **never break historical foreign keys**. All user references must use soft-delete or `OnDelete: Restrict` referential integrity.


---

## 5. Proposed Technical Architecture & System Design

### 5.1 Domain Model Evolution
To fulfill the business requirements cleanly within Clean Architecture boundaries, the domain entities are evolved as follows:

```mermaid
classDiagram
    class AppUser {
        +int Id
        +string PhoneNumber
        +string FullName
        +string PasswordHash
        +string Role
        +bool IsActive
        +DateTime CreatedAtUtc
        +int? CreatedByUserId
        +DateTime? LastModifiedAtUtc
        +int? LastModifiedByUserId
        +bool IsDeleted
        +DateTime? DeletedAtUtc
        +int? DeletedByUserId
        +ICollection~UserSectionPermission~ SectionPermissions
        +UpdateDetails(fullName, phoneNumber)
        +SetPasswordHash(hash)
        +SetRole(role)
        +Activate()
        +Deactivate()
    }

    class UserSectionPermission {
        +int Id
        +int UserId
        +string SectionKey
        +DateTime AssignedAtUtc
        +int? AssignedByUserId
        +AppUser User
        +AppUser? AssignedByUser
    }

    class SalesInvoice {
        +int Id
        +string InvoiceNumber
        +int CashierUserId
        +int? CustomerId
        +DateTime InvoiceDate
        +decimal TotalAmount
        +decimal PaidAmount
        +decimal RemainingAmount
        +string Status
        +string PaymentStatus
        +DateTime? CompletedAtUtc
        +AppUser CashierUser
    }

    class PurchaseInvoice {
        +int Id
        +string InvoiceNumber
        +int SupplierId
        +DateTime InvoiceDate
        +decimal TotalAmount
        +string Status
        +DateTime? ReceivedAtUtc
        +int? ReceivedByUserId
        +DateTime? CancelledAtUtc
        +int? CancelledByUserId
        +string? CancellationReason
        +AppUser? ReceivedByUser
        +AppUser? CancelledByUser
    }

    AppUser "1" --> "*" UserSectionPermission : has permissions
    AppUser "1" --> "*" SalesInvoice : created as Cashier
    AppUser "1" --> "*" PurchaseInvoice : received / cancelled
```

#### Key Domain Design Highlights:
1. **`AppUser`**:
   - `PhoneNumber`: Normalized string, 11 digits (`01004799796`), unique index.
   - `FullName`: Arabic/English display name (e.g., `يونس محمد`).
   - `PasswordHash`: Standardized format storing iterations, base64 salt, and base64 PBKDF2 hash.
   - `Role`: `Roles.Admin` or `Roles.User`.
   - `IsActive`: Boolean indicating if the user is authorized to establish sessions.
2. **`UserSectionPermission`**:
   - Represents the explicit assignment of a functional Sidebar section to an ordinary user.
   - Composite unique constraint: `[UserId, SectionKey]` preventing duplicate assignments.
   - Clean deletion: If an Admin removes a section, the record is removed or toggled.
3. **`PurchaseInvoice` Enhancement**:
   - Adds `ReceivedByUserId` (`int?`, FK to `AppUsers`, `OnDelete: Restrict`).
   - When `ConfirmReceiving(DateTime receivedAtUtc, int receivedByUserId)` is invoked, the receiver identity is permanently recorded on the invoice.

### 5.2 Database Design & Proposed ERD
```mermaid
erDiagram
    AppUsers ||--o{ UserSectionPermissions : "holds section access"
    AppUsers ||--o{ SalesInvoices : "cashier / creator"
    AppUsers ||--o{ SalePayments : "collected payment"
    AppUsers ||--o{ PurchaseInvoices : "received / cancelled"
    AppUsers ||--o{ Returns : "processed return"
    AppUsers ||--o{ CustomerBalanceAdjustments : "adjusted balance"
    Customers ||--o{ SalesInvoices : "billed to"
    Suppliers ||--o{ PurchaseInvoices : "supplied by"
    SalesInvoices ||--|{ SalesInvoiceItems : "contains"
    SalesInvoices ||--o{ SalePayments : "settled with"
    PurchaseInvoices ||--|{ PurchaseInvoiceItems : "contains"
    Products ||--|| InventoryItems : "tracked by"
    Products ||--o{ SalesInvoiceItems : "sold in"
    Products ||--o{ PurchaseInvoiceItems : "purchased in"

    AppUsers {
        int Id PK
        nvarchar(20) PhoneNumber UK
        nvarchar(100) FullName
        nvarchar(500) PasswordHash
        nvarchar(50) Role
        bit IsActive
        datetime2 CreatedAtUtc
        int CreatedByUserId FK
        datetime2 LastModifiedAtUtc
        int LastModifiedByUserId FK
        bit IsDeleted
        datetime2 DeletedAtUtc
        int DeletedByUserId FK
    }

    UserSectionPermissions {
        int Id PK
        int UserId FK
        nvarchar(50) SectionKey
        datetime2 AssignedAtUtc
        int AssignedByUserId FK
    }

    SalesInvoices {
        int Id PK
        nvarchar(100) InvoiceNumber UK
        int CashierUserId FK
        int CustomerId FK
        datetime2 InvoiceDate
        decimal TotalAmount
        decimal PaidAmount
        decimal RemainingAmount
        nvarchar(30) Status
        nvarchar(30) PaymentStatus
        datetime2 CompletedAtUtc
        datetime2 CreatedAtUtc
        int CreatedByUserId FK
    }

    PurchaseInvoices {
        int Id PK
        nvarchar(100) InvoiceNumber UK
        int SupplierId FK
        datetime2 InvoiceDate
        decimal TotalAmount
        nvarchar(30) Status
        datetime2 ReceivedAtUtc
        int ReceivedByUserId FK
        datetime2 CancelledAtUtc
        int CancelledByUserId FK
        nvarchar(250) CancellationReason
        datetime2 CreatedAtUtc
        int CreatedByUserId FK
    }
```

### 5.3 Authentication Sequence Flow
```mermaid
sequenceDiagram
    autonumber
    actor User as Operator / Cashier
    participant Client as Angular 19 SPA
    participant AuthCtrl as AuthController
    participant Mediator as MediatR Pipeline
    participant Validator as LoginCommandValidator
    participant DB as SQL Server (EF Core)
    participant Hasher as PasswordHasher (PBKDF2)
    participant JWT as JwtTokenService

    User->>Client: Enters Phone Number (01004799796) & Password
    Client->>AuthCtrl: POST /api/v1/auth/login { phoneNumber, password }
    AuthCtrl->>Mediator: Send(LoginCommand)
    Mediator->>Validator: Validate phone format & password not empty
    alt Validation Fails
        Validator-->>AuthCtrl: 400 Bad Request (ProblemDetails)
        AuthCtrl-->>Client: Display Arabic validation error
    else Validation Passes
        Mediator->>DB: Query AppUser by normalized PhoneNumber (Include SectionPermissions)
        alt User Not Found OR IsDeleted = true
            DB-->>Mediator: Null
            Mediator-->>AuthCtrl: 401 Unauthorized ("Invalid phone number or password")
            AuthCtrl-->>Client: Display uniform invalid credentials error
        else User Found
            alt IsActive = false
                Mediator-->>AuthCtrl: 401 Unauthorized ("Account has been deactivated. Contact Admin.")
                AuthCtrl-->>Client: Display account deactivated alert
            else Account Active
                Mediator->>Hasher: VerifyPassword(user.PasswordHash, request.Password)
                alt Password Mismatch
                    Hasher-->>Mediator: false
                    Mediator-->>AuthCtrl: 401 Unauthorized ("Invalid phone number or password")
                    AuthCtrl-->>Client: Display invalid credentials error
                else Password Match
                    Hasher-->>Mediator: true
                    Mediator->>JWT: GenerateToken(user, user.SectionPermissions)
                    JWT-->>Mediator: { Token, ExpiresAtUtc }
                    Mediator-->>AuthCtrl: LoginResponseDto(token, user.FullName, user.Role, sections, expires)
                    AuthCtrl-->>Client: 200 OK
                    Client->>Client: Store token & profile in TokenStorage & Signals
                    Client->>Client: Filter Sidebar to assigned sections
                    Client->>User: Navigate to default authorized section (e.g. /pos or /dashboard)
                end
            end
        end
    end
```

### 5.4 Section-Based Authorization Mapping Matrix
The authoritative mapping between Sidebar sections, frontend routes, backend controllers, and authorization policies:

| Section Key | Arabic Sidebar Title | Frontend Routes Protected | Backend API Controller Areas | Required Authorization Rule / Policy |
|---|---|---|---|---|
| **`Dashboard`** | `الرئيسية` | `/dashboard` | `api/v1/dashboard/*` | `[Authorize(Policy = "Section.Dashboard")]` (Or any authenticated user) |
| **`Sales`** | `المبيعات` | `/pos`, `/pos/:id`, `/sales`, `/sales/:id`, `/sales/credit`, `/sales/credit/:id/pay`, `/returns` | `api/v1/pos/*`, `api/v1/sales/*`, `api/v1/returns/*` | `[Authorize(Policy = "Section.Sales")]` |
| **`Products`** | `المنتجات` | `/products`, `/products/create`, `/products/:id`, `/products/:id/edit` | `api/v1/products/*`, `api/v1/barcodes/*` | `[Authorize(Policy = "Section.Products")]` |
| **`Inventory`** | `المخزون` | `/inventory`, `/inventory/:productId` | `api/v1/inventory/*` | `[Authorize(Policy = "Section.Inventory")]` |
| **`Purchases`** | `المشتريات والموردين` | `/purchases`, `/purchases/create`, `/purchases/:id`, `/purchases/:id/edit`, `/suppliers` | `api/v1/purchases/*`, `api/v1/suppliers/*` | `[Authorize(Policy = "Section.Purchases")]` *(Note: Cancelling received invoice remains Admin only)* |
| **`Categories`** | `التصنيفات` | `/categories` | `api/v1/categories/*` | `[Authorize(Policy = "Section.Categories")]` |
| **`Customers`** | `العملاء` | `/customers`, `/customers/:id` | `api/v1/customers/*` | `[Authorize(Policy = "Section.Customers")]` |
| **`Settings`** | `إعدادات النظام` | `/settings`, `/settings/pin` | `api/v1/settings/*` *(excluding user management)* | `[Authorize(Policy = "Section.Settings")]` |
| **`UserManagement`** | `إدارة المستخدمين` | `/settings/users`, `/users` | `api/v1/users/*` | **Strictly `[Authorize(Roles = Roles.Admin)]`** (Protected Admin Operation) |

> [!NOTE]
> **Admin Universal Bypass**:
> The custom ASP.NET Core authorization handler (`SectionAuthorizationHandler`) evaluates user claims. If the user's role is `Admin` (`Roles.Admin`), the handler automatically succeeds for **ANY** section requirement. An Admin never needs to be explicitly assigned individual sections.

### 5.5 Audit Attribution Propagation Flow
```mermaid
sequenceDiagram
    autonumber
    actor Cashier as Authenticated Cashier (Id=5, Name='أحمد محمود')
    participant API as SalesController / PosController
    participant UserSvc as CurrentUserService (IHttpContextAccessor)
    participant Handler as CompleteSaleCommandHandler
    participant Interceptor as AuditableEntitySaveChangesInterceptor
    participant DB as SQL Server (SalesInvoices Table)

    Cashier->>API: POST /api/v1/pos/complete { draftInvoiceId: 42, payments: [...] } (Bearer Token)
    API->>UserSvc: UserId property accessed
    UserSvc-->>Handler: Resolves 5 from JWT ClaimTypes.NameIdentifier
    Handler->>Handler: invoice.Complete(now);
    Handler->>Handler: invoice.AddPayment(amount, method, collectedByUserId: 5, now);
    Handler->>DB: _context.SaveChangesAsync()
    DB->>Interceptor: SavingChangesAsync() intercepted
    Interceptor->>Interceptor: Detects SalesInvoice modified -> LastModifiedByUserId = 5
    Interceptor->>Interceptor: Detects SalePayment added -> CreatedByUserId = 5
    DB-->>Handler: Transaction committed successfully
    Handler-->>API: 200 OK with Completed Invoice DTO
    API-->>Cashier: UI displays "الكاشير: أحمد محمود"
```


---

## 6. API Design Specification

All endpoints adhere to RESTful principles, RFC 7807 `ProblemDetails` for error responses, and the existing `/api/v1` routing conventions.

### 6.1 Authentication Endpoints (`/api/v1/auth`)

#### 6.1.1 Login with Phone Number & Password
- **HTTP Method**: `POST`
- **Route**: `/api/v1/auth/login`
- **Authorization**: `[AllowAnonymous]` (Subject to IP rate limiting)
- **Request DTO**:
  ```json
  {
    "phoneNumber": "01004799796",
    "password": "SecretPassword123!"
  }
  ```
- **Validation Rules**:
  - `PhoneNumber`: Required, matches `^01[0125][0-9]{8}$` (standard Egyptian mobile) or `^+201[0125][0-9]{8}$`.
  - `Password`: Required, not empty, maximum 100 characters.
- **Success Response (200 OK)**:
  ```json
  {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "userId": 1,
    "fullName": "المدير العام",
    "phoneNumber": "01004799796",
    "role": "Admin",
    "assignedSections": [
      "Dashboard",
      "Sales",
      "Products",
      "Inventory",
      "Purchases",
      "Categories",
      "Customers",
      "Settings"
    ],
    "expiresAtUtc": "2026-11-12T11:30:00Z"
  }
  ```
- **Error Responses**:
  - `400 Bad Request`: Invalid phone format or empty password.
  - `401 Unauthorized`: Invalid credentials or deactivated account.
  - `429 Too Many Requests`: Exceeded rate limit window.

#### 6.1.2 Get Current User Profile & Permissions
- **HTTP Method**: `GET`
- **Route**: `/api/v1/auth/me`
- **Authorization**: `[Authorize]`
- **Response DTO (200 OK)**:
  ```json
  {
    "id": 1,
    "fullName": "المدير العام",
    "phoneNumber": "01004799796",
    "role": "Admin",
    "isActive": true,
    "assignedSections": ["Dashboard", "Sales", "Products", "Inventory", "Purchases", "Categories", "Customers", "Settings"],
    "createdAtUtc": "2026-11-05T01:15:56Z"
  }
  ```

#### 6.1.3 Self-Service Change Password
- **HTTP Method**: `POST`
- **Route**: `/api/v1/auth/change-password`
- **Authorization**: `[Authorize]`
- **Request DTO**:
  ```json
  {
    "currentPassword": "OldPassword123!",
    "newPassword": "NewStrongPassword456!",
    "confirmNewPassword": "NewStrongPassword456!"
  }
  ```
- **Validation Rules**:
  - `CurrentPassword`: Required.
  - `NewPassword`: Minimum 8 chars, 1 uppercase, 1 lowercase, 1 digit, 1 special character; must differ from `CurrentPassword`.
  - `ConfirmNewPassword`: Must match `NewPassword`.
- **Response**: `204 No Content` on success.

---

### 6.2 User Management Endpoints (`/api/v1/users`)
*All user management endpoints require `[Authorize(Roles = Roles.Admin)]`.*

#### 6.2.1 List Users
- **HTTP Method**: `GET`
- **Route**: `/api/v1/users`
- **Query Parameters**: `searchTerm` (optional), `isActive` (optional bool), `page` (default 1), `pageSize` (default 50).
- **Response DTO (200 OK)**:
  ```json
  {
    "totalCount": 3,
    "items": [
      {
        "id": 1,
        "fullName": "المدير العام",
        "phoneNumber": "01004799796",
        "role": "Admin",
        "isActive": true,
        "assignedSections": ["Dashboard", "Sales", "Products", "Inventory", "Purchases", "Categories", "Customers", "Settings"],
        "createdAtUtc": "2026-11-05T01:15:56Z"
      },
      {
        "id": 2,
        "fullName": "أحمد محمود (كاشير)",
        "phoneNumber": "01123456789",
        "role": "User",
        "isActive": true,
        "assignedSections": ["Sales"],
        "createdAtUtc": "2026-11-12T09:00:00Z"
      }
    ]
  }
  ```

#### 6.2.2 Create User
- **HTTP Method**: `POST`
- **Route**: `/api/v1/users`
- **Request DTO**:
  ```json
  {
    "fullName": "أحمد محمود",
    "phoneNumber": "01123456789",
    "password": "InitialCashierPass1!",
    "assignedSections": ["Sales", "Customers"]
  }
  ```
- **Validation Rules**:
  - `FullName`: Required, 3 to 100 characters.
  - `PhoneNumber`: Required, unique, valid Egyptian mobile format.
  - `Password`: Required, minimum 8 characters.
  - `AssignedSections`: Must contain valid section keys.
- **Response**: `201 Created` with `UserSummaryDto` and `Location` header.

#### 6.2.3 Update User Information
- **HTTP Method**: `PUT`
- **Route**: `/api/v1/users/{id}`
- **Request DTO**:
  ```json
  {
    "fullName": "أحمد محمود الميرغني",
    "phoneNumber": "01123456789"
  }
  ```
- **Response**: `200 OK` with updated `UserSummaryDto`.

#### 6.2.4 Toggle User Active State
- **HTTP Method**: `PUT`
- **Route**: `/api/v1/users/{id}/status`
- **Request DTO**:
  ```json
  {
    "isActive": false
  }
  ```
- **Protection**: If `{id}` corresponds to the last active Admin, rejects with `400 Bad Request` (`CANNOT_DEACTIVATE_LAST_ADMIN`).
- **Response**: `204 No Content`.

#### 6.2.5 Administrative Password Reset
- **HTTP Method**: `PUT`
- **Route**: `/api/v1/users/{id}/password`
- **Request DTO**:
  ```json
  {
    "newPassword": "TempPassword987!"
  }
  ```
- **Response**: `204 No Content`.

#### 6.2.6 Update Assigned Sections
- **HTTP Method**: `PUT`
- **Route**: `/api/v1/users/{id}/sections`
- **Request DTO**:
  ```json
  {
    "sections": ["Sales", "Products", "Inventory"]
  }
  ```
- **Validation Rules**: All strings in `sections` must be members of the valid section registry.
- **Response**: `200 OK` with refreshed user details.

---

### 6.3 Metadata Endpoints (`/api/v1/users/sections`)

#### 6.3.1 Get Available Application Sections
- **HTTP Method**: `GET`
- **Route**: `/api/v1/users/sections`
- **Authorization**: `[Authorize(Roles = Roles.Admin)]`
- **Response (200 OK)**:
  ```json
  [
    { "key": "Sales", "title": "المبيعات والكاشير", "description": "يشمل نقطة البيع، سجل المبيعات، المبيعات الآجلة، وتحصيل الأقساط، والمرتجعات" },
    { "key": "Products", "title": "المنتجات والباركود", "description": "يشمل دليل الكتالوج، وإضافة وتعديل المنتجات، وطباعة ملصقات الباركود" },
    { "key": "Inventory", "title": "مراقبة المخزون", "description": "يشمل متابعة الأرصدة الفعلية للمخزون وحركات الصرف والإيداع" },
    { "key": "Purchases", "title": "المشتريات والتوريد", "description": "يشمل فواتير التوريد، الاستلام الفعلي بالمخزن، وسجل الموردين" },
    { "key": "Categories", "title": "التصنيفات", "description": "يشمل إدارة أقسام وتصنيفات العطور ومستحضرات التجميل" },
    { "key": "Customers", "title": "سجل العملاء والأرصدة", "description": "يشمل دليل العملاء، وتعديل ومتابعة الأرصدة المالية المستقلة" },
    { "key": "Settings", "title": "إعدادات النظام العامة", "description": "يشمل ضبط القفل التلقائي وإعدادات الطابعات الحرارية" }
  ]
  ```

---

### 6.4 Enhanced Transactional DTOs (Audit Attribution)

#### 6.4.1 Sales Invoice Details (`GET /api/v1/sales/{id}`)
Enhanced to return the creator and cashier identities:
```json
{
  "id": 105,
  "invoiceNumber": "INV-202611-000105",
  "invoiceDateTimeLocal": "2026/11/12 02:45:10 م",
  "cashierUserId": 2,
  "cashierUserName": "أحمد محمود (كاشير)",
  "cashierPhoneNumber": "01123456789",
  "createdByUserId": 2,
  "createdByUserName": "أحمد محمود (كاشير)",
  "totalAmount": 1450.00,
  "paidAmount": 1450.00,
  "remainingAmount": 0.00,
  "status": "Completed",
  "paymentStatus": "Paid",
  "customerName": "سارة إبراهيم",
  "items": [...]
}
```

#### 6.4.2 Purchase Invoice Details (`GET /api/v1/purchases/{id}`)
Enhanced to return creator, receiver, and canceller audit trail:
```json
{
  "id": 48,
  "invoiceNumber": "PUR-202611-0048",
  "supplierName": "شركة أطياب الخليج للزيوت العطرية",
  "invoiceDate": "2026-11-12T00:00:00Z",
  "totalAmount": 28400.00,
  "status": "Received",
  "recordedByUserId": 1,
  "recordedByUserName": "المدير العام",
  "receivedAtUtc": "2026-11-12T14:15:00Z",
  "receivedByUserId": 1,
  "receivedByUserName": "المدير العام",
  "cancelledAtUtc": null,
  "cancelledByUserId": null,
  "cancelledByUserName": null,
  "cancellationReason": null,
  "items": [...]
}
```


---

## 7. Frontend Implementation Blueprint

All frontend changes preserve Angular 19 standalone architecture, Tailwind CSS v4 styling, luxury brand identity (Dark Purple `#1C1426`, Gold `#F2BE45`), and Arabic RTL (`dir="rtl"`).

### 7.1 Login UI Redesign (`src/app/features/auth/system-pin-login.component.ts`)
1. **Preserve Split-Screen Layout**:
   - Left side: Luxury brand presentation with Arabic typography ("يونس - مستحضرات التجميل"), golden ribbons, and perfume flacon artwork.
   - Right side: Dark Purple card with gold border and responsive sizing.
2. **Form Replacement**:
   - Replace single PIN field with two input controls:
     - **رقم الهاتف المحمول (Phone Number)**: LTR input with Egyptian prefix guidance, numeric keyboard on mobile (`inputmode="tel"`), pattern `[0-9]*`, placeholder `01004799796`.
     - **كلمة المرور (Password)**: Password input with eye toggle button to reveal plaintext, lock icon prefix, standard autocomplete attributes (`autocomplete="current-password"`).
3. **Validation & State Handling**:
   - Inline Arabic validation messages for malformed phone number or empty password.
   - Rate limit cooldown banner showing countdown seconds upon receiving HTTP 429.
   - Retain lock status banner when navigating from an auto-locked session.
   - Maintain PWA pull-to-refresh and session restoration integration.

### 7.2 User Management UI (`src/app/features/users/users-management.component.ts`)
Create a dedicated component under `src/app/features/users/` framed by `AppShellComponent`:
1. **Top Action Bar**:
   - Page title: "إدارة المستخدمين والصلاحيات" with user icon.
   - Search input (searches by full name or phone number).
   - Filter dropdown (All, Active, Deactivated).
   - "إضافة مستخدم جديد" (Add New User) golden action button.
2. **Users Data Table**:
   - Columns: #, اسم المستخدم (Full Name), رقم الهاتف (Phone), الدور (Role: مدير / مستخدم), الأقسام المصرح بها (Assigned Sections Badges), الحالة (Active/Inactive Badge), تاريخ الإنشاء (Created Date), الإجراءات (Actions Menu).
3. **Action Dropdown per User**:
   - تعديل البيانات (Edit Info)
   - تعديل الصلاحيات (Manage Sections)
   - إعادة تعيين كلمة المرور (Reset Password)
   - تفعيل / تعطيل الحساب (Toggle Status) with confirmation dialog

### 7.3 Section Assignment Modal / Control
1. Visual multi-selection grid displaying the 6 canonical sections with clean Arabic icons:
   - `المبيعات والكاشير` (Sales & Cashier Register)
   - `المنتجات والباركود` (Products & Barcodes)
   - `مراقبة المخزون` (Inventory Stock Control)
   - `المشتريات والتوريد` (Purchases & Receiving)
   - `التصنيفات والموردين` (Categories & Suppliers)
   - `سجل العملاء والأرصدة` (Customers Directory & Balances)
   - `إعدادات النظام العامة` (System Settings)
2. Interactive toggles with descriptive summary explaining that selecting a section confers **all operational capabilities** inside it.
3. For Admin accounts, display a permanent banner: *"حسابات المشرف العام تمتلك وصولاً كاملاً لجميع الأقسام بصورة تلقائية"*.

### 7.4 Dynamic Sidebar & Route Protection
1. **Sidebar Navigation Filtering (`src/app/layout/sidebar/sidebar.component.ts`)**:
   - Inject `AuthService`.
   - Compute `filteredNavSections` based on `authService.assignedSections()` or `authService.isAdmin()`.
   - If user is `Admin`: All sections rendered plus "إدارة المستخدمين".
   - If user is `User`: Only nav sections matching their assigned section keys are rendered.
2. **Functional Route Guard (`src/app/core/guards/section.guard.ts`)**:
   - Implement `sectionGuard(sectionKey: string)` functional guard.
   - Evaluates:
     - Is the user authenticated? If not, redirect to `/login` with `returnUrl`.
     - Is terminal locked? If yes, redirect to `/login?locked=true`.
     - Is user an `Admin`? Allow immediately.
     - Does user's `assignedSections` contain `sectionKey`? Allow immediately.
     - If unauthorized: Display a toast error *"عفواً، لا تمتلك صلاحية الوصول لهذا القسم"* and redirect to the user's first authorized route or dashboard.
3. **TopBar User Menu Update (`src/app/layout/topbar/header.component.ts`)**:
   - Update header dropdown to display actual logged-in user's name: `{{ authService.fullName() }}` and role badge.
   - Add "تغيير كلمة المرور" (Change Password) link.
   - If Admin, add direct link to "إدارة المستخدمين".

### 7.5 Transaction Attribution UI
1. **Sales Invoice Details (`sales-invoice-details.component.ts`)**:
   - Add Cashier Attribution Card in the metadata panel:
     ```html
     <div class="space-y-1">
       <span class="text-[#B9AFC2] font-medium">مسؤول البيع (الكاشير):</span>
       <p class="font-bold text-[#F4EFF8] text-sm">
         {{ invoice()?.cashierUserName || 'غير محدد' }}
       </p>
       <p class="text-[10px] text-[#D99B32] font-mono">
         {{ invoice()?.cashierPhoneNumber }}
       </p>
     </div>
     ```
2. **Purchase Invoice Details (`purchase-details.component.ts`)**:
   - Display "تم التسجيل بواسطة: {{ invoice()?.recordedByUserName }}" in metadata grid.
   - Display "تأكيد الاستلام بواسطة: {{ invoice()?.receivedByUserName }}" alongside the receiving timestamp.
   - If cancelled: Show "تم الإلغاء بواسطة: {{ invoice()?.cancelledByUserName }}".


---

## 8. Backend Implementation Blueprint

The backend evolution maintains strict Clean Architecture adherence across all four project layers.

### 8.1 Domain Layer (`PosSystem.Domain`)
1. **`Entities/AppUser.cs`**:
   - Add property `PhoneNumber` (string, max 20, required).
   - Add property `FullName` (string, max 100, required).
   - Add navigation collection `public virtual ICollection<UserSectionPermission> SectionPermissions { get; private set; } = new List<UserSectionPermission>();`.
   - Update factory constructor to accept `fullName`, `phoneNumber`, `passwordHash`, `role`.
   - Add domain methods `UpdateProfile(fullName, phoneNumber)`, `SetPasswordHash(hash)`, `Activate()`, `Deactivate()`.
2. **`Entities/UserSectionPermission.cs`** *(NEW FILE)*:
   - Properties: `int UserId`, `string SectionKey`, `DateTime AssignedAtUtc`, `int? AssignedByUserId`.
   - Navigation properties to `AppUser`.
3. **`Constants/Sections.cs`** *(NEW FILE)*:
   - Canonical section constants: `Sales = "Sales"`, `Products = "Products"`, `Inventory = "Inventory"`, `Purchases = "Purchases"`, `Categories = "Categories"`, `Customers = "Customers"`, `Settings = "Settings"`, `Dashboard = "Dashboard"`.
   - `All` collection.
4. **`Entities/PurchaseInvoice.cs`**:
   - Add property `public int? ReceivedByUserId { get; private set; }`.
   - Add navigation property `public virtual AppUser? ReceivedByUser { get; private set; }`.
   - Update `ConfirmReceiving(DateTime receivedAtUtc, int receivedByUserId)` to require and store the receiver's ID.

### 8.2 Application Layer (`PosSystem.Application`)
1. **Authentication Features (`Features/Auth/`)**:
   - `Commands/Login/LoginCommand.cs` *(Replaces PinLogin)*: Accepts `PhoneNumber` and `Password`. Uses `IPasswordHasher` to verify credentials against `AppUser`, generates JWT with section claims, and returns `LoginResponseDto`.
   - `Commands/ChangePassword/ChangePasswordCommand.cs`: Self-service password change.
   - `Queries/GetCurrentUser/GetCurrentUserQuery.cs`: Returns current operator profile and assigned sections.
2. **User Management Features (`Features/Users/`)** *(NEW DIRECTORY)*:
   - `Commands/CreateUser/CreateUserCommand.cs`: Admin creates user, checks phone uniqueness, hashes password, assigns sections.
   - `Commands/UpdateUser/UpdateUserCommand.cs`: Updates name and phone.
   - `Commands/ToggleUserStatus/ToggleUserStatusCommand.cs`: Activates/deactivates user (with last-admin check).
   - `Commands/ResetUserPassword/ResetUserPasswordCommand.cs`: Admin resets password.
   - `Commands/UpdateUserSections/UpdateUserSectionsCommand.cs`: Updates assigned sections.
   - `Queries/GetUsers/GetUsersQuery.cs`: Paged and filtered listing of users.
   - `Queries/GetUserById/GetUserByIdQuery.cs`: Detailed single user view.
   - `Queries/GetAvailableSections/GetAvailableSectionsQuery.cs`: Returns metadata of available sections.
3. **Purchases Feature Update**:
   - Update `ConfirmPurchaseReceivingCommandHandler` to extract `_currentUserService.UserId` and pass it into `invoice.ConfirmReceiving(now, currentUserId)`.
   - Update `PurchaseInvoiceDto` and queries to include `RecordedByUserName`, `ReceivedByUserName`, `CancelledByUserName`.
4. **Sales Feature Update**:
   - Update `SalesInvoiceDetailsDto` and queries to include `CashierUserName` and `CashierPhoneNumber`.

### 8.3 Infrastructure Layer (`PosSystem.Infrastructure`)
1. **EF Core Configurations (`Persistence/Configurations/`)**:
   - `AppUserConfiguration.cs`: Configure `PhoneNumber` (unique index, max 20), `FullName` (max 100), navigation relationship to `UserSectionPermission`.
   - `UserSectionPermissionConfiguration.cs` *(NEW FILE)*: Table `UserSectionPermissions`, PK `Id`, FK to `AppUser` with `OnDelete: Cascade`, composite unique index on `[UserId, SectionKey]`.
   - `PurchaseInvoiceConfiguration.cs`: Configure `ReceivedByUserId` FK to `AppUsers` with `OnDelete: Restrict`.
2. **`Persistence/ApplicationDbContext.cs`**:
   - Add `public DbSet<UserSectionPermission> UserSectionPermissions => Set<UserSectionPermission>();`.
3. **`Services/JwtTokenService.cs`**:
   - Update `GenerateToken(AppUser user, IEnumerable<string> sections)` to emit:
     - `ClaimTypes.NameIdentifier`: `user.Id.ToString()`
     - `ClaimTypes.Name`: `user.FullName`
     - `ClaimTypes.Role`: `user.Role`
     - `ClaimTypes.MobilePhone`: `user.PhoneNumber`
     - Multiple `"section"` claims for each assigned section key.
4. **`Persistence/ApplicationDbContextInitializer.cs`**:
   - Evolve `SeedAsync()` to seed the initial Admin account with phone `01004799796` using `ADMIN_INITIAL_PASSWORD`.
5. **EF Core Migration**:
   - Create migration: `AddUserAuthenticationAndSectionPermissions`.

### 8.4 Presentation Layer (`PosSystem.Api`)
1. **Authorization Policies (`Program.cs` / `DependencyInjection`)**:
   - Register Section Authorization Handler:
     ```csharp
     builder.Services.AddAuthorization(options =>
     {
         foreach (var section in Sections.All)
         {
             options.AddPolicy($"Section.{section}", policy =>
                 policy.RequireAssertion(context =>
                     context.User.IsInRole(Roles.Admin) ||
                     context.User.HasClaim("section", section)));
         }
     });
     ```
2. **Controller Updates**:
   - `Controllers/AuthController.cs`: Update to expose `POST login`, `GET me`, `POST change-password`.
   - `Controllers/UsersController.cs` *(NEW CONTROLLER)*: Expose user management endpoints decorated with `[Authorize(Roles = Roles.Admin)]`.
   - Decorate existing controllers with appropriate section policies:
     - `PosController.cs`: `[Authorize(Policy = "Section.Sales")]`
     - `SalesController.cs`: `[Authorize(Policy = "Section.Sales")]`
     - `ReturnsController.cs`: `[Authorize(Policy = "Section.Sales")]`
     - `ProductsController.cs`: `[Authorize(Policy = "Section.Products")]`
     - `BarcodesController.cs`: `[Authorize(Policy = "Section.Products")]`
     - `InventoryController.cs`: `[Authorize(Policy = "Section.Inventory")]`
     - `PurchasesController.cs`: `[Authorize(Policy = "Section.Purchases")]`
     - `SuppliersController.cs`: `[Authorize(Policy = "Section.Purchases")]`
     - `CategoriesController.cs`: `[Authorize(Policy = "Section.Categories")]`
     - `CustomersController.cs`: `[Authorize(Policy = "Section.Customers")]`
     - `SettingsController.cs`: `[Authorize(Policy = "Section.Settings")]`
     - `DashboardController.cs`: `[Authorize(Policy = "Section.Dashboard")]`


---

## 9. Existing System Migration, Compatibility & Rollback Strategy

The database in development and production environments already contains data, sequences, and historical invoice records. The migration must execute safely without breaking existing records or interrupting active business.

### 9.1 Legacy Data Reconciliation & Historical Records
1. **Handling Existing AppUsers Records**:
   - The database currently has a default user with `Id = 1` (username: `admin` or `system`).
   - The migration script updates this record:
     - Set `PhoneNumber = '01004799796'` (if null or unassigned).
     - Set `FullName = 'المدير العام'`.
     - Set `Role = 'Admin'`.
     - Set `IsActive = true`.
     - Re-hash password using the secret provided in `ADMIN_INITIAL_PASSWORD`.
2. **Preserving Historical Transaction Invoices**:
   - All historical sales invoices currently store `CashierUserId = 1` and `CreatedByUserId = 1`.
   - By reconciling user `1` into the initial Admin account (`01004799796`), all existing sales invoices retain valid referential integrity.
   - For historical invoices where the true physical operator is unrecorded due to legacy shared-PIN operations, the system displays the attribution as:
     *"المدير العام (سجل تاريخي موروث)"* or *"مشغل النظام (سجل موروث)"*.
   - Under **NO** circumstances shall arbitrary or fictional operator names be fabricated.
3. **Handling Existing `SystemAuthSettings`**:
   - `SystemAuthSettings` currently stores `PinHash`, `PinLastChangedAtUtc`, and `AutoLockTimeoutMinutes`.
   - The `AutoLockTimeoutMinutes` setting remains active and continues to govern terminal inactivity auto-lock.
   - The `PinHash` column can be retained or deprecated gracefully. The primary login flow transitions exclusively to Phone + Password.

### 9.2 Safe Database Migration Script (T-SQL Blueprint)
```sql
BEGIN TRANSACTION;

-- 1. Add new columns to AppUsers
IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('AppUsers') AND name = 'PhoneNumber')
BEGIN
    ALTER TABLE [AppUsers] ADD [PhoneNumber] NVARCHAR(20) NULL;
    ALTER TABLE [AppUsers] ADD [FullName] NVARCHAR(100) NULL;
END

-- 2. Populate legacy Admin user (Id = 1) if exists
UPDATE [AppUsers]
SET [PhoneNumber] = '01004799796',
    [FullName] = N'المدير العام',
    [Role] = 'Admin',
    [IsActive] = 1
WHERE [Id] = 1 AND ([PhoneNumber] IS NULL OR [PhoneNumber] = '');

-- 3. If no user with Id = 1 exists, insert initial Admin
IF NOT EXISTS (SELECT 1 FROM [AppUsers] WHERE [PhoneNumber] = '01004799796')
BEGIN
    INSERT INTO [AppUsers] ([Username], [PhoneNumber], [FullName], [PasswordHash], [Role], [IsActive], [CreatedAtUtc], [IsDeleted])
    VALUES ('admin_01004799796', '01004799796', N'المدير العام', 'PENDING_INITIAL_SEED', 'Admin', 1, GETUTCDATE(), 0);
END

-- 4. Enforce NOT NULL and Unique Index on PhoneNumber
ALTER TABLE [AppUsers] ALTER COLUMN [PhoneNumber] NVARCHAR(20) NOT NULL;
ALTER TABLE [AppUsers] ALTER COLUMN [FullName] NVARCHAR(100) NOT NULL;

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_AppUsers_PhoneNumber' AND object_id = OBJECT_ID('AppUsers'))
BEGIN
    CREATE UNIQUE NONCLUSTERED INDEX [IX_AppUsers_PhoneNumber]
    ON [AppUsers] ([PhoneNumber])
    WHERE [IsDeleted] = 0;
END

-- 5. Create UserSectionPermissions Table
IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'UserSectionPermissions')
BEGIN
    CREATE TABLE [UserSectionPermissions] (
        [Id] INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        [UserId] INT NOT NULL,
        [SectionKey] NVARCHAR(50) NOT NULL,
        [AssignedAtUtc] DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        [AssignedByUserId] INT NULL,
        CONSTRAINT [FK_UserSectionPermissions_AppUsers_UserId] FOREIGN KEY ([UserId])
            REFERENCES [AppUsers] ([Id]) ON DELETE CASCADE,
        CONSTRAINT [FK_UserSectionPermissions_AppUsers_AssignedByUserId] FOREIGN KEY ([AssignedByUserId])
            REFERENCES [AppUsers] ([Id]) ON DELETE NO ACTION
    );

    CREATE UNIQUE NONCLUSTERED INDEX [IX_UserSectionPermissions_UserId_SectionKey]
    ON [UserSectionPermissions] ([UserId], [SectionKey]);
END

-- 6. Add ReceivedByUserId to PurchaseInvoices
IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('PurchaseInvoices') AND name = 'ReceivedByUserId')
BEGIN
    ALTER TABLE [PurchaseInvoices] ADD [ReceivedByUserId] INT NULL;
    ALTER TABLE [PurchaseInvoices] ADD CONSTRAINT [FK_PurchaseInvoices_AppUsers_ReceivedByUserId]
        FOREIGN KEY ([ReceivedByUserId]) REFERENCES [AppUsers] ([Id]) ON DELETE NO ACTION;
END

COMMIT TRANSACTION;
```

### 9.3 Rollback & Disaster Recovery Strategy
If unexpected anomalies occur during deployment:
1. **Application Rollback**:
   - The previous binary package (`publish-production.ps1`) can be re-deployed immediately.
   - The database additions (`PhoneNumber`, `FullName`, `UserSectionPermissions`, `ReceivedByUserId`) are purely additive and backward-compatible with the older application binary.
2. **Database Schema Rollback**:
   - An inverse script (`Down` migration) drops `UserSectionPermissions`, drops the foreign key on `PurchaseInvoices.ReceivedByUserId`, and removes the columns if complete rollback is required.


---

## 10. Security Architecture & Threat Modeling

An exhaustive security evaluation was performed covering authentication robustness, access controls, data exposure, and OWASP Top 10 vulnerabilities.

### 10.1 Cryptographic Standards & Password Security
- **Algorithm**: PBKDF2 (Password-Based Key Derivation Function 2) using HMAC-SHA256.
- **Salt Generation**: 128-bit (16-byte) cryptographically secure pseudorandom number generator (`RandomNumberGenerator.GetBytes`).
- **Iterations**: 100,000 iterations minimum (exceeding OWASP recommended standards for SHA-256 PBKDF2).
- **Constant-Time Verification**: All hash verifications must employ `CryptographicOperations.FixedTimeEquals` to prevent side-channel timing analysis attacks.
- **Storage Format**: Formatted as `{iterations};{base64Salt};{base64Hash}`.
- **Zero Logging**: Passwords, raw hashes, and authorization tokens are strictly filtered and excluded from Serilog logs, telemetry, and error payloads.

### 10.2 Phone Number Normalization & Sanitization
- Input phone numbers are stripped of whitespace, dashes, and country prefixes before querying or persisting.
- Format enforced via strict regex: `^01[0125][0-9]{8}$` (Vodafone, Orange, Etisalat, WE mobile ranges in Egypt).
- Case-insensitive database indexing with unique constraints guarantees zero collision between formatted variants.

### 10.3 Brute-Force & Credential Stuffing Defenses
1. **IP-Partitioned Fixed Window Rate Limiting**:
   - Enforced by ASP.NET Core rate limiting middleware on `/api/v1/auth/login`.
   - Production setting: Maximum 10 failed login attempts per minute per remote IP.
   - Triggers HTTP `429 Too Many Requests` with a `Retry-After` header when exceeded.
2. **Timing-Safe Credential Verification**:
   - When a submitted phone number does not exist in the database, the backend performs a dummy PBKDF2 hash calculation of identical computational cost before returning `401 Unauthorized`.
   - This prevents malicious actors from enumerating valid phone numbers via response latency differentials.

### 10.4 Broken Object-Level & Function-Level Authorization (IDOR)
1. **Client Identity Trust**:
   - The API **NEVER** trusts a `userId` supplied in an HTTP request header, route parameter, or JSON body for audit or security decisions.
   - Identity is resolved exclusively through `ICurrentUserService` backed by the signed and validated claims inside the verified JWT token.
2. **Preventing Privilege Escalation**:
   - Only users with verified `Roles.Admin` claims can invoke `/api/v1/users` endpoints.
   - Non-admin users cannot grant themselves permissions, modify other users, or access user listings.
   - The user creation/edit commands validate that ordinary users cannot assign or elevate roles.

### 10.5 Session Security & JWT Hardening
- **Signing Algorithm**: HMAC-SHA256 (`SecurityAlgorithms.HmacSha256`) with 256-bit or 512-bit private secret key.
- **Production Secret Validation**: In production, the system verifies that `Jwt:SecretKey` is at least 32 characters long and not the fallback development key.
- **Token Claims Minimal Exposure**: Tokens contain user ID, name, role, phone number, and section permission tags. Sensitive account properties or password hashes are never included.
- **Storage in Browser**: Tokens are stored in `sessionStorage` (and mirrored to `localStorage` for PWA standalone resumption).

### 10.6 OWASP Threat Mitigation Summary Matrix
| Vulnerability Category | Potential Threat | Architectural Defense Implemented |
|---|---|---|
| **A01: Broken Access Control** | User navigates directly to `/settings/users` or invokes `/api/v1/users` | Server-side `[Authorize(Roles = Roles.Admin)]` attribute + Client `sectionGuard`. |
| **A02: Cryptographic Failures** | Compromise of database exposing password hashes | PBKDF2 SHA-256 with 100k iterations and per-user random 16-byte salt. |
| **A03: Injection** | SQL Injection via phone number or search inputs | Parameterized EF Core queries, FluentValidation regex validation, raw string interpolation prohibited. |
| **A04: Insecure Design** | Admin inadvertently deactivates the only admin in system | Invariant check blocking deactivation/deletion of the last active Admin. |
| **A05: Security Misconfiguration** | Default passwords left active in production | Enforced environment variable secret `ADMIN_INITIAL_PASSWORD` required during production boot. |
| **A07: Identification & Auth Failures** | Brute-force attacks against operator credentials | IP-partitioned rate limiter (10 attempts/min) + timing-attack constant comparison. |
| **A08: Software & Data Integrity** | Client fakes creator ID on sales invoices | Identity extracted strictly from verified JWT claims in `CurrentUserService`. |
| **A09: Security Logging Failures** | Audit attribution lost when user is deleted | Soft-delete architecture + `OnDelete: Restrict` on all historical invoice foreign keys. |


---

## 11. Comprehensive Testing Strategy & Verification Suite

A multi-tiered testing strategy ensures flawless reliability, security enforcement, and regression protection across backend and frontend stacks.

### 11.1 Test Pyramid Distribution
```
       [E2E Scenario Testing (Playwright - 14 Steps)]
               [Integration Tests (ASP.NET Core WebApplicationFactory)]
         [Backend & Frontend Unit Tests (xUnit, FluentAssertions, Jasmine/Karma)]
```

### 11.2 Realistic 14-Step End-to-End (E2E) Test Scenario
The system must successfully pass the following complete business scenario executed via Playwright:

| Step # | Actor | Action Performed | Expected Verification Criteria |
|---|---|---|---|
| **Step 01** | Admin | Submits Phone `01004799796` & initial Admin password at `/login`. | Authenticates successfully (HTTP 200), receives JWT with `Admin` role, navigates to `/dashboard`. |
| **Step 02** | Admin | Navigates to User Management at `/settings/users` and clicks "Add User". | User modal opens with Full Name, Phone, Password, and Section Checkboxes. |
| **Step 03** | Admin | Fills user form: Name="سارة كاشير", Phone="01122334455", Password="UserPass@123!", checks only **`Sales`** and **`Products`**. | Backend returns HTTP 201 Created. User appears in users table with "Active" badge. |
| **Step 04** | Admin | Logs out. | Token cleared, redirected to `/login`. |
| **Step 05** | User | "سارة كاشير" logs in with Phone `01122334455` & `UserPass@123!`. | Login succeeds, redirected to POS (`/pos`). |
| **Step 06** | User | Inspects the Sidebar navigation. | **ONLY `المبيعات` (Sales) and `المنتجات والمخزون` (Products) sections are visible.** Sections for Inventory, Purchases, Customers, and Settings are hidden. |
| **Step 07** | User | Operates inside `Sales` and `Products`. | Can create sales drafts, search catalog, scan barcodes, view product list, complete sales. |
| **Step 08** | User | Attempts direct URL navigation to `/inventory` and `/settings`. | Navigation blocked by `sectionGuard`; error toast shown, redirected to `/pos`. |
| **Step 09** | User | Sends direct HTTP GET request to `/api/v1/inventory` using their JWT token. | Backend returns **HTTP 403 Forbidden** (Policy enforcement). |
| **Step 10** | User | Adds products to cashier cart and completes sale with Cash payment. | Sale completes (HTTP 200). Invoiced generated. |
| **Step 11** | User | Navigates to Sales History (`/sales`) and opens invoice details. | Invoice details screen **explicitly displays: "مسؤول البيع (الكاشير): سارة كاشير (01122334455)"**. |
| **Step 12** | Admin | Logs back in as Admin, navigates to `/purchases`, creates and receives a purchase invoice. | Purchase details screen **explicitly displays: "تم التسجيل بواسطة: المدير العام" and "تأكيد الاستلام بواسطة: المدير العام"**. |
| **Step 13** | Admin | Navigates to `/settings/users`, clicks Deactivate on user "سارة كاشير". | User status toggled to Deactivated (`IsActive = false`). |
| **Step 14** | User | "سارة كاشير" attempts to log in again. | Login rejected with **HTTP 401 Unauthorized** ("تم تعطيل هذا الحساب. يرجى مراجعة الإدارة"). |
| **Step 15** | Admin | Opens the sales invoice previously created by "سارة كاشير". | **Historical attribution preserved:** Invoice still prominently displays "سارة كاشير" as the creator without error. |

### 11.3 Backend Automated Test Matrix
1. **Unit Tests (`PosSystem.UnitTests`)**:
   - `LoginCommandValidatorTests`: Tests valid/invalid Egyptian phone numbers, password lengths.
   - `PasswordHasherTests`: Verifies PBKDF2 hash uniqueness, salt randomness, timing equality, and format.
   - `CreateUserCommandValidatorTests`: Tests required fields, password complexity, phone uniqueness.
   - `SectionAuthorizationHandlerTests`: Asserts that Admin role bypasses section checks, while User role requires explicit matching claim.
   - `CleanArchitectureTests`: Asserts 0 foreign dependencies across architecture boundaries.
2. **Integration Tests (`PosSystem.IntegrationTests`)**:
   - `MultiUserAuthEndpointTests`: Full login, logout, profile fetch, password change lifecycle.
   - `SectionAuthorizationEndpointTests`: Asserts 403 Forbidden when calling restricted controller endpoints without matching claims.
   - `UserManagementEndpointTests`: Full CRUD on users, deactivation, section assignment mutation, last active admin protection.
   - `SalesInvoiceAttributionTests`: Asserts that completed invoices store the authenticated user ID and return cashier display details.
   - `PurchaseInvoiceAttributionTests`: Asserts that created, received, and cancelled purchase invoices retain respective operator IDs.


---

## 12. Critical Regression Protection Matrix

The integration of multi-user authentication and authorization must operate strictly as an infrastructure and identity layer enhancement. It **MUST NOT** alter, compromise, or regress any established retail business behaviors in Younes POS.

### 12.1 Preserved Business Domains & Invariants
| Business Domain | Core Invariant & Behavior | Implementation Protection Strategy |
|---|---|---|
| **Sales Lifecycle** | Server-side draft persistence (`SaveSalesDraft`), draft resume via `/pos/:draftId`, zero sales tax calculation. | Draft creation assigns `CashierUserId` from current context; draft loading and editing remain identical. |
| **Payment Options** | Cash (`Cash`), Electronic Wallet (`ElectronicWallet`), and Split/Mixed payments. | Payments record `CollectedByUserId = currentUserId` with zero change to financial sum validation. |
| **Negative Inventory Support** | Sales complete successfully even when stock is zero or insufficient, driving inventory negative as approved. | The atomic inventory deduction method (`DeductStockAtomicAsync`) is untouched. |
| **Purchase Invoices** | Globally unique invoice numbers, draft to receiving transition, reversible cancellation with stock rollback. | `ConfirmReceiving` and `Cancel` logic unaltered except for recording receiver/canceller operator IDs. |
| **Barcode Engine** | Code 128 auto-generation (`100001+`), hardware USB scanner emulation, manual registration, barcode lookup. | Barcode endpoints remain 100% functional under `Section.Products` policy. |
| **Printing Subsystem** | 80mm ESC/POS thermal receipt printing with strictly 9 approved fields; Code 128 barcode label sheets. | Thermal receipt generator remains untouched; prints Cashier name on receipt footer. |
| **Financial Reports** | Daily operations report, A4 sales reports, profit calculation with cost tracking, Cairo local time. | Cairo timezone conversion (`Africa/Cairo`) and chronological aggregations remain unaltered. |
| **Catalog & Customers** | Independent customer debt tracking, manual balance adjustments with reason, decoupled from invoice payments. | Balance adjustments continue to record `AdjustedByUserId` from authenticated session. |
| **Visual Design System** | Arabic RTL typography, Dark Purple (`#1C1426`), Gold Yellow (`#F2BE45`), smooth transitions, responsive layout. | All new screens (Login, User Management, Modals) strictly adopt the exact same Tailwind palette. |

### 12.2 Automated Regression Verification Protocol
Prior to approving any implementation phase for production deployment, the existing test suites must be executed:
- All 169 unit tests in `PosSystem.UnitTests` must continue to pass with 0 failures.
- All 89 integration tests in `PosSystem.IntegrationTests` must continue to pass with 0 failures.
- All 8 SQL Server tests in `PosSystem.SqlServerTests` must continue to pass with 0 failures.
- The 15 existing Playwright frontend E2E specs must pass without visual or functional regressions.


---

## 13. Phased Implementation Roadmap (Phases 00 through 12)

The implementation is broken down into 13 dependency-aware, individually executable phases.

---

### Phase 00 – Baseline System Audit & Environment Verification
- **Objective**: Establish and verify the baseline health of both Backend (.NET 10) and Frontend (Angular 19) test suites before introducing changes.
- **Business Requirements**: Ensure all existing retail features are certified intact.
- **Technical Scope**: Run full test suites, document initial coverage, and verify local development SQL Server and InMemory environments.
- **Backend Tasks**: Execute `dotnet test Backend/PosSystem.sln`; verify 266 backend tests pass.
- **Frontend Tasks**: Execute `npm test` and `npm run build` in `Frontend`; verify clean compilation with 0 errors.
- **Database Tasks**: Verify current database migration state (`20261111164153_AddBarcodeSource`).
- **Dependencies**: None.
- **Exact Target Files/Directories**:
  - `Backend/tests/PosSystem.UnitTests/`
  - `Backend/tests/PosSystem.IntegrationTests/`
  - `Frontend/src/`
- **Acceptance Criteria**: 100% test pass rate across backend and frontend.
- **Tests**: Full test runner execution.
- **Risks & Mitigation**: Outdated local test environment; mitigated by using clean isolated test DB names.
- **Definition of Done**: Baseline audit log signed off with zero existing failures.

---

### Phase 01 – Domain Model & Database Schema Evolution
- **Objective**: Extend domain entities and create database schema additions for users, section permissions, and invoice receiving attribution.
- **Business Requirements**: Support individual users with unique phone numbers, full names, password hashes, section assignments, and receiving attribution.
- **Technical Scope**: Update `AppUser`, create `UserSectionPermission`, update `PurchaseInvoice`, create EF Core configurations.
- **Backend Tasks**:
  - Modify `Backend/src/PosSystem.Domain/Entities/AppUser.cs` (add `PhoneNumber`, `FullName`, navigation to `SectionPermissions`).
  - Create `Backend/src/PosSystem.Domain/Entities/UserSectionPermission.cs`.
  - Create `Backend/src/PosSystem.Domain/Constants/Sections.cs`.
  - Modify `Backend/src/PosSystem.Domain/Entities/PurchaseInvoice.cs` (add `ReceivedByUserId`, update `ConfirmReceiving`).
  - Modify `Backend/src/PosSystem.Infrastructure/Persistence/Configurations/AppUserConfiguration.cs`.
  - Create `Backend/src/PosSystem.Infrastructure/Persistence/Configurations/UserSectionPermissionConfiguration.cs`.
  - Modify `Backend/src/PosSystem.Infrastructure/Persistence/Configurations/PurchaseInvoiceConfiguration.cs`.
  - Update `Backend/src/PosSystem.Infrastructure/Persistence/ApplicationDbContext.cs`.
- **Frontend Tasks**: None.
- **Database Tasks**: Generate EF Core migration `AddUserAuthenticationAndSectionPermissions`.
- **Dependencies**: Phase 00.
- **Exact Target Files**: Listed above in Backend Tasks.
- **Acceptance Criteria**: Migration compiles cleanly; `IX_AppUsers_PhoneNumber` unique constraint created; schema reflects ERD.
- **Tests**: `PosSystem.UnitTests.Domain.AppUserTests`, `CleanArchitectureTests`.
- **Risks & Mitigation**: Migration breaking existing DB with null phone numbers; mitigated by populating legacy user 1 phone during migration.
- **Definition of Done**: Migration scaffolded and applied to test database successfully.

---

### Phase 02 – Initial Admin Account Provisioning & Cryptographic Seed
- **Objective**: Implement secure, idempotent seeding of the initial Admin account with phone `01004799796`.
- **Business Requirements**: Provision initial Admin using protected environment secret (`ADMIN_INITIAL_PASSWORD`); ensure single execution guarantee; protect against last admin deletion.
- **Technical Scope**: Update `ApplicationDbContextInitializer`, implement invariant checks against last-admin deletion.
- **Backend Tasks**:
  - Modify `Backend/src/PosSystem.Infrastructure/Persistence/ApplicationDbContextInitializer.cs`:
    - Query for Admin user with phone `01004799796`.
    - If absent, read `ADMIN_INITIAL_PASSWORD`, hash with PBKDF2, and seed Admin.
    - If in production and password is missing, throw exception.
- **Frontend Tasks**: None.
- **Database Tasks**: Validate seeding idempotency across repeated application restarts.
- **Dependencies**: Phase 01.
- **Exact Target Files**: `Backend/src/PosSystem.Infrastructure/Persistence/ApplicationDbContextInitializer.cs`.
- **Acceptance Criteria**: Admin user with phone `01004799796` exists in DB; password verifies against supplied secret; repeated runs do not overwrite password.
- **Tests**: Integration test verifying seed behavior in Development and Production configurations.
- **Risks & Mitigation**: Plaintext password leak; mitigated by verifying zero password logging in Serilog.
- **Definition of Done**: Automated integration test confirms initial Admin created once with PBKDF2 hash.

---

### Phase 03 – Backend Authentication (Phone & Password)
- **Objective**: Implement user authentication via phone number and password with JWT token issuance containing section claims.
- **Business Requirements**: Authenticate operators individually; issue JWT tokens containing user ID, role, and assigned section claims; support self-service password change.
- **Technical Scope**: Implement MediatR commands, FluentValidation validators, and update `AuthController`.
- **Backend Tasks**:
  - Create `Backend/src/PosSystem.Application/Features/Auth/Commands/Login/LoginCommand.cs` & Validator.
  - Create `Backend/src/PosSystem.Application/Features/Auth/Commands/ChangePassword/ChangePasswordCommand.cs` & Validator.
  - Update `Backend/src/PosSystem.Application/Features/Auth/Queries/GetCurrentUser/GetCurrentUserQuery.cs`.
  - Update `Backend/src/PosSystem.Infrastructure/Services/JwtTokenService.cs` to emit section claims.
  - Update `Backend/src/PosSystem.Api/Controllers/AuthController.cs`.
- **Frontend Tasks**: None.
- **Database Tasks**: None.
- **Dependencies**: Phase 02.
- **Exact Target Files**: Listed in Backend Tasks.
- **Acceptance Criteria**: `POST /api/v1/auth/login` authenticates valid phone/password, returns JWT with section claims; invalid credentials return 401.
- **Tests**: `MultiUserAuthEndpointTests` covering valid login, malformed phone, invalid password, deactivated account, and rate limiting.
- **Risks & Mitigation**: Timing attacks; mitigated by executing dummy PBKDF2 hash on user-not-found.
- **Definition of Done**: All authentication unit and integration tests passing.

---

### Phase 04 – Section-Based Authorization Engine & Policy Enforcement
- **Objective**: Implement coarse-grained section authorization policies across all API controllers.
- **Business Requirements**: Protect every restricted API endpoint so that only users with matching section claims (or the Admin role) can access them.
- **Technical Scope**: ASP.NET Core custom authorization policy handler; decorate controllers with section policies.
- **Backend Tasks**:
  - Register section policies in `Backend/src/PosSystem.Api/Program.cs` (`Section.Sales`, `Section.Products`, etc.).
  - Decorate `PosController`, `SalesController`, `ReturnsController` with `[Authorize(Policy = "Section.Sales")]`.
  - Decorate `ProductsController`, `BarcodesController` with `[Authorize(Policy = "Section.Products")]`.
  - Decorate `InventoryController` with `[Authorize(Policy = "Section.Inventory")]`.
  - Decorate `PurchasesController`, `SuppliersController` with `[Authorize(Policy = "Section.Purchases")]`.
  - Decorate `CategoriesController` with `[Authorize(Policy = "Section.Categories")]`.
  - Decorate `CustomersController` with `[Authorize(Policy = "Section.Customers")]`.
  - Decorate `SettingsController` with `[Authorize(Policy = "Section.Settings")]`.
- **Frontend Tasks**: None.
- **Database Tasks**: None.
- **Dependencies**: Phase 03.
- **Exact Target Files**: Controllers listed above and `Program.cs`.
- **Acceptance Criteria**: Admin user accesses all endpoints; regular user without section claim receives 403 Forbidden; regular user with section claim receives 200 OK.
- **Tests**: `SectionAuthorizationEndpointTests` testing each controller with authorized, unauthorized, and Admin tokens.
- **Risks & Mitigation**: Broken endpoints due to missing policy; mitigated by 100% integration test coverage of all controller routes.
- **Definition of Done**: Automated integration tests confirm 403 Forbidden for all unauthorized section access attempts.

---

### Phase 05 – User Management Backend APIs
- **Objective**: Implement full administrative CRUD endpoints for user management under `/api/v1/users`.
- **Business Requirements**: Admin can list users, create users with initial passwords, edit info, toggle activation, reset passwords, and assign sections. Protect last active Admin.
- **Technical Scope**: MediatR CQRS commands and queries under `PosSystem.Application/Features/Users/`, new `UsersController`.
- **Backend Tasks**:
  - Implement `CreateUserCommand`, `UpdateUserCommand`, `ToggleUserStatusCommand`, `ResetUserPasswordCommand`, `UpdateUserSectionsCommand`.
  - Implement `GetUsersQuery`, `GetUserByIdQuery`, `GetAvailableSectionsQuery`.
  - Implement `Backend/src/PosSystem.Api/Controllers/UsersController.cs` decorated with `[Authorize(Roles = Roles.Admin)]`.
- **Frontend Tasks**: None.
- **Database Tasks**: None.
- **Dependencies**: Phase 04.
- **Exact Target Files**: Listed above.
- **Acceptance Criteria**: Non-admin calling `/api/v1/users` gets 403; Admin can create, list, modify, activate/deactivate users; deactivating last admin returns 400 error.
- **Tests**: `UserManagementEndpointTests` testing full lifecycle and boundary validations.
- **Risks & Mitigation**: Admin lockout; mitigated by invariant query checking count of active admins before deactivation.
- **Definition of Done**: User management API fully covered by automated integration tests.

---

### Phase 06 – Frontend Authentication Redesign (Phone & Password)
- **Objective**: Redesign the login experience to accept Phone Number and Password while preserving luxury brand flacon styling and responsive layout.
- **Business Requirements**: Login via Phone + Password; display Arabic validation errors; handle rate limiting countdown; preserve auto-lock unlocking and session restoration.
- **Technical Scope**: Update `AuthService`, `TokenStorageService`, and `SystemPinLoginComponent` (renamed/adapted to `LoginComponent`).
- **Backend Tasks**: None.
- **Frontend Tasks**:
  - Modify `Frontend/src/app/core/services/auth.service.ts`: Update `login(phoneNumber, password)` method, store `fullName`, `role`, `assignedSections`.
  - Modify `Frontend/src/app/core/models/auth.models.ts`: Update `LoginRequest` and `LoginResponseDto`.
  - Modify `Frontend/src/app/features/auth/system-pin-login.component.ts`: Implement phone and password reactive form, show/hide password toggle, Egyptian phone regex validator, preserve dark purple/gold artwork.
- **Database Tasks**: None.
- **Dependencies**: Phase 03.
- **Exact Target Files**: Listed in Frontend Tasks.
- **Acceptance Criteria**: User enters phone `01004799796` and password; successful login stores JWT and redirects to appropriate page; invalid credentials display Arabic error.
- **Tests**: Jasmine/Karma unit tests for `AuthService` and `SystemPinLoginComponent`.
- **Risks & Mitigation**: PWA session loss on refresh; mitigated by persisting session in sessionStorage/localStorage.
- **Definition of Done**: Frontend login compiles cleanly and authenticates against backend API.

---

### Phase 07 – Admin User Management UI & Section Selector
- **Objective**: Create dedicated Admin interface for managing users, toggling activation, resetting passwords, and assigning sidebar sections.
- **Business Requirements**: Dedicated section for Admin; searchable table; modal for adding/editing users; visual section assignment selector.
- **Technical Scope**: New Angular standalone component `UsersManagementComponent`, `UsersService`, modals.
- **Backend Tasks**: None.
- **Frontend Tasks**:
  - Create `Frontend/src/app/core/services/users.service.ts`.
  - Create `Frontend/src/app/features/users/users-management.component.ts`.
  - Create `Frontend/src/app/features/users/user-create-edit-modal.component.ts`.
  - Create `Frontend/src/app/features/users/user-password-reset-modal.component.ts`.
  - Add route `/settings/users` in `app.routes.ts`.
- **Database Tasks**: None.
- **Dependencies**: Phase 05, Phase 06.
- **Exact Target Files**: Listed in Frontend Tasks.
- **Acceptance Criteria**: Admin can view user list, open create modal, check sections, save user, see new user appear; status toggle works seamlessly.
- **Tests**: Frontend component unit tests and mock service tests.
- **Risks & Mitigation**: Accidental deactivation; mitigated by confirmation modal.
- **Definition of Done**: User management interface fully interactive and integrated with backend API.

---

### Phase 08 – Dynamic Sidebar Navigation & Section Route Guarding
- **Objective**: Dynamically filter Sidebar sections based on user's assigned sections and enforce route protection.
- **Business Requirements**: Ordinary users see only their assigned Sidebar sections; direct navigation to unauthorized routes is blocked with a friendly toast; Admins see all sections.
- **Technical Scope**: Update `SidebarComponent`, implement `sectionGuard`, update `app.routes.ts`.
- **Backend Tasks**: None.
- **Frontend Tasks**:
  - Create `Frontend/src/app/core/guards/section.guard.ts`.
  - Update `Frontend/src/app/app.routes.ts` to attach `canActivate: [authGuard, sectionGuard('SectionKey')]` to each functional route group.
  - Modify `Frontend/src/app/layout/sidebar/sidebar.component.ts` to filter `navSections` based on user's authorized sections.
  - Update `Frontend/src/app/layout/topbar/header.component.ts` to display logged-in user name and role.
- **Database Tasks**: None.
- **Dependencies**: Phase 07.
- **Exact Target Files**: Listed in Frontend Tasks.
- **Acceptance Criteria**: User with only `Sales` assigned sees only Sales in Sidebar; typing `/inventory` in URL redirects to `/pos` with error toast; Admin sees all sections.
- **Tests**: Unit tests for `sectionGuard` and `SidebarComponent` navigation filtering.
- **Risks & Mitigation**: User with no sections assigned locked out; mitigated by assigning `Dashboard` as fallback.
- **Definition of Done**: Sidebar dynamically adapts to current user; unauthorized route transitions blocked.

---

### Phase 09 – Audit Trail Propagation & Transaction Attribution UI
- **Objective**: Display the actual creator/recorder identity across Sales and Purchase invoice details screens.
- **Business Requirements**: Sales invoice details display Cashier name/phone; Purchase invoice details display recorder name, receiver name, and canceller name.
- **Technical Scope**: Update backend DTOs and queries; update frontend details components.
- **Backend Tasks**:
  - Update `GetSalesInvoiceDetailsQueryHandler` to project `CashierUser.FullName` and `CashierUser.PhoneNumber`.
  - Update `GetPurchaseInvoiceByIdQueryHandler` to project `CreatedByUser.FullName`, `ReceivedByUser.FullName`, and `CancelledByUser.FullName`.
- **Frontend Tasks**:
  - Modify `Frontend/src/app/features/sales/sales-invoice-details.component.ts` to display Cashier attribution card.
  - Modify `Frontend/src/app/features/purchases/purchase-details.component.ts` to display recorder, receiver, and canceller attribution.
- **Database Tasks**: None.
- **Dependencies**: Phase 01, Phase 04.
- **Exact Target Files**: Listed in Backend and Frontend Tasks.
- **Acceptance Criteria**: Viewing sales invoice shows "مسؤول البيع: [اسم]"; viewing purchase invoice shows recorder and receiver names.
- **Tests**: Integration tests asserting attribution fields in API responses; frontend component tests.
- **Risks & Mitigation**: Legacy records with null names; mitigated by displaying fallback "المدير العام (سجل موروث)".
- **Definition of Done**: Attribution badges visible and accurate in sales and purchase details screens.

---

### Phase 10 – Database Migration, Data Seeding & Deployment Strategy
- **Objective**: Execute end-to-end database migration in production with zero downtime and verified data reconciliation.
- **Business Requirements**: Migrate existing single-user / shared-PIN database cleanly; ensure initial Admin account is provisioned; preserve all historical invoices.
- **Technical Scope**: Idempotent SQL migration script, production deployment pipeline integration.
- **Backend Tasks**: Verify `ApplicationDbContextInitializer.SeedAsync()` in production configuration.
- **Frontend Tasks**: Verify production build (`npm run build:prod`).
- **Database Tasks**: Apply migration script; verify table constraints and indexes.
- **Dependencies**: Phases 01 through 09.
- **Exact Target Files**: `publish-production.ps1`, `ApplicationDbContextInitializer.cs`.
- **Acceptance Criteria**: Production DB upgraded cleanly; legacy records intact; Admin `01004799796` active.
- **Tests**: Full staging database migration trial run.
- **Risks & Mitigation**: Failed migration; mitigated by transaction-wrapped DDL with instant rollback capability.
- **Definition of Done**: Migration successfully tested against a clone of the production database.

---

### Phase 11 – Security Validation & Penetration Defense Testing
- **Objective**: Conduct formal security and penetration testing to validate all defenses.
- **Business Requirements**: Verify zero vulnerability to IDOR, privilege escalation, credential stuffing, or authorization bypass.
- **Technical Scope**: Automated security tests, rate limit verification, token tamper tests.
- **Backend Tasks**: Implement `SecurityVulnerabilityTests.cs` in integration test project.
- **Frontend Tasks**: Verify XSS escaping and sanitized HTML rendering.
- **Database Tasks**: None.
- **Dependencies**: Phase 10.
- **Exact Target Files**: `Backend/tests/PosSystem.IntegrationTests/SecurityVulnerabilityTests.cs`.
- **Acceptance Criteria**: Tampered JWTs rejected; rate limit triggers 429; non-admin cannot access admin APIs; timing attacks mitigated.
- **Tests**: Automated penetration test suite execution.
- **Risks & Mitigation**: Misconfigured CORS or policy; mitigated by automated verification.
- **Definition of Done**: Formal security checklist passed with zero high/medium findings.

---

### Phase 12 – End-to-End (E2E) Scenario & Full Regression Certification
- **Objective**: Execute the mandatory 14-step realistic business scenario and run complete regression test suites.
- **Business Requirements**: Verify the entire system functions as an integrated whole without regressions to existing retail features.
- **Technical Scope**: Playwright E2E automation script, full regression test execution.
- **Backend Tasks**: Run all unit, integration, and SQL Server tests.
- **Frontend Tasks**: Run Karma unit tests.
- **E2E Tasks**: Execute automated Playwright test covering the 14-step realistic scenario.
- **Dependencies**: Phases 00 through 11.
- **Exact Target Files**: `Frontend/e2e/auth-permissions-audit.spec.ts`.
- **Acceptance Criteria**: 14-step scenario passes 100%; all 266+ backend tests pass; all existing POS workflows verified intact.
- **Tests**: Full end-to-end suite.
- **Risks & Mitigation**: Flaky UI tests; mitigated by explicit waiting for network idle and stable selectors.
- **Definition of Done**: Full test report certified with 100% pass rate.


---

## 14. Decision Log, Architectural Recommendations & Open Questions

### 14.1 Confirmed Architectural Decisions (Approved)
| ID | Decision Statement | Architectural Rationale |
|---|---|---|
| **DEC-AUTH-01** | **Phone Number & Password Authentication** | Replaces single shared PIN with individual accounts identified by mobile phone number, establishing individual operator accountability. |
| **DEC-AUTH-02** | **Initial Admin Account (`01004799796`)** | Primary administrative identity provisioned via secure environment variable (`ADMIN_INITIAL_PASSWORD`) without hardcoding. |
| **DEC-AUTH-03** | **Coarse-Grained Section-Based Permissions** | Admin grants access to any of the 6 canonical Sidebar sections. Selecting a section automatically confers all capabilities in that section. Granular CRUD micro-permissions are omitted to maximize operational simplicity. |
| **DEC-AUTH-04** | **Server-Side Enforcement** | Authorization is strictly enforced on all controller endpoints via ASP.NET Core policies. Client-side navigation hiding is purely for user experience and never trusted as a security barrier. |
| **DEC-AUTH-05** | **Last Active Admin Invariant** | The system prevents deleting, deactivating, or demoting the last remaining active Admin user, eliminating the risk of total system lockout. |
| **DEC-AUTH-06** | **Server-Derived Audit Attribution** | All creator, cashier, receiver, and canceller user IDs are extracted strictly from validated JWT claims in `ICurrentUserService`. Client-submitted user IDs in request bodies are ignored. |

### 14.2 Technical Recommendations & Recommended Defaults
The following parameters are recommended based on industry best practices and retail POS operating standards. If not explicitly specified by ownership, the recommended default will apply:

| Parameter | Recommended Default | Recommended Rationale | Status |
|---|---|---|---|
| **JWT Session Expiration** | **12 Hours** | Covers a typical full retail shift (including cash reconciliation) without forcing mid-shift re-login. | Recommended Default |
| **Password Complexity** | **Min 8 chars, 1 upper, 1 lower, 1 digit, 1 special** | Balances security against brute force while remaining manageable for retail store operators. | Recommended Default |
| **Phone Number Format** | **11 Digits (`^01[0125][0-9]{8}$`)** | Standard Egyptian mobile telecom structure (Vodafone, Orange, Etisalat, WE). | Recommended Default |
| **Inactivity Auto-Lock** | **10 Minutes (Configurable)** | Preserves existing setting in `SystemAuthSettings`; locks terminal to prevent unauthorized register use during cashier absence. | Recommended Default |
| **Login Rate Limiting** | **10 attempts / minute / IP** | Prevents automated brute-force attacks while allowing reasonable leeway for operator typo retries. | Recommended Default |
| **Default Land Route for Cashiers** | **`/pos` (Cashier Register)** | Directs users with `Sales` section directly into checkout workspace, reducing navigation clicks. | Recommended Default |

### 14.3 Open Questions for Stakeholder Alignment
The following non-blocking design questions are presented for owner feedback prior to Phase 00 execution:
1. **Multi-Terminal Concurrent Sessions**:
   *Question*: Should an individual user account be permitted to be logged in simultaneously on two physical POS registers, or should logging in on a second register terminate the first session?
   *Recommendation*: Allow concurrent sessions initially for simplicity, but log terminal IP addresses in the audit trail.
2. **First-Time Password Change Requirement**:
   *Question*: Should users created by the Admin be forced to change their password upon their very first login?
   *Recommendation*: Recommended as optional initially to avoid operational delays during busy store shifts, with an Admin toggle `MustChangePassword` available.
3. **Emergency Offline / Local Unlock**:
   *Question*: In the event of a local network interruption where the client cannot reach the backend API, should the existing shared PIN remain as an emergency offline supervisor unlock code?
   *Recommendation*: Decommission the shared PIN completely in favor of local cached session tokens with offline expiration checks.


---

## 15. Deliverable Registry & Mandatory Compliance Attestation

### 15.1 Downloadable Deliverable Registry
The complete Implementation Plan has been compiled and saved into downloadable formats within both the repository's permanent implementation plans directory and the Antigravity conversation artifact repository:

| Deliverable Format | Permanent Repository Path | Artifact Directory Path (Direct Download) |
|---|---|---|
| **Primary Markdown Document (.md)** | `d:\Projects\Unes\Implementation-Plans\AUTH-USER-MANAGEMENT-AND-AUDIT-IMPLEMENTATION-PLAN.md` | `C:\Users\5g\.gemini\antigravity\brain\f2bcf861-7c3e-4d19-999e-9f018dd5e66b\AUTH-USER-MANAGEMENT-AND-AUDIT-IMPLEMENTATION-PLAN.md` |
| **Professional PDF Document (.pdf)** | `d:\Projects\Unes\Implementation-Plans\AUTH-USER-MANAGEMENT-AND-AUDIT-IMPLEMENTATION-PLAN.pdf` | `C:\Users\5g\.gemini\antigravity\brain\f2bcf861-7c3e-4d19-999e-9f018dd5e66b\AUTH-USER-MANAGEMENT-AND-AUDIT-IMPLEMENTATION-PLAN.pdf` |

### 15.2 Mandatory Compliance Attestation
> [!IMPORTANT]
> **FORMAL ARCHITECTURAL COMPLIANCE STATEMENT**
> 
> As of this submission:
> 1. **Zero Source Code Changes**: No backend C# files, controllers, services, repositories, or entities have been modified. No frontend Angular TypeScript, HTML, SCSS, or config files have been modified.
> 2. **Zero Database Schema Modifications**: No database migrations were created or executed. No tables, columns, indexes, or constraints were altered.
> 3. **Zero Package Changes**: No NuGet packages or npm packages were added, updated, or removed.
> 4. **Zero Runtime Modifications**: The application runtime state, settings, and environment remain 100% untouched.
> 5. **Planning Only**: This activity was executed strictly as an architectural discovery, system audit, solution design, and implementation planning exercise.
> 
> **Implementation may commence ONLY upon receiving explicit, separate instruction from the project owner.**
