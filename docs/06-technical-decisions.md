# 6. Technical Decisions & Architecture Decision Records (ADRs)

This document records the core architectural and technology choices made during Phase 1, along with alternatives considered and engineering trade-offs.

---

## ADR-01: Oracle Database Free 26ai as the Sole Primary Database
- **Decision:** Use **Oracle Database Free 26ai** running in Docker Desktop as the single primary relational database. Reject MongoDB, MySQL, and SQLite.
- **Context:** Tazivo Organic requires strict ACID transactions (checkout, inventory deduction, payment status, order cancellation), relational integrity across users/products/orders/reviews, and advanced database engineering (PL/SQL procedures, functions, triggers, analytical views) for a final-year university project.
- **Alternatives Considered:**
  - *MongoDB:* Document model lacks native multi-table relational constraints and weakens ACID inventory guarantees for beginners.
  - *MySQL / SQLite:* Lacks Oracle's enterprise PL/SQL package/procedure/trigger depth and violates project constraints.
- **Trade-offs:** Oracle Database Free 26ai consumes more memory (~2 GB RAM in Docker) than SQLite, so Docker Desktop memory allocation must be checked on the developer workstation.

---

## ADR-02: `node-oracledb` Thin Mode for Database Connectivity
- **Decision:** Connect Node.js/Express to Oracle Database Free 26ai using **`node-oracledb` Thin Mode** with connection pooling.
- **Context:** Traditional Oracle Node drivers required installing and configuring OS-specific Oracle Instant Client binaries ("Thick Mode"), frequently causing path and DLL mismatch errors on Windows.
- **Rationale:** Thin Mode is 100% pure JavaScript (`oracledb` v6+), connects directly via Oracle Net TCP/IP, requires zero Instant Client installation, and supports connection pooling, bind variables, transactions, and PL/SQL execution.
- **Trade-offs:** If extremely specialized Thick-only features (such as legacy OCI-only network encryption extensions) were ever needed later, Thick Mode could be enabled with a one-line init call — unnecessary for this project.

---

## ADR-03: Docker Desktop for Database Hosting
- **Decision:** Run Oracle Database Free 26ai inside a Docker container managed via `docker-compose.yml` with a named persistent volume.
- **Context:** Installing Oracle Database natively on Windows complicates cleanup, port management, and reproducibility during evaluation.
- **Rationale:** Docker isolates Oracle cleanly, guarantees identical database versions across machines, preserves data via a named volume, and lets the database start/stop with a single command.

---

## ADR-04: Decoupled SPA (`React + Vite`) + REST API (`Node.js + Express`)
- **Decision:** Build the frontend with **React.js + Vite** and the backend with **Node.js + Express.js** communicating via JSON REST APIs.
- **Context:** Keeping frontend, backend, and database code separate is a mandatory rule.
- **Alternatives Considered:**
  - *Next.js Full-Stack:* Merges frontend and server API routes into one runtime, blurring the strict separation between frontend and backend tiers.
  - *Server-Rendered EJS/Handlebars:* Less responsive interactivity for dynamic shopping carts, filterable catalogs, and multi-role dashboards.
- **Rationale:** React + Vite offers fast HMR development, clean component reuse, and clear separation from Express APIs, making the architecture easy to explain in code reviews and viva exams.

---

## ADR-05: Layered Backend Architecture (`Routes → Controllers → Services → Repositories`)
- **Decision:** Structure the Express backend into four distinct layers rather than placing SQL directly inside route handlers.
- **Rationale:**
  - `Routes` define endpoints and attach auth/role middleware.
  - `Controllers` normalize HTTP inputs/outputs.
  - `Services` manage business rules and multi-query Oracle transactions (`COMMIT` / `ROLLBACK`).
  - `Repositories` isolate parameterized Oracle SQL and PL/SQL calls.
- **Benefit:** Beginner-friendly readability, no duplicated SQL logic, and easier unit/integration testing in Phase 9.

---

## ADR-06: JWT Bearer Authentication + Three-Role RBAC
- **Decision:** Use stateless **JSON Web Tokens (JWT)** with `bcrypt` password hashing and explicit role middleware (`CUSTOMER`, `FARMER`, `ADMIN`).
- **Rationale:** Stateless JWT works cleanly between a Vite SPA (`localhost:5173`) and Express API (`localhost:5000`), avoids server-side session store dependencies (keeping Oracle as the single DB), and embeds user ID and role cleanly for RBAC middleware.
- **Security Guard:** Because JWTs are stateless, account suspension (`STATUS = 'SUSPENDED'`) and critical mutations check live user status in Oracle when needed, and public signup strictly forbids `ADMIN` role creation.

---

## ADR-07: Price Snapshotting & Moderation Gate in Data Design
- **Decision:**
  1. Store `UNIT_PRICE` directly on `ORDER_ITEMS` at checkout time rather than joining live `PRODUCTS.PRICE` for historical orders.
  2. Separate `APPROVAL_STATUS` (`PENDING`, `APPROVED`, `REJECTED`) from `IS_ACTIVE` on `PRODUCTS`.
- **Rationale:**
  1. Preserves immutable financial/invoice history if a farmer later updates prices.
  2. Ensures unapproved or rejected farmer submissions never leak into customer search results or carts.

---

## ADR-08: Payment Abstraction (COD + Online Sandbox)
- **Decision:** Implement a `PAYMENTS` model supporting both `COD` (Cash on Delivery) and `ONLINE_SANDBOX` (simulated verified online payment) behind a clean payment service interface.
- **Rationale:** Academic projects cannot legally connect live merchant bank gateways without registered business credentials, yet full payment tracking, transaction IDs, status transitions (`PENDING` → `PAID` / `REFUNDED`), and COD reconciliation must work end-to-end. A clean service abstraction also allows plugging in a real payment provider later without schema changes.
