# Phase 00 — Project Setup & Clean Architecture Foundation
`Implementation Plans/Backend/Phase-00-Project-Setup-and-Architecture/IMPLEMENTATION-PLAN.md`
**Store Business Identity**: Younes Perfumes & Cosmetics — يونس للعطور ومستحضرات التجميل
**Target Framework Baseline**: .NET 10 LTS (`net10.0`) | C# 13

## 1. Phase Overview
Phase 00 establishes the structural, architectural, and operational baseline for the entire POS backend system for **Younes Perfumes & Cosmetics**. It configures the **.NET 10 LTS** solution with its four distinct projects (`Domain`, `Application`, `Infrastructure`, `Api`), defines the shared kernel, sets up standardized error handling (RFC 7807), and configures OpenAPI / Swagger documentation. Completing this phase guarantees that subsequent feature phases build upon a modern, decoupled, and consistent architecture.

---

## 2. Objectives
1. Establish a **.NET 10 LTS (`net10.0`)** solution adhering strictly to Clean Architecture (Domain-Driven Design lite).
2. Configure project references such that domain logic remains 100% pure and independent of database or external I/O libraries.
3. Implement a centralized Global Exception Handling middleware complying with RFC 7807 `ProblemDetails`.
4. Configure FluentValidation pipeline behaviors, Dependency Injection modules, and environment-driven configurations.
5. Setup OpenAPI 3.0 / Swagger documentation with JWT Bearer support.

---

## 3. Scope

### Included Work
- Creation of `Backend/PosSystem.sln` targeting `net10.0`.
- Creation of 4 core projects:
  - `PosSystem.Domain` (Class library, `net10.0`)
  - `PosSystem.Application` (Class library, `net10.0`)
  - `PosSystem.Infrastructure` (Class library, `net10.0`)
  - `PosSystem.Api` (ASP.NET Core Web API, `net10.0`)
- Creation of test projects:
  - `PosSystem.UnitTests` (`net10.0`)
  - `PosSystem.IntegrationTests` (`net10.0`)
- Shared domain primitives: `BaseEntity<T>`, `AuditableEntity`, `IAggregateRoot`, `IDomainEvent`.
- Application CQRS pipeline / service patterns, DTO envelopes, and FluentValidation behavior.
- API middleware: `GlobalExceptionHandlerMiddleware`, Serilog logging configuration, CORS policies.

### Excluded Work
- Writing business-specific entities or migrations (deferred to Phase 01+).
- Implementing UI/frontend code.
- Implementing feature endpoints.

### Modules Affected
- System-wide foundation (Cross-cutting infrastructure).

### Deliverables
- Compiling .NET 10 LTS solution with clean architecture boundaries.
- Standardized response wrappers and RFC 7807 exception handler.
- Swagger UI accessible at `/swagger`.

---

## 4. Prerequisites and Dependencies
- **Required Completed Phases**: None (Initial phase).
- **Tooling & Environment**: .NET 10 LTS SDK (verified available in runtime environment: `10.0.402`).
- **External Dependencies (Verified for net10.0 compatibility)**:
  - `MediatR` 12+
  - `FluentValidation.AspNetCore` 11+
  - `Serilog.AspNetCore` 8+
  - `Swashbuckle.AspNetCore` / `Microsoft.AspNetCore.OpenApi` 10.0+

---

## 5. Technical Analysis & Architectural Decisions

### Clean Architecture Dependency Matrix (.NET 10)
```mermaid
graph TD
    API["PosSystem.Api (net10.0)"]
    INFRA["PosSystem.Infrastructure (net10.0)"]
    APP["PosSystem.Application (net10.0)"]
    DOM["PosSystem.Domain (net10.0)"]

    API --> APP
    API --> INFRA
    INFRA --> APP
    INFRA --> DOM
    APP --> DOM
```

- **Target Framework Standardization (Decision 12)**: All project files (`.csproj`) specify `<TargetFramework>net10.0</TargetFramework>`, guaranteeing consistent assembly resolution and modern C# 13 language capabilities.
- **Inversion of Control**: The Application layer defines interfaces (`IApplicationDbContext`, `IBarcodeService`, `ITimeZoneService`, `ICurrentUserService`). The Infrastructure layer implements these interfaces. The Presentation layer binds them into the ASP.NET Core DI container.
- **Error Handling**: Custom `GlobalExceptionHandlerMiddleware` captures domain exceptions and emits uniform RFC 7807 `ProblemDetails`.

---

## 6. Database Changes
*No database changes or migrations are executed in Phase 00.*

---

## 7. Business Logic
- Architectural rule enforcement: Domain entities cannot reference external NuGet packages or IO libraries.
- Strict isolation of business logic inside Domain and Application layers.

---

## 8. API Design
Phase 00 provides the baseline health check endpoint:
- **GET `/api/health`**
  - **Auth**: Anonymous.
  - **Response 200 OK**:
    ```json
    {
      "status": "Healthy",
      "framework": ".NET 10.0",
      "timestamp": "2026-11-05T02:30:00Z",
      "version": "1.0.0"
    }
    ```

---

## 9. Implementation Tasks and Subtasks

### `TASK-00-01`: Solution & Project Initialization under .NET 10 LTS
- Initialize `Backend/PosSystem.sln` and the 4 projects targeting `net10.0`.
- Target: `dotnet build Backend/PosSystem.sln` outputs 0 warnings, 0 errors.

### `TASK-00-02`: Shared Kernel & Domain Primitives
- Create `BaseEntity<TKey>`, `AuditableEntity`, common domain exceptions.

### `TASK-00-03`: Global Exception Handling Middleware
- RFC 7807 `ProblemDetails` pipeline mapping domain exceptions to HTTP status codes.

### `TASK-00-04`: Swagger & OpenAPI 3.0 Configuration
- Configure Swagger with JWT Bearer scheme and XML comments.

---

## 10. Validation and Error Handling
- Validation pipeline validates all incoming request models via MediatR pipeline behavior before reaching handlers.

---

## 11. Security Considerations
- CORS configured with whitelist.
- Security headers registered in pipeline.
- Sensitive values bound via `IConfiguration`.

---

## 12. Testing Strategy
- Architecture Tests (`NetArchTest.Rules`) asserting `net10.0` layer isolation.
- Integration test verifying `/api/health` returns 200 OK via `WebApplicationFactory`.

---

## 13. Acceptance Criteria
1. `dotnet build Backend/PosSystem.sln` completes with 0 errors and 0 warnings targeting `net10.0`.
2. Architecture test validates Clean Architecture boundaries.
3. Global exception handler returns RFC 7807 format on unhandled exceptions.
4. Swagger UI loads at `/swagger/index.html`.

---

## 14. Definition of Done
Phase 00 is complete when the solution structure, project files targeting `net10.0`, core primitives, error handling, logging, and documentation pass all architectural tests.

---

## 15. Next Phase Handoff
Phase 00 delivers the compiling .NET 10 solution required by **Phase 01: Database Infrastructure and Identity Foundation**.
