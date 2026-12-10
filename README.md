<div align="center">

# UPS Employee Portal · Admin & Employee Management Platform
*Role-Based Employee Registration, Task CRUD & Profile Management on Cloud Infrastructure*

<p>
  <img src="https://img.shields.io/badge/BACKEND-ASP.NET%20CORE%2010-512BD4?style=for-the-badge&logo=dotnet&logoColor=white" alt="ASP.NET Core 10" />
  <img src="https://img.shields.io/badge/FRONTEND-REACT%2019%20%2B%20VITE-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React 19" />
</p>
<p>
  <img src="https://img.shields.io/badge/DATABASE-MSSQL%202025%20%2F%20LOCALDB-CC2927?style=for-the-badge&logo=microsoftsqlserver&logoColor=white" alt="MSSQL 2025" />
  <img src="https://img.shields.io/badge/AUTH-JWT%20%2B%20RBAC%20%2B%20PBKDF2-059669?style=for-the-badge" alt="JWT RBAC" />
  <img src="https://img.shields.io/badge/HOSTING-VERCEL%20%2B%20MONSTERASP.NET-2563EB?style=for-the-badge&logo=vercel&logoColor=white" alt="Vercel and MonsterASP.NET" />
</p>

<p>
  <a href="https://ups-employee-portal.vercel.app">🌐 Live Cloud Web App</a> •
  <a href="https://emloyeemanagement.runasp.net">⚙️ Live Backend API</a> •
  <a href="./UPS_Employee_Portal_Source_Code.pdf">📄 Source Code Report (PDF)</a> •
  <a href="./UPS_Employee_Portal_Source_Code.docx">📝 Word Docs (DOCX)</a> •
  <a href="./ARCHITECTURE.md">📐 System Architecture</a>
</p>

</div>

---

**UPS Employee Portal** is a full-stack Admin and Employee management platform built with **ASP.NET Core 10 Web API**, **React.js (Vite)**, and **Microsoft SQL Server (MSSQL)**. Administrators sign in to register employees (without admin CRUD), while employees authenticate with JWT tokens to manage tasks on **Home**, update details and profile pictures on **Profile**, track security activity logs, and sign out securely.

---

## Live Deployment Links

| Component | Platform | Live URL / Endpoint | Purpose |
| :--- | :--- | :--- | :--- |
| **Frontend (SPA)** | **Vercel** | https://ups-employee-portal.vercel.app | React.js + Vite user interface (`Root Directory: frontend`) |
| **Backend (Web API)** | **MonsterASP.NET** | https://emloyeemanagement.runasp.net | ASP.NET Core 10 REST API (`GET /` status + `/api/...` routes) |
| **API Health Check** | **MonsterASP.NET** | https://emloyeemanagement.runasp.net/api/health | Live server status check (`{"status":"healthy"}`) |
| **Database** | **MonsterASP.NET** | `db86622.databaseasp.net` (`db86622`) | Cloud SQL Server 2025 (MSSQL) database |
| **Source Repository** | **GitHub** | https://github.com/shoyo44/UPS_Project | Full backend, frontend, schema, Word/PDF docs & architecture |

> Detailed system diagrams, ER schema, and authorization sequences are in [ARCHITECTURE.md](./ARCHITECTURE.md).

---

## Cloud Deployment Architecture (Vercel + MonsterASP.NET)

```mermaid
flowchart LR
    User["User Browser"] -->|"HTTPS"| Vercel["Vercel CDN & Edge\nhttps://ups-employee-portal.vercel.app\n(React + Vite SPA, vercel.json rewrites)"]
    Vercel -->|"HTTPS REST + Bearer JWT\n(VITE_API_URL)"| MonsterAPI["MonsterASP.NET Windows IIS\nhttps://emloyeemanagement.runasp.net\n(ASP.NET Core 10 Web API)"]
    MonsterAPI -->|"EF Core + TLS"| MonsterDB[("MonsterASP.NET MSSQL 2025\ndb86622.databaseasp.net")]
    MonsterAPI -->|"Static Files"| Uploads[("Persistent Disk\nwwwroot/uploads/profiles")]
```

### Why Vercel + MonsterASP.NET?

| Hosting Provider | What It Hosts | Why It Is Used | Key Configuration |
| :--- | :--- | :--- | :--- |
| **Vercel** | React.js + Vite Frontend (`frontend/`) | Instant global CDN, automatic GitHub CI/CD deploys from `main`, HTTPS, and clean SPA routing | `Root Directory: frontend`, [vercel.json](./frontend/vercel.json) SPA rewrite (`/(.*) -> /index.html`), `VITE_API_URL=https://emloyeemanagement.runasp.net` |
| **MonsterASP.NET** | ASP.NET Core 10 Web API (`backend/`) & MSSQL 2025 | Vercel does not run ASP.NET Core or MSSQL; MonsterASP.NET provides free `.NET 10` Windows IIS hosting, Let's Encrypt HTTPS, persistent disk for uploaded profile pictures, and co-located SQL Server 2025 in the EU datacenter | `.NET 10` (`net10.0`), 64-bit App Pool, IIS `AspNetCoreModuleV2` (`web.config`), Let's Encrypt SSL, `Cors:AllowVercelOrigins=true`, `ForwardedHeaders` |

---

## Key Features

| Module | Capabilities |
| :--- | :--- |
| **Admin Portal** | • **Admin Login:** PBKDF2-hashed credentials (`admin` / `Admin@123` seeded automatically)<br>• **Add Employee (No Admin CRUD):** Register employees with Name, Phone, Email, and Initial Password<br>• **Credential Helpers:** One-click **Generate Strong Password** and **Copy Credentials** |
| **Employee Home** (`/employee/home`) | • Personalized **"Welcome, \<Employee Name\>!"** banner with avatar<br>• **Tasks & Notes CRUD:** Create, read, edit, mark complete, and delete personal items<br>• **Productivity:** Priorities (`Low`, `Medium`, `High`), Due Dates (`Overdue` / `Due Today` badges), Summary Stats, search, status filters, **Clear Completed**, and **Export CSV** |
| **Employee Profile** (`/employee/profile`) | • View & update **Name**, **Mobile Number**, and **Email** registered by Admin<br>• **Profile Picture:** Upload, replace, and remove photos (`.jpg`, `.jpeg`, `.png`, `.webp`, `.gif`, max `5 MB`)<br>• **Change Password:** Self-service password update with current-password check<br>• **Account & Activity:** Employee ID, role, timestamps, and **Recent Activity** audit timeline |
| **Security & UX** | • **Authorization:** `AdminOnly`, `EmployeeOnly`, and `NoteOwner` resource-ownership handler + `403 Access Denied` page<br>• **Session Validation:** JWT expiry checks, `OnTokenValidated` DB check, and `GET /api/auth/me`<br>• **Theme & Helpers:** Persistent Light/Dark Mode toggle and password visibility toggle |

---

## Deployment Guide

### 1. Frontend Deployment on Vercel
1. Link `shoyo44/UPS_Project` in Vercel with **Root Directory** set to `frontend`.
2. Ensure [frontend/vercel.json](./frontend/vercel.json) is present so all client routes (`/login`, `/admin/add-employee`, `/employee/home`, `/employee/profile`) rewrite to `/index.html`.
3. Add the environment variable in Vercel (`Production` & `Preview`):
   ```text
   VITE_API_URL=https://emloyeemanagement.runasp.net
   ```
4. Deploy `main` — Vercel runs `npm run build` and serves `dist/` at `https://ups-employee-portal.vercel.app`.

### 2. Backend & MSSQL Deployment on MonsterASP.NET
1. **Create MSSQL Database:** In MonsterASP.NET → **Databases → Add database** → select **SQL Server 2025 (MSSQL)** (`db86622.databaseasp.net`).
2. **Create Website:** In **Websites → Add website** → choose **My own application**, **EU** datacenter, **`.NET 10`**, **64-bit (x64)**, and enable **HTTPS (Let's Encrypt)**.
3. **Publish Backend:**
   ```powershell
   dotnet publish backend/UpsEmployeePortal.Api.csproj -c Release -o backend/publish
   ```
4. **Upload & Configure:** Upload and unzip the `backend/publish` contents into `/wwwroot`, then update `/wwwroot/appsettings.json` with your MonsterASP SQL Server connection string and a strong `Jwt.Key`:
   ```json
   {
     "ConnectionStrings": {
       "DefaultConnection": "Server=db86622.databaseasp.net;Database=db86622;User Id=db86622;Password=YOUR_PASSWORD;Encrypt=True;TrustServerCertificate=True;MultipleActiveResultSets=True;"
     },
     "Jwt": {
       "Key": "YOUR_STRONG_32_CHAR_SECRET_KEY",
       "Issuer": "UpsEmployeePortal.Api",
       "Audience": "UpsEmployeePortal.Client",
       "ExpiryMinutes": 480
     },
     "Cors": {
       "AllowVercelOrigins": true,
       "AllowedOrigins": [
         "https://ups-employee-portal.vercel.app",
         "http://localhost:5173"
       ]
     }
   }
   ```
5. **Verify:** Open `https://emloyeemanagement.runasp.net/` and `https://emloyeemanagement.runasp.net/api/health`. On first startup, `DbInitializer` creates `Admins`, `Employees`, `EmployeeNotes`, and `ActivityLogs` and seeds `admin` / `Admin@123`.

---

## API Endpoints

| Method | Endpoint | Authorization | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | Public | API status, health path, and frontend link |
| `GET` | `/api/health` | Public | Health check endpoint (`{"status":"healthy"}`) |
| `POST` | `/api/auth/admin/login` | Public | Authenticate Admin & issue JWT |
| `POST` | `/api/auth/employee/login` | Public | Authenticate Employee & issue JWT |
| `GET` | `/api/auth/me` | Authenticated | Return active user claims & permissions |
| `POST` | `/api/admin/employees` | `AdminOnly` | Register an employee (Name, Phone, Email, Password) |
| `GET` | `/api/employee/profile` | `EmployeeOnly` | Get logged-in employee profile |
| `PUT` | `/api/employee/profile` | `EmployeeOnly` | Update Name, Mobile, and Email |
| `PUT` | `/api/employee/profile/password` | `EmployeeOnly` | Change employee password |
| `POST` | `/api/employee/profile/picture` | `EmployeeOnly` | Upload or replace profile picture |
| `DELETE` | `/api/employee/profile/picture` | `EmployeeOnly` | Remove profile picture |
| `GET` | `/api/employee/notes` | `EmployeeOnly` | List logged-in employee's notes/tasks |
| `POST` | `/api/employee/notes` | `EmployeeOnly` | Create note/task (Priority & Due Date) |
| `PUT` | `/api/employee/notes/{id}` | `EmployeeOnly` + `NoteOwner` | Update own note/task |
| `DELETE` | `/api/employee/notes/{id}` | `EmployeeOnly` + `NoteOwner` | Delete own note/task |
| `DELETE` | `/api/employee/notes/completed` | `EmployeeOnly` | Clear all completed notes/tasks |
| `GET` | `/api/employee/activity` | `EmployeeOnly` | Get recent account activity logs |

---

## Project Structure

```text
UPS_Project/
├── backend/
│   ├── Authorization/          # Named policies & NoteOwnershipAuthorizationHandler
│   ├── Controllers/            # Auth, AdminEmployees, EmployeeProfile, EmployeeNotes, EmployeeActivity
│   ├── Data/                   # AppDbContext & DbInitializer (auto-DDL + admin seed)
│   ├── DTOs/                   # Request/response DTOs with data annotations
│   ├── Models/                 # Admin, Employee, EmployeeNote, ActivityLog
│   ├── Services/               # JwtTokenService, PasswordService, ActivityLogService
│   ├── appsettings.json        # LocalDB connection string, JWT & CORS config
│   └── Program.cs              # Auth, Policies, CORS, ForwardedHeaders, StaticFiles
├── frontend/
│   ├── src/
│   │   ├── api/                # Fetch client, JWT expiry check, 401 auto-logout
│   │   ├── components/         # EmployeeLayout, ProtectedRoute, PasswordInput, ThemeToggle
│   │   ├── context/            # AuthContext & useAuth hook
│   │   ├── pages/              # Login, AdminAddEmployee, EmployeeHome, EmployeeProfile, Unauthorized
│   │   └── utils/              # Date formatting, CSV export, password generator
│   ├── vercel.json             # Vercel SPA rewrite rules
│   └── package.json
├── database/
│   └── schema.sql              # Standalone MSSQL DDL script
├── ARCHITECTURE.md             # System architecture, ER & sequence diagrams
├── UPS_Employee_Portal_Source_Code.docx
├── UPS_Employee_Portal_Source_Code.pdf
└── README.md
```

---

## Local Development

### Prerequisites
- [.NET 10 SDK](https://dotnet.microsoft.com/) (or .NET 11 SDK with .NET 10 runtime)
- [Node.js 20+](https://nodejs.org/)
- SQL Server LocalDB (`(localdb)\MSSQLLocalDB`)

### Run Locally
1. **Backend (`http://localhost:5044`):**
   ```powershell
   cd backend
   dotnet run
   ```
2. **Frontend (`http://localhost:5173`):**
   ```powershell
   cd frontend
   npm install
   npm run dev
   ```
3. Default Admin credentials: **`admin`** / **`Admin@123`**.
