# Employee Portal

![.NET](https://img.shields.io/badge/.NET-11.0-512BD4?style=flat-square&logo=dotnet)
![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=000)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=flat-square&logo=vite&logoColor=fff)
![MSSQL](https://img.shields.io/badge/Database-MSSQL%20LocalDB-CC2927?style=flat-square&logo=microsoftsqlserver)
![Auth](https://img.shields.io/badge/Auth-JWT%20%2B%20RBAC-059669?style=flat-square)

A full-stack **Admin & Employee Portal** built with **ASP.NET Core Web API**, **React.js**, and **Microsoft SQL Server (MSSQL)** featuring JWT authentication, role-based & resource-ownership authorization, employee task management, profile picture uploads, and activity auditing.

> Detailed diagrams and security design are available in [ARCHITECTURE.md](./ARCHITECTURE.md).

---

## Key Features

### Admin Portal
- **Admin Login:** Dedicated login tab backed by PBKDF2-hashed credentials in MSSQL.
- **Add Employee (Registration Only — No Admin CRUD):** Register new employees with **Name**, **Phone**, **Email**, and **Initial Password**.
- **Credential Helpers:** One-click **Generate Strong Password** and **Copy Credentials** after registration.

### Employee Portal (2 Pages + Logout)
- **Home Page (`/employee/home`)**
  - Personalized **"Welcome, \<Employee Name\>!"** banner with avatar.
  - **Full Task & Note CRUD:** Create, read, edit, toggle completion, and delete personal tasks/notes.
  - **Productivity Tools:** Priority levels (`Low`, `Medium`, `High`), **Due Dates** with `Overdue` / `Due Today` badges, **Summary Stats** (`Total`, `Pending`, `Completed`), search, status filters (`All`, `Pending`, `Completed`), **Clear Completed**, and **Export CSV**.
- **Profile Page (`/employee/profile`)**
  - Displays and updates **Name**, **Mobile Number**, and **Email** initially registered by Admin.
  - **Profile Picture Management:** Upload, replace, and remove profile pictures (`.jpg`, `.jpeg`, `.png`, `.webp`, `.gif`, max 5 MB) with instant preview.
  - **Change Password:** Self-service password update with current-password verification.
  - **Account & Recent Activity:** Displays Employee ID, role, timestamps, and an audit trail of account actions (`EmployeeLogin`, `ProfileUpdated`, `ProfilePictureUpdated`, `PasswordChanged`).
- **Logout & Theme:** Top-bar **Logout** across all portals plus a persistent **Light / Dark Mode** toggle.

### Security & Authorization
- **Role-Based Policies:** `AdminOnly` and `EmployeeOnly` enforced server-side (`401` / `403` JSON responses) and client-side (`ProtectedRoute` + `403 Access Denied` page).
- **Resource Ownership Authorization:** `NoteOwnershipAuthorizationHandler` prevents employees from modifying or deleting another employee's notes.
- **Active Session Validation:** `OnTokenValidated` verifies the JWT account still exists in MSSQL, and `GET /api/auth/me` syncs permissions on app load.

---

## System Architecture Overview

```mermaid
flowchart LR
    FE["React.js SPA (:5173)\nAuthContext + Guards + Dark/Light UI"] -->|"Bearer JWT + JSON / Multipart"| API["ASP.NET Core Web API (:5044)\nPolicies + Ownership Handler"]
    API --> EF["Entity Framework Core"]
    EF --> DB[("MSSQL LocalDB\nUpsEmployeePortalDb")]
    API --> FS[("Static Files\nwwwroot/uploads/profiles")]
```

See [ARCHITECTURE.md](./ARCHITECTURE.md) for the full component diagram, auth sequence diagram, ER diagram, and security matrix.

---

## Project Structure

```text
UPS_Project/
├── backend/
│   ├── Authorization/          # Named policies & NoteOwnershipAuthorizationHandler
│   ├── Controllers/            # Auth, AdminEmployees, EmployeeProfile, EmployeeNotes, EmployeeActivity
│   ├── Data/                   # AppDbContext & DbInitializer (auto-DDL + admin seed)
│   ├── DTOs/                   # Request/response records with validation
│   ├── Models/                 # Admin, Employee, EmployeeNote, ActivityLog
│   ├── Services/               # JwtTokenService, PasswordService, ActivityLogService
│   ├── appsettings.json        # MSSQL LocalDB connection string & JWT config
│   └── Program.cs              # Auth, Policies, CORS, StaticFiles, startup
├── frontend/
│   └── src/
│       ├── api/                # Fetch client, JWT expiry check, 401 handler
│       ├── components/         # EmployeeLayout, ProtectedRoute, PasswordInput, ThemeToggle
│       ├── context/            # AuthContext & useAuth hook
│       ├── pages/              # Login, AdminAddEmployee, EmployeeHome, EmployeeProfile, Unauthorized
│       └── utils/              # Date formatting, CSV export, password generator
├── database/
│   └── schema.sql              # Standalone MSSQL DDL script
├── ARCHITECTURE.md             # System architecture, ER & sequence diagrams
└── README.md
```

---

## API Endpoints

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/admin/login` | Public | Authenticate Admin & return JWT |
| `POST` | `/api/auth/employee/login` | Public | Authenticate Employee & return JWT |
| `GET` | `/api/auth/me` | Authenticated | Return current user claims & permissions |
| `POST` | `/api/admin/employees` | `AdminOnly` | Register a new employee (Name, Phone, Email, Password) |
| `GET` | `/api/employee/profile` | `EmployeeOnly` | Get logged-in employee profile |
| `PUT` | `/api/employee/profile` | `EmployeeOnly` | Update Name, Mobile, and Email |
| `PUT` | `/api/employee/profile/password` | `EmployeeOnly` | Change employee password |
| `POST` | `/api/employee/profile/picture` | `EmployeeOnly` | Upload or replace profile picture |
| `DELETE` | `/api/employee/profile/picture` | `EmployeeOnly` | Remove profile picture |
| `GET` | `/api/employee/notes` | `EmployeeOnly` | List logged-in employee's notes/tasks |
| `POST` | `/api/employee/notes` | `EmployeeOnly` | Create note/task (with Priority & Due Date) |
| `PUT` | `/api/employee/notes/{id}` | `EmployeeOnly` + `NoteOwner` | Update own note/task |
| `DELETE` | `/api/employee/notes/{id}` | `EmployeeOnly` + `NoteOwner` | Delete own note/task |
| `DELETE` | `/api/employee/notes/completed` | `EmployeeOnly` | Clear all completed notes/tasks |
| `GET` | `/api/employee/activity` | `EmployeeOnly` | Get recent account activity logs |

---

## Getting Started

### Prerequisites
- [.NET 11 SDK](https://dotnet.microsoft.com/)
- [Node.js 20+](https://nodejs.org/)
- SQL Server LocalDB (`(localdb)\MSSQLLocalDB`) or SQL Server instance

### 1. Database
On startup, the backend automatically creates `UpsEmployeePortalDb` on `(localdb)\MSSQLLocalDB`, applies schema updates, and seeds the default Admin account:
- **Username:** `admin`
- **Password:** `Admin@123`

To run the DDL manually on another SQL Server instance, execute [database/schema.sql](./database/schema.sql) and update `ConnectionStrings:DefaultConnection` in [backend/appsettings.json](./backend/appsettings.json).

### 2. Start Backend
```powershell
cd backend
dotnet run
```
API runs at `http://localhost:5044`.

### 3. Start Frontend
```powershell
cd frontend
npm install
npm run dev
```
React app runs at `http://localhost:5173`.
