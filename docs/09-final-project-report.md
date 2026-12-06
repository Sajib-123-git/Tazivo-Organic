# Tazivo Organic — Final-Year Project Academic Report

**Project Title:** Tazivo Organic — Farm-to-Consumer Organic Grocery E-commerce Management System  
**Student Name:** `[REVIEW REQUIRED: Enter Student Full Name]`  
**Student ID:** `[REVIEW REQUIRED: Enter University Student ID]`  
**Department & University:** `[REVIEW REQUIRED: Enter Department & University Name]`  
**Supervisor:** `[REVIEW REQUIRED: Enter Faculty Supervisor Name & Title]`  
**Submission Date:** `[REVIEW REQUIRED: Enter Final Submission Date]`

---

## 1. Project Abstract

**Tazivo Organic** is a full-stack **Farm-to-Consumer Organic Grocery E-commerce Management System** designed to eliminate opaque supply-chain intermediaries between certified organic farmers and end consumers. The platform enforces administrative quality governance while preserving direct farm-gate transparency, real-time inventory safety, and transactional financial accuracy.

The system implements a decoupled three-tier architecture: a responsive **React.js + Vite** Single-Page Application (SPA) on the presentation tier, a layered **Node.js + Express.js** REST API (`Routes → Controllers → Services → Repositories`) on the application tier, and **Oracle Database Free 26ai** running inside **Docker Desktop** as the sole primary data tier via **`node-oracledb` Thin Mode**. The database comprises **19 normalized relational tables**, **7 PL/SQL functions**, **6 stored procedures**, **14 triggers** (covering automated timestamps, inventory stock auditing, order/product lifecycle auditing, and verified-purchase review enforcement), and **8 reporting views**. Role-Based Access Control (RBAC) across **Customer**, **Farmer/Supplier**, and **Admin** roles is secured via `bcryptjs` password hashing and stateless JSON Web Tokens (JWT) with server-side logout revocation. Comprehensive verification confirmed 9/9 Oracle PL/SQL database checks, 17/17 automated backend integration/security tests, clean Vite production bundling, persistent Docker volume recovery, and desktop/mobile responsive UI rendering.

---

## 2. Introduction

Demand for chemical-free, organically grown groceries has grown steadily, yet consumers frequently lack reliable mechanisms to verify product origin, harvest freshness, and organic authenticity. Simultaneously, small and mid-scale organic farmers depend on wholesale intermediaries that compress farmer margins and obscure product provenance.

**Tazivo Organic** addresses both sides of this marketplace through a unified web platform with strict role separation:
- **Customers** browse approved organic listings, search and filter by category or price, maintain a persistent Oracle-backed shopping cart, check out using Cash on Delivery (`COD`) or `ONLINE_SANDBOX`, track delivery milestones, cancel eligible orders, submit support complaints, and leave verified buyer reviews.
- **Farmers / Suppliers** register farm profiles (subject to Admin verification), submit organic produce listings with uploaded images, manage real-time stock quantities, track approval statuses, confirm/pack incoming orders, and monitor itemized sales history and revenue.
- **Administrators** govern platform quality through farmer verification queues, product approval/rejection workflows, category management, user account activation/suspension, payment reconciliation, delivery dispatching, complaint resolution, and Oracle-powered sales/inventory analytics.

---

## 3. Problem Statement

Traditional agricultural and grocery distribution channels exhibit four core technical and operational deficiencies:
1. **Unverified Organic Claims:** Open marketplace listings without administrative moderation allow uncertified products to appear alongside genuine organic produce.
2. **Overselling & Negative Inventory Race Conditions:** Naive e-commerce applications that check and decrement stock in separate non-transactional queries suffer from race conditions, negative stock balances, and duplicate stock deductions during concurrent checkouts or double-clicks.
3. **Lack of End-to-End Auditability:** Without database-level audit triggers, inventory changes, order transitions, and product approval decisions cannot be reliably traced during disputes or financial audits.
4. **Fragmented Reporting:** Calculating farmer revenue, monthly growth, and low-stock alerts in client/server application loops rather than inside a relational engine introduces calculation drift and duplicated business logic.

---

## 4. Project Objectives

1. **Design a Normalized Relational Schema:** Model users, roles, farms, addresses, categories, products, inventory, carts, wishlists, orders, order items, payments, deliveries, reviews, stock logs, complaints, and entity audit logs in Oracle Database Free 26ai.
2. **Enforce Transaction-Safe Inventory & Order Processing:** Guarantee atomic checkout (`SP_PLACE_ORDER`), safe single-execution cancellation (`SP_CANCEL_ORDER`), duplicate-submission prevention (`X-Idempotency-Key`), and zero negative stock (`CHECK (QUANTITY_AVAILABLE >= 0)`).
3. **Implement Secure Authentication & RBAC:** Protect all sensitive endpoints using `bcryptjs`, JWT authentication, token revocation on logout, and strict cross-farmer/cross-customer ownership isolation.
4. **Deliver Role-Dedicated User Interfaces:** Build a responsive React + Vite storefront, customer purchase flow, 8-section Farmer Dashboard, 10-section Admin Console, and dedicated Oracle Analytics page.
5. **Demonstrate Enterprise Oracle PL/SQL Capabilities:** Implement stored procedures, functions, packages, audit triggers, analytical views, and `GROUP BY`/`HAVING` reporting queries backed by automated verification suites.

---

## 5. Scope and Limitations

### In Scope
- Three-role web application (`CUSTOMER`, `FARMER`, `ADMIN`) with JWT + RBAC.
- Storefront catalog with search, category/price filters, product details, and verified buyer reviews.
- Persistent Oracle cart, checkout (`COD` and `ONLINE_SANDBOX`), delivery milestone tracking, and order cancellation.
- Local multipart product image upload (`multer`) served cleanly via Express `/uploads` and Vite proxy.
- Farmer & Admin operational dashboards, complaint ticketing (`COMPLAINTS`), and Oracle PL/SQL analytics (`AdminAnalyticsPage`).

### Limitations
- **Payment Settlement:** Uses Cash on Delivery (`COD`) and a simulated `ONLINE_SANDBOX` mode rather than a live commercial banking/mobile-wallet gateway (suitable for academic demonstration without merchant licensing).
- **Single-Node In-Memory Stores:** Auth token revocation (`tokenBlacklist.js`), rate limiting (`rateLimitMiddleware.js`), and checkout idempotency (`orderService.js`) use process memory (effective for single-node deployment; multi-node clustering would require externalizing or persisting these caches in Oracle).
- **Delivery Tracking:** Uses structured milestone states (`PLACED → CONFIRMED → PACKED → SHIPPED → DELIVERED`) updated by Farmers/Admins rather than live third-party courier GPS telemetry.
- **Seed Product Images:** Initial seed rows reference `/images/*.jpg` paths without bundled raster assets (`ProductVisual` renders an SVG fallback; newly uploaded farmer images store and render real files in `backend/uploads/products/`).

---

## 6. Literature Review

*(Note: Official technical standards and platform documentation are cited below. Add department-required peer-reviewed academic papers where marked `[REVIEW REQUIRED]`.)*

1. **Direct-to-Consumer Agricultural E-Commerce Models:** Conventional multi-tier agricultural supply chains reduce producer income share and delay harvest-to-table delivery. Digital farm-to-consumer platforms shorten the value chain while introducing platform governance challenges around product authenticity and fulfillment reliability. `[REVIEW REQUIRED: Insert 2–3 peer-reviewed IEEE/ScienceDirect/Springer citations on Farm-to-Consumer e-commerce & agricultural supply chains approved by your supervisor.]`
2. **Relational Integrity & ACID Transaction Processing in E-Commerce:** High-concurrency inventory management requires pessimistic row-level locking (`SELECT ... FOR UPDATE`), deterministic lock ordering to avoid deadlocks, and database-enforced `CHECK` constraints to preserve non-negative stock invariants (Oracle Database Concepts & PL/SQL Language Reference). `[REVIEW REQUIRED: Insert 1–2 academic references on concurrency control / ACID transactions in e-commerce systems.]`
3. **Decoupled Three-Tier Web & REST API Security:** Separating a React Single-Page Application from a stateless Express REST API mitigates direct database exposure and allows unified RBAC enforcement. Following OWASP security principles and RFC 7519 (JSON Web Tokens), parameterized bind variables prevent SQL injection while `bcrypt` adaptive hashing protects stored credentials.

---

## 7. Methodology

Tazivo Organic followed a **10-Phase Milestone-Gated Software Engineering Methodology**:
1. **Phase 1 — Planning & Architecture:** Requirements elicitation, SRS, Use Case/DFD/Activity diagrams, folder separation, ADRs.
2. **Phase 2 — Oracle Database Development:** Dockerized Oracle 26ai setup, 17 initial normalized tables, PL/SQL procedures/functions/triggers/views, seeds, and automated SQL verification.
3. **Phase 3 — Backend Core & REST APIs:** Layered Node.js + Express architecture (`Routes → Controllers → Services → Repositories`) with `node-oracledb` Thin Mode connection pooling.
4. **Phase 4 — Authentication & Authorization:** `bcryptjs`, JWT issuance/expiration, logout revocation, RBAC middleware, and ownership guards.
5. **Phase 5 — Frontend Storefront:** React + Vite SPA, organic brand UI, Axios client, Context providers, and 9 public/customer pages.
6. **Phase 6 — End-to-End E-commerce:** Full Cart, Checkout, Idempotency key, COD/Sandbox orders, Order History, Tracking Stepper, Cancellation, and Verified Reviews.
7. **Phase 7 — Farmer & Admin Dashboards:** Image upload, safe product delete/soft-deactivate, Farmer workspace (8 modules), Oracle `COMPLAINTS` schema, and Admin Console (10 modules).
8. **Phase 8 — Oracle Advanced Analytics:** `AUDIT_LOGS` triggers, monthly/top-product/low-stock views, `GROUP BY` + `HAVING` procedure, and `AdminAnalyticsPage`.
9. **Phase 9 — Integration & QA Testing:** Security/SQLi/DB-failure tests, mobile responsive UI audit (`375x812`), bug fixes, Vite code-splitting, and Docker restart persistence testing.
10. **Phase 10 — Final Documentation & Presentation:** Academic report compilation, slides, Viva Q&A, SQL demonstration guide, and installation manual.

---

## 8. System Architecture

Tazivo Organic implements a **Three-Tier Client-Server Architecture** with strict directory isolation (`frontend/`, `backend/`, `database/`, `docs/`):

```mermaid
flowchart LR
    subgraph Client["Presentation Tier (React.js + Vite SPA)"]
        Pages["Storefront, Customer, Farmer & Admin Pages"]
        Contexts["AuthContext & CartContext"]
        Axios["Axios Client (Bearer JWT + X-Idempotency-Key)"]
        Pages --> Contexts --> Axios
    end

    subgraph Server["Application Tier (Node.js + Express.js)"]
        SecMW["Helmet, CORS, Rate Limiter, JWT & RBAC"]
        Routes["Express Routers (/api/*)"]
        Ctrl["Controllers"]
        Svc["Services (Idempotency & Transactions)"]
        Repo["Repositories (Bind Variables :param)"]
        Pool["node-oracledb Thin Mode Pool"]
        SecMW --> Routes --> Ctrl --> Svc --> Repo --> Pool
    end

    subgraph Data["Data Tier (Docker Desktop)"]
        Oracle[("Oracle Database Free 26ai (FREEPDB1)")]
        Vol[("Persistent Volume: tazivo_oracle_free_data")]
        Oracle --- Vol
    end

    Axios -- "REST JSON / Multipart (/api, /uploads)" --> SecMW
    Pool -- "TCP/IP Port 1521 (Pure JS Thin Mode)" --> Oracle
```

---

## 9. Use Case Diagram

```mermaid
flowchart LR
    Guest(["Guest"])
    Customer(["Customer"])
    Farmer(["Farmer / Supplier"])
    Admin(["Admin"])

    subgraph Sys["Tazivo Organic System"]
        UC1["Register & Login (JWT)"]
        UC2["Browse & Search Approved Catalog"]
        UC3["Manage Persistent Cart & Addresses"]
        UC4["Checkout, Pay (COD/Sandbox) & Track Order"]
        UC5["Cancel Eligible Order & Submit Verified Review"]
        UC6["Submit Support Complaint"]
        UC7["Manage Farm Profile, Products & Upload Images"]
        UC8["Restock Inventory & Confirm/Pack Orders"]
        UC9["Approve/Reject Farmers & Products"]
        UC10["Manage Users, Categories, Payments, Deliveries & Complaints"]
        UC11["Inspect Oracle Sales & Audit Analytics"]
    end

    Guest --> UC1
    Guest --> UC2
    Customer --> UC1
    Customer --> UC2
    Customer --> UC3
    Customer --> UC4
    Customer --> UC5
    Customer --> UC6
    Farmer --> UC1
    Farmer --> UC7
    Farmer --> UC8
    Admin --> UC1
    Admin --> UC9
    Admin --> UC10
    Admin --> UC11
```

---

## 10. Data Flow Diagrams (DFD)

### Level 0 Context Diagram
```mermaid
flowchart LR
    C["Customer"]
    F["Farmer / Supplier"]
    A["Admin"]
    P(("0.0 Tazivo Organic Platform"))

    C -- "Registration, Filters, Cart, Checkout, Reviews, Complaints" --> P
    P -- "Approved Catalog, Order Receipts, Tracking Updates, Ticket Replies" --> C
    F -- "Farm Profile, Product Submissions, Image Uploads, Restock, Pack Status" --> P
    P -- "Approval Status, Low-Stock Alerts, Sales History, Revenue" --> F
    A -- "Approvals, Category CRUD, User/Payment/Delivery/Complaint Actions" --> P
    P -- "Pending Queues, KPIs, Monthly/Farmer/Top-Product Analytics & Audit Logs" --> A
```

### Level 1 Functional Decomposition
For the complete Level 1 DFD showing processes `1.0` through `5.0` and Oracle data stores `D1`–`D6`, see [03-diagrams.md](./03-diagrams.md).

---

## 11. Entity-Relationship (ER) Diagram

The production Oracle schema (`TAZIVO_APP`) contains **19 normalized tables** (17 core tables from Phase 2, `COMPLAINTS` from Phase 7, and `AUDIT_LOGS` from Phase 8). See [er-diagram.md](../database/erd/er-diagram.md) for the full 17-table Mermaid diagram; Phases 7–8 additionally link `USERS ||--o{ COMPLAINTS`, `ORDERS ||--o{ COMPLAINTS`, and trigger-populated `AUDIT_LOGS` (tracking `ORDERS` and `PRODUCTS` lifecycle events).

---

## 12. Database Design

### Normalization Summary
- **1NF:** All columns store scalar atomic values; carts, wishlists, and order lines are separated into `CART_ITEMS`, `WISHLIST_ITEMS`, and `ORDER_ITEMS`.
- **2NF:** Surrogate identity Primary Keys (`GENERATED BY DEFAULT AS IDENTITY`) and composite unique keys (`(CART_ID, PRODUCT_ID)`, `(ORDER_ID, PRODUCT_ID)`, `(CUSTOMER_ID, PRODUCT_ID, ORDER_ID)`) eliminate partial dependencies.
- **3NF:** Role metadata (`ROLES`), farm verification details (`FARMERS`), mutable stock (`INVENTORY`), payments (`PAYMENTS`), and deliveries (`DELIVERIES`) are separated into dedicated tables. Historical snapshots (`ORDER_ITEMS.UNIT_PRICE`, `ORDERS.SHIPPING_SNAPSHOT`) preserve immutable financial history.

### All 19 Oracle Tables
1. `ROLES` — `CUSTOMER`, `FARMER`, `ADMIN`
2. `USERS` — Accounts, `bcrypt` `PASSWORD_HASH`, `STATUS` (`ACTIVE`/`PENDING`/`SUSPENDED`)
3. `FARMERS` — 1:1 farm profile extension, certification metadata, `VERIFICATION_STATUS`
4. `ADDRESSES` — Customer shipping addresses
5. `CATEGORIES` — Organic grocery categories with unique `SLUG`
6. `PRODUCTS` — Farmer submissions, pricing, `APPROVAL_STATUS` (`PENDING`/`APPROVED`/`REJECTED`), `IS_ACTIVE`
7. `INVENTORY` — 1:1 stock tracking with `CK_INVENTORY_QTY_NONNEG (QUANTITY_AVAILABLE >= 0)`
8. `CARTS` & 9. `CART_ITEMS` — Persistent customer shopping carts
10. `WISHLISTS` & 11. `WISHLIST_ITEMS` — Customer wishlists
12. `ORDERS` — Order header, snapshots, `ORDER_STATUS`, `STOCK_DEDUCTED` (`0`/`1`) guard
13. `ORDER_ITEMS` — Price-snapshotted line items with virtual `LINE_TOTAL` column
14. `PAYMENTS` — `COD` / `ONLINE_SANDBOX`, `PAYMENT_STATUS`, `TRANSACTION_REF`
15. `DELIVERIES` — `TRACKING_CODE`, `DELIVERY_STATUS`, `COURIER_NAME`, timestamps
16. `REVIEWS` — 1–5 star ratings + unique `(CUSTOMER_ID, PRODUCT_ID, ORDER_ID)` constraint
17. `STOCK_LOGS` — Automated inventory movement audit trail
18. `COMPLAINTS` — Customer/Farmer support tickets (`PRIORITY`, `STATUS`, `ADMIN_RESPONSE`)
19. `AUDIT_LOGS` — Automated order and product approval audit log

---

## 13. Oracle SQL and PL/SQL Implementation

Detailed documentation of every PL/SQL object is maintained in [07-oracle-plsql-analytics-guide.md](./07-oracle-plsql-analytics-guide.md). Key mechanisms include:
- **Package (`PKG_STOCK_CTX`):** Supplies session-scoped audit context (`CHANGE_TYPE`, `ORDER_ID`, `USER_ID`, `NOTES`) so triggers log exact business events without mutating `INVENTORY`.
- **Stored Procedures (`6`):** `SP_PLACE_ORDER`, `SP_CANCEL_ORDER`, `SP_RESTOCK_PRODUCT`, `SP_UPDATE_DELIVERY_STATUS`, `SP_GET_SALES_REPORT`, and `SP_GET_FARMER_PERFORMANCE_HAVING`.
- **Functions (`7`):** `FN_GET_PRODUCT_AVG_RATING`, `FN_GET_PRODUCT_REVIEW_COUNT`, `FN_CALC_CART_TOTAL`, `FN_GET_FARMER_REVENUE`, `FN_IS_STOCK_AVAILABLE`, `FN_GET_MONTHLY_REVENUE`, and `FN_GET_PRODUCT_TOTAL_SOLD`.
- **Triggers (`14`):** 11 `UPDATED_AT` timestamp triggers, `TRG_INVENTORY_STOCK_AUDIT`, `TRG_REVIEWS_VERIFIED_PURCHASE` (blocks reviews unless order is `DELIVERED`), `TRG_ORDERS_AUDIT_LOG`, and `TRG_PRODUCTS_APPROVAL_AUDIT`.
- **Views (`8`):** `VW_CATALOG_PRODUCTS`, `VW_ORDER_SUMMARY`, `VW_FARMER_SALES_REPORT`, `VW_INVENTORY_HEALTH`, `VW_CATEGORY_SALES_SUMMARY`, `VW_MONTHLY_SALES_ANALYTICS`, `VW_TOP_SELLING_PRODUCTS`, and `VW_LOW_STOCK_REPORT`.

---

## 14. Frontend and Backend Implementation

### Backend (`backend/src/`)
- **Database Layer (`config/db.js`):** `node-oracledb` Thin Mode connection pool (`poolMin: 2`, `poolMax: 10`), `executeQuery`, `withTransaction`, and `checkDatabaseHealth`.
- **Security Middleware:** `helmet` (with cross-origin resource policy for `/uploads`), `cors`, `rateLimitMiddleware` on `/api/auth/login`, `validateMiddleware` on bodies/params/queries, `authMiddleware` (JWT + revocation + live `SUSPENDED` DB check), `roleMiddleware` (`authorizeRoles`, `authorizeSelfOrAdmin`), and `errorMiddleware` (mapping `ORA-*` & `NJS-*` errors, including `503` on DB outages).
- **12 Route Modules:** `/api/health`, `/api/auth`, `/api/users`, `/api/categories`, `/api/farmers`, `/api/products`, `/api/inventory`, `/api/cart`, `/api/orders`, `/api/payments`, `/api/reviews`, `/api/complaints`, `/api/admin`.

### Frontend (`frontend/src/`)
- **State & Networking:** `AuthContext`, `CartContext`, and `apiClient.js` (Axios instance with Bearer token interceptor and `/api` + `/uploads` Vite proxy).
- **Pages:** Public (`HomePage`, `ShopPage`, `ProductDetailsPage`, `CategoriesPage`, `AboutPage`, `ContactPage`, `LoginPage`, `RegisterPage`), Customer (`CartPage`, `CheckoutPage`, `OrdersPage`, `OrderTrackingPage`, `CustomerDashboardPage`), Farmer (`FarmerDashboardPage` — 8 modules), and Admin (`AdminDashboardPage` — 10 modules + `AdminAnalyticsPage`).
- **Performance & Responsiveness:** Route-level `React.lazy` code splitting (`391.71 kB` main chunk) and responsive CSS Grid layouts verified at `1280x800` and `375x812`.

---

## 15. Testing and Results

All tests below were executed after the final Phase 9 edits (see [08-qa-test-report.md](./08-qa-test-report.md) for the complete 15-item QA matrix):

| Test Suite | Command | Observed Result |
| :--- | :--- | :--- |
| **Oracle PL/SQL Verification** | `database/tests/01_verify_database.sql` | **9 / 9 PASSED** (19 tables, all objects `VALID`, negative stock blocked, single stock deduction/restore, review guard, `SP_GET_SALES_REPORT`). |
| **Backend Auth, API & Security** | `cd backend; npm.cmd test` | **17 / 17 PASSED, 0 failed** (`auth.test.js` 6/6, `api.test.js` 7/7, `security-and-qa.test.js` 4/4 including SQLi & `503` DB outage). |
| **Frontend Production Build** | `cd frontend; npm.cmd run build` | **PASSED in 6.13s** (`1701 modules transformed`, lazy route chunks, zero warnings). |
| **Docker Persistence Check** | `docker compose up -d --wait` + `test:db` | **PASSED** (`tazivo-oracle-26ai` healthy, `19` tables preserved across container restart/recreate). |
| **Live Browser UI QA** | `http://localhost:5173` (`1280x800` & `375x812`) | **PASSED** (`0` console errors, `0` mobile horizontal overflow, live Admin KPIs & Oracle Analytics verified). |

---

## 16. Screenshots

`[REVIEW REQUIRED: Capture and save high-resolution screenshots of your running application into docs/screenshots/ and embed them here before final PDF export:]`
1. `docs/screenshots/01-home-page.png` — Storefront Home Page (`/`).
2. `docs/screenshots/02-shop-search-filter.png` — Shop Page with live search & category filter (`/shop`).
3. `docs/screenshots/03-product-details-reviews.png` — Product Details with farm origin & verified reviews (`/products/:id`).
4. `docs/screenshots/04-checkout-cod.png` — Checkout Page with address & COD selection (`/checkout`).
5. `docs/screenshots/05-order-tracking.png` — Order Tracking Stepper & status timeline (`/orders/:id`).
6. `docs/screenshots/06-farmer-dashboard.png` — Farmer Dashboard showing products, stock & revenue (`/farmer/dashboard`).
7. `docs/screenshots/07-admin-dashboard.png` — Admin Console approvals & management (`/admin/dashboard`).
8. `docs/screenshots/08-admin-oracle-analytics.png` — Oracle Analytics & Audit History (`/admin/analytics`).
9. `docs/screenshots/09-mobile-responsive.png` — Mobile `375px` view with opened navigation drawer.

---

## 17. Conclusion

**Tazivo Organic** successfully fulfills all architectural, functional, security, and academic database requirements for a Farm-to-Consumer Organic Grocery E-commerce Management System. By placing transactional invariants (`FOR UPDATE` locking, `CHECK` constraints, `STOCK_DEDUCTED` guards), automated audit logging (`TRG_INVENTORY_STOCK_AUDIT`, `TRG_ORDERS_AUDIT_LOG`, `TRG_PRODUCTS_APPROVAL_AUDIT`), and analytical reporting (`VW_*`, `SP_GET_FARMER_PERFORMANCE_HAVING`, `FN_GET_MONTHLY_REVENUE`) directly inside **Oracle Database Free 26ai**, the platform eliminates duplicated business logic and guarantees data consistency end-to-end.

---

## 18. Future Work

1. **Commercial Payment Gateway Integration:** Connect a regional payment aggregator (e.g., SSLCommerz / bKash / Stripe) behind the existing payment service abstraction.
2. **Externalized Cache / Redis for Multi-Node Scaling:** Move JWT revocation, rate limiting, and idempotency keys out of single-node memory for horizontal Express scaling.
3. **Real-Time Courier & Notification Webhooks:** Add email/SMS notifications on order confirmation, dispatch, and low-stock farmer alerts.
4. **Cloud Object Storage for Media:** Migrate uploaded product images from local disk (`backend/uploads/`) to S3-compatible object storage with CDN caching.

---

## 19. References

1. Oracle Corporation. *Oracle AI Database Free 26ai Documentation & PL/SQL Language Reference*. https://docs.oracle.com/en/database/oracle/oracle-database/
2. Oracle Corporation. *node-oracledb — Oracle Database Driver for Node.js (Thin Mode Documentation)*. https://node-oracledb.readthedocs.io/
3. Meta Open Source. *React Documentation*. https://react.dev/
4. Vite. *Vite Next Generation Frontend Tooling*. https://vite.dev/
5. OpenJS Foundation. *Express.js Web Framework Documentation*. https://expressjs.com/
6. IETF. *RFC 7519: JSON Web Token (JWT)*. https://datatracker.ietf.org/doc/html/rfc7519
7. OWASP Foundation. *OWASP SQL Injection Prevention & API Security Top 10*. https://owasp.org/
8. `[REVIEW REQUIRED: Add your department-approved peer-reviewed journal/conference citations used in Section 6 (Literature Review).]`
