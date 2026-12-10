# System Architecture — Employee Portal

This document describes the architecture, security model, data design, and request flows of the **Employee Portal** (`React.js` + `ASP.NET Core Web API` + `MSSQL`).

---

## 1. High-Level System Architecture

```mermaid
flowchart LR
    subgraph Client["Frontend — React.js (Vite SPA :5173)"]
        UI["Pages: Login / Admin Add / Home / Profile"]
        AuthCtx["AuthContext & Route Guards"]
        ApiClient["Fetch API Client + JWT Interceptor"]
        UI --> AuthCtx --> ApiClient
    end

    subgraph Server["Backend — ASP.NET Core Web API (.NET 11 :5044)"]
        CORS["CORS Middleware"]
        Static["Static Files (/uploads/profiles)"]
        JwtAuth["JWT Bearer Auth + OnTokenValidated"]
        Policies["Authorization Policies (AdminOnly / EmployeeOnly / NoteOwner)"]

        subgraph Controllers["API Controllers"]
            AuthCtrl["AuthController (/api/auth)"]
            AdminCtrl["AdminEmployeesController (/api/admin/employees)"]
            ProfileCtrl["EmployeeProfileController (/api/employee/profile)"]
            NotesCtrl["EmployeeNotesController (/api/employee/notes)"]
            ActCtrl["EmployeeActivityController (/api/employee/activity)"]
        end

        subgraph Services["Application Services"]
            JwtSvc["JwtTokenService"]
            PwdSvc["PasswordService (PBKDF2)"]
            ActSvc["ActivityLogService"]
            NoteHandler["NoteOwnershipAuthorizationHandler"]
        end

        CORS --> Static --> JwtAuth --> Policies --> Controllers
        Controllers --> Services
    end

    subgraph Storage["Data & File Storage"]
        EF["Entity Framework Core"]
        MSSQL[("MSSQL LocalDB\nUpsEmployeePortalDb")]
        Disk[("Local Disk\nwwwroot/uploads/profiles")]
    end

    ApiClient -->|"HTTPS / HTTP JSON + Bearer JWT"| CORS
    ApiClient -->|"Image GET"| Static
    Controllers --> EF --> MSSQL
    ProfileCtrl --> Disk
```

---

## 2. Authentication & Authorization Sequence

```mermaid
sequenceDiagram
    actor Admin
    actor Employee
    participant FE as React SPA
    participant API as ASP.NET Web API
    participant DB as MSSQL

    Admin->>FE: Submit Admin Login
    FE->>API: POST /api/auth/admin/login
    API->>DB: Verify Admin + PBKDF2 hash
    API->>DB: Record AdminLogin in ActivityLogs
    API-->>FE: JWT (Role=Admin)

    Admin->>FE: Submit Add Employee (Name, Phone, Email, Password)
    FE->>API: POST /api/admin/employees (Bearer Admin JWT)
    API->>API: Enforce AdminOnly policy
    API->>DB: Insert Employee + Record EmployeeRegistered
    API-->>FE: 201 Created (No Admin Update/Delete CRUD)

    Employee->>FE: Submit Employee Login
    FE->>API: POST /api/auth/employee/login
    API->>DB: Verify Employee + PBKDF2 hash
    API->>DB: Record EmployeeLogin in ActivityLogs
    API-->>FE: JWT (Role=Employee)

    FE->>API: GET /api/auth/me (Verify session & permissions)
    API->>DB: OnTokenValidated checks account exists
    API-->>FE: User claims + permissions

    Employee->>FE: Home CRUD / Profile Update / Picture Upload
    FE->>API: /api/employee/* (Bearer Employee JWT)
    API->>API: Enforce EmployeeOnly + NoteOwner handler
    API->>DB: Persist changes + ActivityLogs
    API-->>FE: 200 OK / 201 Created
```

---

## 3. Database Entity-Relationship Diagram

```mermaid
erDiagram
    ADMINS {
        int Id PK
        nvarchar Username UK
        nvarchar PasswordHash
        nvarchar FullName
        datetime2 CreatedAt
    }

    EMPLOYEES {
        int Id PK
        nvarchar FullName
        nvarchar Phone
        nvarchar Email UK
        nvarchar PasswordHash
        nvarchar ProfilePicturePath
        datetime2 CreatedAt
        datetime2 UpdatedAt
    }

    EMPLOYEENOTES {
        int Id PK
        int EmployeeId FK
        nvarchar Title
        nvarchar Content
        nvarchar Priority
        datetime2 DueDate
        bit IsCompleted
        datetime2 CreatedAt
        datetime2 UpdatedAt
    }

    ACTIVITYLOGS {
        int Id PK
        nvarchar ActorRole
        int ActorId
        nvarchar ActorIdentifier
        nvarchar Action
        nvarchar Details
        datetime2 CreatedAt
    }

    EMPLOYEES ||--o{ EMPLOYEENOTES : "owns (CASCADE DELETE)"
```

---

## 4. Security & Authorization Design

| Layer | Mechanism | Enforcement |
| :--- | :--- | :--- |
| **Password Storage** | `PasswordService` (PBKDF2-HMAC-SHA256, 100k iterations, 16-byte random salt) | Constant-time verification (`CryptographicOperations.FixedTimeEquals`) |
| **Token Authentication** | `JwtBearerDefaults` (HMAC-SHA256) | Validates signature, issuer, audience, and expiration (`ClockSkew = 1m`) |
| **Active Account Check** | `JwtBearerEvents.OnTokenValidated` | Confirms `NameIdentifier` + `Role` exist in `Admins` or `Employees` |
| **Role Policies** | `AdminOnly`, `EmployeeOnly` | Blocks cross-role API requests with `403 Forbidden` JSON |
| **Resource Ownership** | `NoteOwnershipAuthorizationHandler` (`NoteOwner`) | Ensures an employee can only `PUT` / `DELETE` their own `EmployeeNotes` |
| **Admin Scope** | `AdminEmployeesController` | Exposes `POST /api/admin/employees` only (no Admin list/edit/delete CRUD) |
| **Frontend Guards** | `ProtectedRoute`, `isTokenExpired`, `auth:unauthorized`, `UnauthorizedPage` | Redirects expired/unauthenticated users to `/login`; renders `403` for wrong role |
| **Upload Validation** | Extension whitelist & size cap | Accepts `.jpg`, `.jpeg`, `.png`, `.webp`, `.gif` up to `5 MB` |
