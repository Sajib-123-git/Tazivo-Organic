# 5. Complete 10-Phase Development Roadmap

This roadmap aligns directly with `Master-prompt.md` and sequences implementation so each phase builds cleanly on verified foundations.

```mermaid
flowchart LR
    P1["Phase 1: Planning & Architecture"] --> P2["Phase 2: Oracle DB Development"]
    P2 --> P3["Phase 3: Backend Core & APIs"]
    P3 --> P4["Phase 4: Auth & RBAC"]
    P4 --> P5["Phase 5: Frontend Storefront"]
    P5 --> P6["Phase 6: E-commerce Flows"]
    P6 --> P7["Phase 7: Farmer & Admin Dashboards"]
    P7 --> P8["Phase 8: Oracle PL/SQL & Analytics"]
    P8 --> P9["Phase 9: Integration & Testing"]
    P9 --> P10["Phase 10: Final Docs & Viva Prep"]
```

---

## Phase-by-Phase Breakdown

### Phase 1 — Project Planning & Architecture *(Current Phase)*
- **Objective:** Establish complete project analysis, SRS, requirements, architecture, diagrams, folder structure, roadmap, and technical decisions inside `docs/`.
- **Exit Criteria:** User reviews and approves Phase 1 documentation before any DB/code generation starts.

### Phase 2 — Oracle Database Development
- **Objective:** Provision Oracle Database Free 26ai via Docker Desktop and build the complete relational schema.
- **Deliverables:**
  - `docker-compose.yml` for Oracle Database Free 26ai with persistent volume and healthcheck.
  - Complete ERD (tables, cardinalities, PK/FK constraints).
  - Normalized Oracle DDL scripts (`USERS`, `FARMER_PROFILES`, `CATEGORIES`, `PRODUCTS`, `CART_ITEMS`, `ORDERS`, `ORDER_ITEMS`, `PAYMENTS`, `DELIVERY_TRACKING`, `REVIEWS`, `INVENTORY_LOGS`).
  - Idempotent seed scripts (initial Admin, sample categories, demo records).
- **Exit Criteria:** Container runs healthy, all tables and constraints execute cleanly in `FREEPDB1`, and seed queries return expected rows.

### Phase 3 — Backend Development
- **Objective:** Scaffold Node.js + Express backend and establish `node-oracledb` Thin Mode connection pooling with core catalog APIs.
- **Deliverables:**
  - `backend/` project setup (`express`, `oracledb`, `dotenv`, `cors`, `helmet`).
  - `config/db.js` Thin Mode pool + healthcheck endpoint (`GET /api/health` verifying live Oracle `SELECT 1 FROM DUAL`).
  - Centralized error handling, bind-variable repository helpers, and public Product & Category read APIs.
- **Exit Criteria:** Express server starts cleanly, connects to Oracle 26ai in Thin Mode without Instant Client, and `/api/health` + catalog endpoints pass API verification.

### Phase 4 — Authentication & Authorization
- **Objective:** Implement secure user registration, login, JWT issuance, and 3-role RBAC (`CUSTOMER`, `FARMER`, `ADMIN`).
- **Deliverables:**
  - `bcrypt` password hashing and JWT token signing/verification.
  - Registration (`CUSTOMER` / `FARMER`), login, current-user profile endpoints.
  - `authMiddleware` and `roleMiddleware` guarding role-specific route groups.
- **Exit Criteria:** Verified registration, login, invalid credential rejection, and 401/403 enforcement across all three roles.

### Phase 5 — Frontend Development
- **Objective:** Scaffold React.js + Vite SPA with clean responsive UI and customer-facing storefront pages.
- **Deliverables:**
  - Vite + React setup, routing, `AuthContext`, and shared API client.
  - Homepage, Shop page (search, category/price filters, pagination), Product Detail page (ratings, farmer origin, stock badge), Login/Register pages.
- **Exit Criteria:** Responsive UI renders on desktop and mobile viewports and consumes live backend APIs.

### Phase 6 — E-commerce Functionality
- **Objective:** Implement end-to-end shopping cart, atomic checkout, payment recording, delivery tracking, and product reviews.
- **Deliverables:**
  - Persistent Oracle-backed Cart APIs & UI (`CartPage`).
  - Atomic Checkout service (`ORDERS`, `ORDER_ITEMS`, stock decrement, `PAYMENTS`, `DELIVERY_TRACKING`, cart clear).
  - Order History, Delivery Timeline UI, and Verified Customer Reviews.
- **Exit Criteria:** Full purchase lifecycle tested end-to-end; insufficient stock cleanly rolls back transactions without partial orders.

### Phase 7 — Farmer & Admin Dashboard
- **Objective:** Build dedicated operational workspaces for Farmers and Admins.
- **Deliverables:**
  - Farmer Dashboard: product submission (`PENDING`), price/stock editing, low-stock alerts, incoming order items.
  - Admin Dashboard: farmer verification queue, product approval/rejection workflow, category CRUD, user status management, delivery milestone updates.
- **Exit Criteria:** Newly submitted farmer product stays hidden until Admin approves it, then immediately appears in Shop.

### Phase 8 — Oracle Advanced Features & Analytics
- **Objective:** Leverage Oracle Database Free 26ai advanced capabilities for data integrity and reporting.
- **Deliverables:**
  - PL/SQL Stored Procedures (e.g., atomic order placement/cancellation, sales summary generation).
  - PL/SQL Functions (e.g., product average rating, farmer revenue calculator).
  - Triggers (automatic `INVENTORY_LOGS` audit trail on `PRODUCTS.STOCK_QTY` updates, updated-timestamp maintenance).
  - Analytical SQL Views (`VW_SALES_REPORT`, `VW_INVENTORY_HEALTH`, `VW_FARMER_PERFORMANCE`) surfaced in Admin/Farmer reports UI.
- **Exit Criteria:** Triggers fire automatically on stock changes, and Admin/Farmer report pages display live Oracle view/procedure results.

### Phase 9 — Integration & Testing
- **Objective:** Perform comprehensive end-to-end verification, security hardening, and clean-environment Docker testing.
- **Deliverables:**
  - Automated backend API/integration tests and documented manual E2E QA checklist.
  - Security audit (SQL bind variables check, RBAC/IDOR checks, `.env` hygiene, CORS/rate-limiting).
  - Bug fixes and clean Docker container restart verification.
- **Exit Criteria:** All critical user journeys pass without errors on a clean Docker + backend + frontend startup.

### Phase 10 — Final Documentation & Presentation
- **Objective:** Prepare academic submission artifacts and defense/viva readiness materials.
- **Deliverables:**
  - Complete Final Year Project Report compiled from `docs/` + actual implemented metrics.
  - Updated ERD, architecture, and workflow screenshots from the running app.
  - Presentation slide outline and Viva Q&A preparation guide.
- **Exit Criteria:** Submission-ready documentation package and live demo walkthrough verified.
