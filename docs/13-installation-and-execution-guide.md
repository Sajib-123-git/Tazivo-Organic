# Tazivo Organic — Installation & Execution Guide

Complete step-by-step instructions to install, initialize, run, and verify **Tazivo Organic** on Windows using Docker Desktop, Oracle Database Free 26ai, Node.js, and Vite.

---

## 1. Prerequisites

| Tool | Minimum / Verified Version | Notes |
| :--- | :--- | :--- |
| **Docker Desktop** | 29.x+ (Docker Compose v2/v5+) | Allocate ≥ 2–4 GB RAM to Docker Desktop |
| **Node.js** | v20+ LTS (verified on `v24.21.0`) | On Windows PowerShell, use `npm.cmd` if `npm.ps1` is policy-restricted |
| **Git** | Any recent version | Optional for cloning & commits |

---

## 2. Environment Files Setup

1. **Root `.env` (for Docker Compose):**
   ```powershell
   Copy-Item .env.example .env
   ```
2. **Backend `backend/.env`:**
   ```powershell
   Copy-Item backend\.env.example backend\.env
   ```
   Edit `backend/.env` so `DB_PASSWORD` matches `ORACLE_APP_PWD` (`TazivoApp26ai!`) and set a strong `JWT_SECRET`.
3. **Frontend `frontend/.env`:**
   ```powershell
   Copy-Item frontend\.env.example frontend\.env
   ```
   Set `VITE_API_BASE_URL=/api` when using the Vite dev proxy (`localhost:5173` → `localhost:5000`).

---

## 3. Start Oracle Database Free 26ai & Initialize Schema

1. Start the Oracle container and wait for its healthcheck:
   ```powershell
   docker compose up -d --wait
   ```
2. Create the `USERS` tablespace (if needed) and `TAZIVO_APP` schema user inside `FREEPDB1`:
   ```powershell
   (Get-Content .\database\init\01_create_app_user.sql -Raw) + "`nEXIT;" | docker exec -i tazivo-oracle-26ai sqlplus -s / as sysdba
   ```
3. Run all schema, PL/SQL, view, and seed scripts in exact order:
   ```powershell
   $scripts = @(
     "database\schema\01_users_roles_addresses.sql",
     "database\schema\02_catalog_inventory.sql",
     "database\schema\03_carts_wishlists.sql",
     "database\schema\04_orders_payments_reviews.sql",
     "database\schema\05_complaints.sql",
     "database\plsql\01_packages_and_functions.sql",
     "database\plsql\02_triggers.sql",
     "database\plsql\03_procedures.sql",
     "database\plsql\04_views.sql",
     "database\plsql\05_phase8_analytics_and_audit.sql",
     "database\seeds\01_seed_data.sql"
   )
   foreach ($s in $scripts) {
     Write-Host "Running $s..."
     $content = "WHENEVER SQLERROR EXIT SQL.SQLCODE;`n" + (Get-Content $s -Raw) + "`nEXIT;"
     $content | docker exec -i tazivo-oracle-26ai sqlplus -s "TAZIVO_APP/TazivoApp26ai!@localhost:1521/FREEPDB1"
     if ($LASTEXITCODE -ne 0) { throw "Failed on $s" }
   }
   ```
4. Verify Oracle setup:
   ```powershell
   $testSql = (Get-Content .\database\tests\01_verify_database.sql -Raw) + "`nEXIT;"
   $testSql | docker exec -i tazivo-oracle-26ai sqlplus -s "TAZIVO_APP/TazivoApp26ai!@localhost:1521/FREEPDB1"
   ```

---

## 4. Install & Start Backend (`localhost:5000`)

```powershell
cd backend
npm.cmd install
npm.cmd run test:db   # Confirms node-oracledb Thin Mode pool
npm.cmd test          # Runs auth, API, and security/QA suites (17 tests)
npm.cmd run dev       # Starts Express server on http://localhost:5000
```

---

## 5. Install & Start Frontend (`localhost:5173`)

Open a second terminal:
```powershell
cd frontend
npm.cmd install
npm.cmd run build     # Optional production build check
npm.cmd run dev       # Starts Vite SPA on http://localhost:5173
```

---

## 6. Seeded Demo Accounts (Local Academic Testing)

All seeded accounts in [database/seeds/01_seed_data.sql](../database/seeds/01_seed_data.sql) use password **`password`** (stored as bcrypt hashes):
- **Admin:** `admin@tazivo.org` → redirects to `/admin/dashboard` & `/admin/analytics`
- **Approved Farmer:** `rafiq.farm@tazivo.org` → redirects to `/farmer/dashboard`
- **Pending Farmer:** `nasrin.orchard@tazivo.org` → awaits Admin approval
- **Customer 1:** `ayesha.rahman@example.com` → redirects to `/dashboard`
- **Customer 2:** `nafis.karim@example.com` → has items in persistent cart

---

## 7. Troubleshooting

- **`npm : File ... npm.ps1 cannot be loaded`:** Use `npm.cmd` in Windows PowerShell.
- **`ORA-12514` right after container startup:** Wait 15–30 seconds for `FREEPDB1` to finish opening (`docker compose up -d --wait` handles this using `/opt/oracle/checkDBStatus.sh`).
- **Port `5000` or `5173` already in use:** Stop the existing Node/Vite terminal before launching a duplicate server.
