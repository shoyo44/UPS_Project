# System Architecture — Employee Portal

This document describes the production and local architecture, deployment topology, security model, data design, and request flows of the **Employee Portal** (`React.js` on **Vercel** + `ASP.NET Core 10 Web API` & `MSSQL 2025` on **MonsterASP.NET**).

---

## 1. Live Deployment & Service Topology

| Layer | Provider | Live Endpoint / Resource | Responsibility |
| :--- | :--- | :--- | :--- |
| **Client UI (SPA)** | **Vercel** | https://ups-employee-portal.vercel.app | Serves built React + Vite assets with CDN caching and `vercel.json` SPA rewrites |
| **API Server** | **MonsterASP.NET** | https://emloyeemanagement.runasp.net | Runs ASP.NET Core 10 (`net10.0`) under Windows IIS (`AspNetCoreModuleV2`, 64-bit, HTTPS) |
| **Relational DB** | **MonsterASP.NET** | `db86622.databaseasp.net` (`db86622`) | Hosts SQL Server 2025 (`Admins`, `Employees`, `EmployeeNotes`, `ActivityLogs`) |
| **File Storage** | **MonsterASP.NET** | `\wwwroot\wwwroot\uploads\profiles` | Persists employee profile images served over HTTPS static files |
| **Source Control** | **GitHub** | https://github.com/shoyo44/UPS_Project | Triggers automatic Vercel frontend deployments on push to `main` |

---

## 2. High-Level System Architecture

```mermaid
flowchart LR
    subgraph Client["Frontend — React.js on Vercel (https://ups-employee-portal.vercel.app)"]
        UI["Pages: Login / Admin Add / Home / Profile / 403"]
        AuthCtx["AuthContext & Route Guards"]
        ApiClient["Fetch API Client (VITE_API_URL) + JWT Interceptor"]
        UI --> AuthCtx --> ApiClient
    end

    subgraph Server["Backend — ASP.NET Core 10 on MonsterASP.NET IIS (https://emloyeemanagement.runasp.net)"]
        Fwd["ForwardedHeaders (X-Forwarded-Proto/For)"]
        CORS["CORS Middleware (AllowVercelOrigins + AllowedOrigins)"]
        Static["Static Files (/uploads/profiles)"]
        JwtAuth["JWT Bearer Auth + OnTokenValidated"]
        Policies["Authorization Policies (AdminOnly / EmployeeOnly / NoteOwner)"]

        subgraph Controllers["API Controllers"]
            Health["GET /api/health"]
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

        Fwd --> CORS --> Static --> JwtAuth --> Policies --> Controllers
        Controllers --> Services
    end

    subgraph Storage["Data & File Storage (MonsterASP.NET EU)"]
        EF["Entity Framework Core 10"]
        MSSQL[("SQL Server 2025\ndb86622.databaseasp.net")]
        Disk[("Persistent IIS Disk\nwwwroot/uploads/profiles")]
    end

    ApiClient -->|"HTTPS JSON + Bearer JWT"| Fwd
    ApiClient -->|"Image GET"| Static
    Controllers --> EF --> MSSQL
    ProfileCtrl --> Disk
```

---

## 3. Authentication & Authorization Sequence

```mermaid
sequenceDiagram
    actor Admin
    actor Employee
    participant FE as Vercel React SPA
    participant API as MonsterASP ASP.NET Web API
    participant DB as MonsterASP MSSQL 2025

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

## 4. Database Entity-Relationship Diagram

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

## 5. Security & Authorization Design

| Layer | Mechanism | Enforcement |
| :--- | :--- | :--- |
| **Transport** | Let's Encrypt SSL + Vercel HTTPS | All browser-to-Vercel and Vercel-to-MonsterASP API traffic runs over HTTPS |
| **Reverse Proxy** | `UseForwardedHeaders` (`XForwardedFor` / `XForwardedProto`) | Preserves `https://` scheme in generated `profilePictureUrl` values |
| **Password Storage** | `PasswordService` (PBKDF2-HMAC-SHA256, 100k iterations, 16-byte random salt) | Constant-time verification (`CryptographicOperations.FixedTimeEquals`) |
| **Token Authentication** | `JwtBearerDefaults` (HMAC-SHA256) | Validates signature, issuer, audience, and expiration (`ClockSkew = 1m`) |
| **Active Account Check** | `JwtBearerEvents.OnTokenValidated` | Confirms `NameIdentifier` + `Role` exist in `Admins` or `Employees` |
| **Role Policies** | `AdminOnly`, `EmployeeOnly` | Blocks cross-role API requests with `403 Forbidden` JSON |
| **Resource Ownership** | `NoteOwnershipAuthorizationHandler` (`NoteOwner`) | Ensures an employee can only `PUT` / `DELETE` their own `EmployeeNotes` |
| **Admin Scope** | `AdminEmployeesController` | Exposes `POST /api/admin/employees` only (no Admin list/edit/delete CRUD) |
| **Frontend Guards** | `ProtectedRoute`, `isTokenExpired`, `auth:unauthorized`, `UnauthorizedPage` | Redirects expired/unauthenticated users to `/login`; renders `403` for wrong role |
| **Upload Validation** | Extension whitelist & size cap | Accepts `.jpg`, `.jpeg`, `.png`, `.webp`, `.gif` up to `5 MB` |
