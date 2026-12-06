# 2. System Architecture Design

## 2.1 Architectural Style: Layered Three-Tier Architecture

Tazivo Organic follows a **decoupled Three-Tier Client-Server Architecture** paired with a **Layered Backend Pattern (Routes → Controllers → Services → Repositories)**:

1. **Presentation Tier (Frontend):** React.js + Vite Single-Page Application (SPA). Handles UI rendering, client-side routing, role-aware views, form validation, and HTTP communication with the backend API.
2. **Application & Business Logic Tier (Backend):** Node.js + Express.js REST API. Handles JWT authentication, RBAC authorization, input validation, business rules, transaction orchestration, and Oracle SQL/PL-SQL execution.
3. **Data & Persistence Tier (Database):** Oracle Database Free 26ai running inside a Docker Desktop container. Enforces relational integrity, ACID transactions, views, triggers, stored procedures, and analytics queries.

```mermaid
flowchart LR
    subgraph Client["Presentation Tier (Browser)"]
        UI["React.js + Vite SPA"]
        State["Auth Context & Cart State"]
        API_Client["HTTP API Client (Fetch / Axios)"]
        UI --> State --> API_Client
    end

    subgraph Server["Application Tier (Node.js + Express.js)"]
        MW["Security, CORS, Rate Limit & JWT/RBAC Middleware"]
        Routes["Express Route Handlers"]
        Ctrl["Controllers (Request/Response)"]
        Svc["Services (Business Logic & Transactions)"]
        Repo["Repositories (Bind-Variable SQL & PL/SQL Calls)"]
        Pool["node-oracledb Thin Mode Connection Pool"]
        MW --> Routes --> Ctrl --> Svc --> Repo --> Pool
    end

    subgraph Data["Data Tier (Docker Desktop)"]
        Oracle[("Oracle Database Free 26ai Container")]
        Tables["Relational Tables & Constraints"]
        PLSQL["PL/SQL Procedures, Functions & Triggers"]
        Views["Analytical Views"]
        Oracle --- Tables
        Oracle --- PLSQL
        Oracle --- Views
    end

    API_Client -- "HTTPS / REST JSON (JWT Bearer)" --> MW
    Pool -- "Oracle Net TCP/IP (Thin Mode)" --> Oracle
```

---

## 2.2 Backend Layering & Responsibility Matrix

Keeping Express routes clean and testable is critical for maintainability:

| Layer | Responsibility | Must NOT Do |
| :--- | :--- | :--- |
| **Routes** (`routes/`) | Map HTTP method + URL path to middleware and controller methods. | Contain SQL queries or business logic. |
| **Middleware** (`middleware/`) | Verify JWT (`authenticate`), enforce role (`authorizeRoles`), validate request payloads, handle global errors. | Directly mutate database state outside auth checks. |
| **Controllers** (`controllers/`) | Extract `req.params`, `req.query`, `req.body`, `req.user`; invoke service; return standardized HTTP status & JSON envelope. | Open DB connections or write raw SQL. |
| **Services** (`services/`) | Implement business workflows (e.g., checkout validation, order approval rules), coordinate multi-step transactions (`conn.commit()` / `conn.rollback()`). | Depend on Express `req`/`res` objects. |
| **Repositories** (`repositories/`) | Execute parameterized Oracle SQL and PL/SQL (`oracledb` bind variables), map rows to clean JS objects. | Return HTTP status codes or make authorization decisions. |

### Standardized API Response Envelope
All REST endpoints return predictable JSON structures so the React frontend can handle responses uniformly:
```json
{
  "success": true,
  "message": "Order placed successfully",
  "data": { "orderId": 1042, "status": "PLACED" }
}
```
Error responses follow the same pattern (`success: false`, `message`, optional `errors` array) via a centralized Express error middleware.

---

## 2.3 Database Connectivity Architecture (`node-oracledb` Thin Mode)

- **Thin Mode:** Starting with `node-oracledb` v6+, Thin Mode connects directly to Oracle Database Free 26ai over TCP/IP using pure JavaScript — **no Oracle Instant Client binaries are required** on the host or backend environment.
- **Connection Pool Lifecycle:**
  1. At backend startup (`server.js`), `oracledb.createPool(...)` initializes a reusable pool using credentials from `.env`.
  2. Read-only queries borrow a connection (`pool.getConnection()`), execute with bind variables (`:id`), and immediately release (`connection.close()`) in a `finally` block.
  3. Transactional operations (such as Checkout or Order Cancellation) set `autoCommit: false`, run all `INSERT`/`UPDATE`/PL-SQL steps on the **same connection**, `COMMIT` on success, or `ROLLBACK` on any failure before releasing the connection.
  4. On `SIGINT`/`SIGTERM`, the pool drains gracefully (`pool.close(10)`).

---

## 2.4 Authentication & RBAC Security Architecture

```mermaid
sequenceDiagram
    participant U as User Browser (React)
    participant E as Express Auth Middleware
    participant S as Auth Service
    participant DB as Oracle 26ai

    U->>E: POST /api/auth/login (email, password)
    E->>S: Forward validated credentials
    S->>DB: SELECT user_id, password_hash, role, status WHERE email = :email
    DB-->>S: User record
    S->>S: bcrypt.compare(password, password_hash)
    alt Valid & ACTIVE
        S-->>U: 200 OK + Signed JWT (sub, role, exp)
    else Invalid or SUSPENDED
        S-->>U: 401/403 Error Envelope
    end

    U->>E: POST /api/farmer/products (Authorization: Bearer JWT)
    E->>E: Verify JWT signature & expiry
    E->>E: Check role in ["FARMER"]
    alt Authorized
        E->>DB: Insert product with status = PENDING
        DB-->>U: 201 Created
    else Forbidden Role
        E-->>U: 403 Forbidden
    end
```

### Security Controls
- **Passwords:** Hashed with `bcrypt` (salt rounds >= 10). Never returned in API DTOs.
- **Role Guard:** Public registration only accepts `CUSTOMER` or `FARMER`. `ADMIN` accounts are seeded securely during database initialization or created internally by an existing Admin.
- **Ownership Enforcement:** Even when authenticated as `FARMER` or `CUSTOMER`, service/repository queries filter by `FARMER_ID = :currentUserId` or `CUSTOMER_ID = :currentUserId` so users cannot modify or view another user's private records (preventing IDOR vulnerabilities).
- **SQL Injection Defense:** Every query uses Oracle bind variables (`:name`) and `oracledb.OUT_FORMAT_OBJECT`.

---

## 2.5 Container & Local Runtime Topology

```mermaid
flowchart TB
    Dev["Developer Workstation (Windows + Docker Desktop)"]
    subgraph Host["Local Node Processes (Development)"]
        FE["Vite Dev Server (Port 5173)"]
        BE["Express API Server (Port 5000)"]
    end
    subgraph Docker["Docker Desktop Engine"]
        OrDB["Container: tazivo-oracle-26ai (Port 1521)"]
        Vol[("Persistent Docker Volume: oracle-data")]
        OrDB --- Vol
    end

    FE -- "API Proxy / CORS" --> BE
    BE -- "localhost:1521/FREEPDB1 (Thin Mode)" --> OrDB
```

- **Why persistent Docker volume:** Ensures all schemas, tables, PL/SQL objects, and test data survive container restarts.
- **Healthcheck:** Docker Compose defines an Oracle healthcheck (`healthcheck.sh` / SQL readiness probe) so the database readiness state is observable before running migrations or starting the backend.

---

## 2.6 Key Architectural Design Decisions Summary

1. **Strict Separation of Frontend, Backend, and Database:** Allows independent development, testing, and documentation of SQL/PL-SQL artifacts in `database/` without mixing SQL setup files inside Express code.
2. **Database-Enforced Integrity + Application Service Layer:** Critical invariants (foreign keys, non-negative stock `CHECK (stock_qty >= 0)`, unique review per order-product, audit logging triggers) live in Oracle so data stays consistent even across concurrent requests.
3. **Price Snapshot on Order Items:** `ORDER_ITEMS` stores `UNIT_PRICE` at checkout time rather than referencing live `PRODUCTS.PRICE`, preserving historical invoice accuracy if a farmer later changes a product's price.
4. **Moderation Gate on Farmer Products:** Separating `APPROVAL_STATUS` (`PENDING`, `APPROVED`, `REJECTED`) from `IS_ACTIVE` ensures unverified organic claims never leak onto the public storefront.
