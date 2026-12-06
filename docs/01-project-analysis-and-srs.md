# 1. Project Analysis & Software Requirements Specification (SRS)

## 1.1 Project Overview & Domain Analysis

### Problem Statement
Conventional grocery supply chains rely on multiple intermediaries between organic farmers and end consumers. This causes:
- **Loss of freshness & traceability:** Consumers struggle to verify whether produce is genuinely organic, recently harvested, and fairly priced.
- **Reduced margins for farmers:** Small and mid-scale organic farmers receive low farm-gate prices and lack direct digital storefronts.
- **Fragmented inventory & quality control:** Direct farmer listings without moderation risk inaccurate stock counts, unverified organic claims, and inconsistent fulfillment.

### Proposed Solution: Tazivo Organic
**Tazivo Organic** is a **Farm-to-Consumer Organic Grocery E-commerce Management System** that connects verified organic farmers/suppliers directly with consumers under administrative quality governance.

- **Customers** browse verified organic products, filter by category/origin, manage a persistent shopping cart, place orders, pay, track delivery status, and submit verified product reviews.
- **Farmers / Suppliers** register and submit organic produce listings (with harvest details, pricing, stock, and organic certification notes) and manage inventory and fulfillment status for their items.
- **Admins** moderate and approve/reject farmer accounts and product submissions before they appear on the storefront, manage master categories and users, oversee orders/payments, and analyze platform-wide sales and inventory reports powered by Oracle SQL and PL/SQL analytics.

### Scope Boundaries
**In Scope:**
- Three-role web platform (`CUSTOMER`, `FARMER`, `ADMIN`) with JWT authentication and RBAC.
- Product & category catalog with search, filtering, and farmer approval workflow.
- Persistent shopping cart, atomic checkout, stock reservation/deduction, simulated/sandbox payment recording, and delivery status tracking.
- Customer product reviews and ratings.
- Farmer inventory & order-item management dashboard.
- Admin moderation, user management, and sales/inventory reporting backed by Oracle views, procedures, functions, and triggers.

**Out of Scope (Phase 1–10 Baseline):**
- Native iOS/Android mobile apps (responsive web UI serves mobile viewports).
- Live third-party courier GPS hardware integration (delivery tracking uses structured milestone states updated by Admin/Farmer).
- Real merchant bank settlement in production (payment module records verifiable transaction references and supports mock/sandbox payment verification suitable for academic evaluation).

---

## 1.2 System Roles & Responsibilities

| Role | Code | Core Responsibilities |
| :--- | :--- | :--- |
| **Customer** | `CUSTOMER` | Register/login, browse & search approved organic products, manage cart, place orders, complete checkout/payment, track order delivery, write reviews for purchased products. |
| **Farmer / Supplier** | `FARMER` | Register as supplier, submit new organic products for Admin approval, update stock/price on owned products, view orders containing their products, update preparation/dispatch readiness. |
| **Admin** | `ADMIN` | Approve/reject farmer accounts and product submissions, manage categories, manage users (activate/suspend), monitor all orders & payments, update delivery milestones, view sales & inventory analytics reports. |

---

## 1.3 Software Requirements Specification (SRS)

### 1.3.1 Operating Environment
- **Client Browser:** Modern evergreen browsers (Chrome, Edge, Firefox, Safari) on desktop and mobile viewports.
- **Frontend Runtime:** React.js + Vite SPA served over HTTP/HTTPS.
- **Backend Runtime:** Node.js (LTS) + Express.js REST API server.
- **Database Engine:** Oracle Database Free 26ai inside a Docker Desktop Linux container.
- **Database Driver:** `node-oracledb` in **Thin Mode** using connection pooling.

### 1.3.2 Assumptions & Dependencies
1. Docker Desktop is installed on the host machine with sufficient RAM (at least 2–4 GB allocated for Oracle Database Free 26ai).
2. All sensitive credentials (`DB_USER`, `DB_PASSWORD`, `DB_CONNECTION_STRING`, `JWT_SECRET`) are injected via `.env` files excluded from version control.
3. All monetary values use fixed-precision numeric types (`NUMBER(10, 2)` in Oracle) to prevent floating-point rounding errors.
4. Product listings submitted by farmers default to `PENDING` approval and are hidden from customers until an Admin marks them `APPROVED`.

---

## 1.4 Functional Requirements

### Module A: User Registration & Authentication (`FR-AUTH`)
| ID | Requirement | Actor(s) | Priority |
| :--- | :--- | :--- | :--- |
| `FR-AUTH-01` | Users shall register with full name, unique email, phone number, password, and role (`CUSTOMER` or `FARMER`). Public self-registration as `ADMIN` shall be blocked. | Customer, Farmer | Must Have |
| `FR-AUTH-02` | Passwords shall be hashed using a strong one-way algorithm (`bcrypt`) before storage in Oracle. | System | Must Have |
| `FR-AUTH-03` | Registered users shall authenticate via email and password to receive a signed JWT containing user ID and role. | All Roles | Must Have |
| `FR-AUTH-04` | Farmer accounts may include farm name, location, and organic certification details and require Admin verification (`PENDING` → `ACTIVE`) before listing products (or products remain unapproved until verified). | Farmer, Admin | Must Have |
| `FR-AUTH-05` | Protected API routes shall validate JWT signatures and enforce role-based permissions (`RBAC`). | System | Must Have |
| `FR-AUTH-06` | Authenticated users shall view and update their own profile and shipping addresses. | All Roles | Should Have |

### Module B: Product & Category Management (`FR-PROD`)
| ID | Requirement | Actor(s) | Priority |
| :--- | :--- | :--- | :--- |
| `FR-PROD-01` | Admin shall create, read, update, and deactivate organic product categories (e.g., Vegetables, Fruits, Grains, Dairy, Honey & Oils). | Admin | Must Have |
| `FR-PROD-02` | Customers and guests shall browse only `APPROVED` and `ACTIVE` products with pagination, category filter, price range filter, and keyword search. | Guest, Customer | Must Have |
| `FR-PROD-03` | Product detail views shall display name, category, farm origin, organic badge/details, unit (e.g., kg, bunch, liter), price, available stock, description, image, and average rating. | Guest, Customer | Must Have |

### Module C: Farmer Product Submission & Approval (`FR-FARM`)
| ID | Requirement | Actor(s) | Priority |
| :--- | :--- | :--- | :--- |
| `FR-FARM-01` | Farmers shall submit new products with name, category, unit, price, initial stock quantity, harvest date/organic notes, and image URL/upload path. | Farmer | Must Have |
| `FR-FARM-02` | Newly submitted products shall enter `PENDING` status and not appear in public search/storefront until approved. | System | Must Have |
| `FR-FARM-03` | Admin shall inspect pending products and either `APPROVE` (making them visible to customers) or `REJECT` with a rejection reason. | Admin | Must Have |
| `FR-FARM-04` | Farmers shall edit their own product prices, descriptions, and stock levels; significant edits or re-submissions can be tracked via audit timestamps. | Farmer | Must Have |

### Module D: Shopping Cart (`FR-CART`)
| ID | Requirement | Actor(s) | Priority |
| :--- | :--- | :--- | :--- |
| `FR-CART-01` | Authenticated customers shall add approved, in-stock products to a persistent Oracle-backed shopping cart. | Customer | Must Have |
| `FR-CART-02` | Customers shall update item quantities or remove items from their cart. | Customer | Must Have |
| `FR-CART-03` | Cart additions and quantity updates shall validate against current available stock in Oracle. | System | Must Have |
| `FR-CART-04` | Cart totals (line subtotals and estimated order total) shall be recalculated dynamically from authoritative database product prices. | System | Must Have |

### Module E: Checkout & Order Management (`FR-ORD`)
| ID | Requirement | Actor(s) | Priority |
| :--- | :--- | :--- | :--- |
| `FR-ORD-01` | Customers shall proceed to checkout by selecting/entering a delivery address and payment method (`COD` or `ONLINE_SANDBOX`). | Customer | Must Have |
| `FR-ORD-02` | Order creation shall execute as an **atomic Oracle database transaction**: validate stock, create `ORDERS` header, create `ORDER_ITEMS` lines using price snapshot at purchase time, decrement product stock, and clear the customer's cart. | System | Must Have |
| `FR-ORD-03` | If any item has insufficient stock during checkout, the entire transaction shall roll back cleanly with a descriptive error. | System | Must Have |
| `FR-ORD-04` | Customers shall view their order history and detailed line-item breakdowns. | Customer | Must Have |
| `FR-ORD-05` | Customers may cancel an order only while its status is `PLACED` (before dispatch), triggering stock restoration via Oracle transaction/PL/SQL logic. | Customer | Should Have |

### Module F: Inventory Management (`FR-INV`)
| ID | Requirement | Actor(s) | Priority |
| :--- | :--- | :--- | :--- |
| `FR-INV-01` | System shall track real-time `STOCK_QTY` and `LOW_STOCK_THRESHOLD` per product. | System | Must Have |
| `FR-INV-02` | Oracle triggers or PL/SQL procedures shall log inventory movements (`INBOUND_RESTOCK`, `ORDER_DEDUCTION`, `ORDER_RESTORE`, `MANUAL_ADJUSTMENT`) in an `INVENTORY_LOGS` audit table. | System | Must Have |
| `FR-INV-03` | Farmers and Admins shall receive low-stock visibility/alerts when product quantity drops to or below threshold. | Farmer, Admin | Must Have |

### Module G: Payment & Delivery Tracking (`FR-PAY`)
| ID | Requirement | Actor(s) | Priority |
| :--- | :--- | :--- | :--- |
| `FR-PAY-01` | Each order shall have a corresponding payment record storing method, amount, transaction reference, payment status (`PENDING`, `PAID`, `FAILED`, `REFUNDED`), and timestamp. | System | Must Have |
| `FR-PAY-02` | Online sandbox payments shall simulate payment confirmation and update payment status to `PAID`; Cash-on-Delivery orders start as `PENDING` until marked `PAID` upon delivery. | Customer, Admin | Must Have |
| `FR-PAY-03` | Order delivery tracking shall follow a controlled status lifecycle: `PLACED` → `CONFIRMED` → `PACKED` → `SHIPPED` → `DELIVERED` (or `CANCELLED`). | Admin, Farmer | Must Have |
| `FR-PAY-04` | Every status transition shall record a timestamped entry in `DELIVERY_TRACKING` (or `ORDER_STATUS_HISTORY`) visible to the Customer. | System, Customer | Must Have |

### Module H: Product Reviews (`FR-REV`)
| ID | Requirement | Actor(s) | Priority |
| :--- | :--- | :--- | :--- |
| `FR-REV-01` | Customers who have purchased and received (`DELIVERED`) a product shall be permitted to submit a rating (1–5 stars) and text review. | Customer | Must Have |
| `FR-REV-02` | A customer may submit at most one review per product per order (enforced by unique constraint/business rule). | System | Must Have |
| `FR-REV-03` | Product average rating and review count shall be computed reliably (via Oracle SQL view or trigger/function) and displayed on product pages. | System | Must Have |

### Module I: Admin & Farmer Dashboards (`FR-DASH`)
| ID | Requirement | Actor(s) | Priority |
| :--- | :--- | :--- | :--- |
| `FR-DASH-01` | Farmer Dashboard shall show farmer KPIs (total products, pending approvals, low-stock items, orders containing farmer's items, total revenue earned). | Farmer | Must Have |
| `FR-DASH-02` | Admin Dashboard shall show platform KPIs (total users, pending farmer approvals, pending product approvals, total orders, gross revenue). | Admin | Must Have |
| `FR-DASH-03` | Admin shall manage user account statuses (`ACTIVE`, `SUSPENDED`) and approve/reject farmer verification requests. | Admin | Must Have |

### Module J: Sales & Inventory Reports (`FR-RPT`)
| ID | Requirement | Actor(s) | Priority |
| :--- | :--- | :--- | :--- |
| `FR-RPT-01` | Admin shall generate sales reports filtered by date range, category, and farmer using Oracle views and PL/SQL stored procedures. | Admin | Must Have |
| `FR-RPT-02` | Admin and Farmers shall view inventory health reports (low-stock, out-of-stock, and recent inventory audit logs). | Admin, Farmer | Must Have |
| `FR-RPT-03` | Reports shall support exportable tabular summaries (e.g., CSV export on frontend) for academic/business review. | Admin | Could Have |

---

## 1.5 Non-Functional Requirements

| Category | ID | Requirement | Target / Verification Criteria |
| :--- | :--- | :--- | :--- |
| **Security** | `NFR-SEC-01` | Password hashing & credential hygiene | `bcrypt` (cost >= 10); zero plain-text passwords in DB or logs. |
| **Security** | `NFR-SEC-02` | SQL Injection prevention | 100% of Oracle queries use bind variables (`:param`) via `node-oracledb`; no string concatenation in SQL. |
| **Security** | `NFR-SEC-03` | Environment & secret isolation | All secrets loaded via `.env`; `.env` ignored by `.gitignore`; `.env.example` provided without secrets. |
| **Security** | `NFR-SEC-04` | Authorization enforcement | Every protected endpoint enforces JWT verification and explicit role/ownership checks. |
| **Performance** | `NFR-PERF-01` | API response latency | Standard catalog/read API endpoints respond in < 300 ms under local single-node load. |
| **Performance** | `NFR-PERF-02` | Database connection efficiency | `node-oracledb` connection pool reused across requests (`poolMin`, `poolMax`) rather than opening per-request connections. |
| **Reliability & Integrity** | `NFR-REL-01` | ACID transactions | Checkout, stock deduction, payment logging, and order cancellation execute atomically with `COMMIT` / `ROLLBACK`. |
| **Reliability & Integrity** | `NFR-REL-02` | Referential integrity | Enforced at Oracle schema level via Primary Keys, Foreign Keys, `CHECK` constraints, and `NOT NULL` rules. |
| **Usability** | `NFR-USAB-01` | Responsive UI | Frontend renders cleanly across desktop (1280px+), tablet (768px), and mobile (375px+) viewports. |
| **Usability** | `NFR-USAB-02` | Clear user feedback | Loading indicators, inline form validation, and actionable error messages for all user flows. |
| **Maintainability** | `NFR-MAINT-01` | Modular codebase | Frontend, backend, and database scripts separated; backend layered into routes, controllers, services, and repositories/models. |
| **Portability** | `NFR-PORT-01` | Containerized DB reproducibility | Oracle Database Free 26ai spins up via standardized Docker Compose configuration and initialization scripts. |
