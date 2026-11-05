# Phase 01 — Database Infrastructure & Identity Foundation
`Implementation Plans/Backend/Phase-01-Database-and-Identity-Foundation/IMPLEMENTATION-PLAN.md`
**Store Business Identity**: Younes Perfumes & Cosmetics — يونس للعطور ومستحضرات التجميل
**Target Framework Baseline**: .NET 10 LTS (`net10.0`) | Entity Framework Core 10.0

## 1. Phase Overview
Phase 01 establishes the persistence layer using Entity Framework Core 10.0 on **.NET 10 LTS**, configures database migrations against Microsoft SQL Server, sets up role-based identity (`Admin` and `Cashier`), and implements the **Settings** module (User Identity and Authentication) for **Younes Perfumes & Cosmetics**. In strict compliance with the Final Requirements Report, the Settings module is strictly scoped to basic account management: changing the authenticated user's username and password.

---

## 2. Objectives
1. Configure `ApplicationDbContext` with EF Core 10.0 Fluent API, soft-delete query filters, and audit save interceptors.
2. Establish the `AppUser` identity entity supporting `Admin` and `Cashier` roles (essential for enforcing Decision 09).
3. Implement JWT authentication for securing POS and Administrative endpoints.
4. Deliver the **Settings** module endpoints: **Change Username** and **Change Password**.
5. Create and verify the initial database migration and administrative seed data.

---

## 3. Scope

### Included Work
- EF Core 10.0 DbContext configuration in `PosSystem.Infrastructure`.
- Implementation of `AuditableEntitySaveChangesInterceptor` to automate `CreatedAtUtc` and `LastModifiedAtUtc`.
- Creation of `AppUser` entity supporting `Admin` and `Cashier` roles.
- Implementation of `IPasswordHasher<AppUser>` and `IJwtTokenService`.
- Account / Settings API endpoints:
  - `POST /api/v1/auth/login` (Authentication)
  - `POST /api/v1/auth/change-username` (Settings - REQ-SET-01)
  - `POST /api/v1/auth/change-password` (Settings - REQ-SET-02)
  - `GET /api/v1/auth/me` (Profile inspection)
- Initial database migration: `20261105_InitialIdentityAndSettings`.
- Database initializer creating default `Admin` and `Cashier` accounts.

### Excluded Work
- General store settings, receipt printing preferences, theme settings, or currency configs (strictly excluded).
- User management administration / role creation UI (report specifies basic account settings only).

### Modules Affected
- **Settings (الإعدادات)** (Section 8 of Requirements Report).
- Cross-cutting Database Infrastructure and Role Authorization.

### Deliverables
- Fully functioning EF Core 10 persistence layer targeting SQL Server.
- Secure token-based authentication and Settings endpoints for username/password changes.
- Automated tests verifying migration application, credential mutation, and role assignment.

---

## 4. Prerequisites and Dependencies
- **Required Completed Phases**: Phase 00 (Project Setup & Architecture).
- **External Dependencies (net10.0 compatible)**:
  - `Microsoft.EntityFrameworkCore.SqlServer` 10.0+
  - `Microsoft.EntityFrameworkCore.Design` 10.0+
  - `Microsoft.AspNetCore.Authentication.JwtBearer` 10.0+
  - `Microsoft.AspNetCore.Identity` 10.0+

---

## 5. Technical Analysis & Architectural Decisions
- **Role-Based Authorization (Decision 09 Prerequisite)**: The `AppUser` entity models user roles (`Admin`, `Cashier`). This enables declarative role authorization (`[Authorize(Roles = "Admin")]`) required to restrict received purchase edits and cancellations strictly to Administrators.
- **Audit Interceptor**: Entity audits (`CreatedAtUtc`, `LastModifiedAtUtc`) are automatically populated inside an EF Core `SaveChangesInterceptor`.
- **Stateless Tokens**: The backend issues signed JWTs with 8-hour expiry for cashier operational shifts.

---

## 6. Database Changes

### Entities Involved
- `AppUsers`

### Entity Schema: `AppUsers`
| Column | Type | Constraints | Default | Description |
| :--- | :--- | :--- | :--- | :--- |
| `Id` | `INT` | PK, Identity(1,1) | — | Primary Key |
| `Username` | `NVARCHAR(100)` | NOT NULL, Unique | — | Login name |
| `PasswordHash` | `NVARCHAR(500)` | NOT NULL | — | PBKDF2 hash |
| `Role` | `NVARCHAR(50)` | NOT NULL | `'Cashier'` | Role (`Admin`, `Cashier`) |
| `IsActive` | `BIT` | NOT NULL | `1` | Account status |
| `CreatedAtUtc` | `DATETIME2(7)` | NOT NULL | `GETUTCDATE()` | Creation timestamp |
| `LastModifiedAtUtc`| `DATETIME2(7)` | NULL | NULL | Last modification timestamp |

### Indexes
- `IX_AppUsers_Username` (Unique, non-clustered).

### Planned Migration
- `20261105_InitialIdentityAndSettings.cs`

---

## 7. Business Logic

### Confirmed Business Rules
1. **Change Username**:
   - Only the currently authenticated user can change their own username.
   - The new username must be unique across the entire database.
2. **Change Password**:
   - The user must provide their correct current password.
   - The new password must satisfy security constraints (min 8 characters, at least 1 digit, 1 uppercase letter).
   - The new password cannot match the current password.

---

## 8. API Design
- `POST /api/v1/auth/login` (Returns JWT token with `role` claim).
- `POST /api/v1/auth/change-username` (REQ-SET-01).
- `POST /api/v1/auth/change-password` (REQ-SET-02).
- `GET /api/v1/auth/me`.

---

## 9. Implementation Tasks and Subtasks
- `TASK-01-01`: DbContext & EF Core 10 Setup for SQL Server.
- `TASK-01-02`: AppUser Entity with `Admin` and `Cashier` roles.
- `TASK-01-03`: JWT Token Generation Service emitting role claims.
- `TASK-01-04`: Initial Database Migration & Seeding (`admin`, `cashier1`).
- `TASK-01-05`: Implement Change Username Endpoint (REQ-SET-01).
- `TASK-01-06`: Implement Change Password Endpoint (REQ-SET-02).

---

## 10. Validation and Error Handling
- Wrong current password $\to$ `400 Bad Request`.
- Username already taken $\to$ `409 Conflict`.

---

## 11. Security Considerations
- Zero storage of plain text passwords.
- Authenticated endpoints pull `UserId` strictly from claims token (`ClaimsPrincipal`).

---

## 12. Testing Strategy
- Unit tests: password hashing, validator checks.
- Integration tests: login, JWT validation, role claims, username change, password change.

---

## 13. Acceptance Criteria
1. Initial migration applies idempotently to SQL Server under .NET 10.
2. Default user can authenticate and obtain a valid JWT token with role claims.
3. Authenticated user can change username and password.
4. All integration tests pass.

---

## 14. Definition of Done
Phase 01 is complete when database migrations execute successfully, authentication and role authorization are active, and Settings endpoints pass all tests.

---

## 15. Next Phase Handoff
Phase 01 provides the working database context and security layer required by **Phase 02: Suppliers & Categories Management**.
