# 8. Phase 9 Integration, Security & QA Test Report

**Project:** Tazivo Organic — Farm-to-Consumer Organic Grocery E-commerce Management System  
**Database:** Oracle Database Free 26ai (`tazivo-oracle-26ai`, `FREEPDB1`, `node-oracledb` Thin Mode `6.10.0`)  
**Backend:** Node.js + Express (`backend/`) | **Frontend:** React + Vite (`frontend/`)

---

## 1. Test Coverage Matrix (All 15 Required Scenarios)

| # | Test Area | Verification Method | Observed Result |
| :---: | :--- | :--- | :--- |
| **1** | **Customer Registration** | `auth.test.js` & `api.test.js` (`POST /api/auth/register/customer`) | **PASS** — Creates `CUSTOMER` user with `bcrypt` hash (`$2...`), auto-creates cart, rejects duplicate email (`409`), blocks `ADMIN` signup (`403`). |
| **2** | **Login and Logout** | `auth.test.js` (`POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`) | **PASS** — Issues signed JWT (`exp`, `jti`), rejects invalid password (`401`), revokes JWT on logout (`401` on reuse). |
| **3** | **Farmer Registration & Approval** | `auth.test.js` & `api.test.js` (`POST /api/auth/register/farmer`, `PATCH /api/admin/farmers/:id/approval`) | **PASS** — Atomically creates `USERS` + `PENDING` `FARMERS` profile; Admin approval updates `VERIFICATION_STATUS` to `APPROVED`. |
| **4** | **Product Management** | `api.test.js` (`POST/PATCH/DELETE /api/products`, `POST /api/products/upload-image`) | **PASS** — Creates `PENDING` product + `INVENTORY` row atomically, uploads image to `/uploads/products/`, hides unapproved items from public shop until approved, and safely soft-deactivates ordered products on delete. |
| **5** | **Product Search** | `api.test.js` & Browser QA on `/shop` (`GET /api/products?search=Spinach`) | **PASS** — Filtering for `"Spinach"` returned 1 matching approved product (`Organic Red Spinach (Lal Shak)`). |
| **6** | **Shopping Cart** | `api.test.js` (`/api/cart/:userId/items`) | **PASS** — Adds items, validates approved status and available stock, computes subtotal via `FN_CALC_CART_TOTAL`. |
| **7** | **Checkout** | `api.test.js` & `CheckoutPage.jsx` (`POST /api/orders` + `X-Idempotency-Key`) | **PASS** — Retrying the exact same `X-Idempotency-Key` returns the existing order (`200`) instead of creating a duplicate order. |
| **8** | **Order Placement** | `01_verify_database.sql` & `api.test.js` (`SP_PLACE_ORDER`) | **PASS** — Atomically inserts `ORDERS`, `ORDER_ITEMS`, `PAYMENTS` (`COD`/`ONLINE_SANDBOX`), `DELIVERIES`, and clears `CART_ITEMS`. |
| **9** | **Inventory Deduction** | `01_verify_database.sql` & `api.test.js` (`STOCK_LOGS`, `CK_INVENTORY_QTY_NONNEG`) | **PASS** — Deducts exact ordered quantity once, writes 1 `ORDER_DEDUCTION` log per item, blocks negative stock (`ORA-02290`), and rolls back on insufficient stock (`409`). |
| **10** | **Order Cancellation** | `01_verify_database.sql` & `api.test.js` (`SP_CANCEL_ORDER`) | **PASS** — Restores exact stock once (`STOCK_DEDUCTED` `1 → 0`), updates payment & delivery status, and blocks duplicate cancellation (`-20020`). |
| **11** | **Admin Management** | `api.test.js` & Browser QA on `/admin/dashboard` | **PASS** — Live KPIs, user suspension (immediately blocking active JWT with `403`), farmer/product approvals, categories, deliveries, and complaint resolution verified. |
| **12** | **Sales Reports** | `api.test.js` & Browser QA on `/admin/analytics` | **PASS** — `GET /api/admin/reports/sales`, `GET /api/admin/analytics?minFarmerRevenue=100`, and `GET /api/admin/audit-history` verified against Oracle views & procedures. |
| **13** | **Role-Based Authorization** | `auth.test.js` & `api.test.js` | **PASS** — Blocks non-admins from `/api/admin/*` and `/api/complaints/:id` (`403`), blocks cross-farmer product/inventory edits (`403`), blocks cross-customer cart/profile access (`403`). |
| **14** | **Invalid Requests** | `security-and-qa.test.js` | **PASS** — Malformed JSON (`400`), unknown route (`404`), non-integer ID (`400`), invalid query params (`400`), and non-image MIME upload (`400`) all handled cleanly. |
| **15** | **Database Connection Failure** | `security-and-qa.test.js` (`errorHandler` & `/api/health`) | **PASS** — Oracle outage codes (`ORA-12541`, `NJS-500`) map cleanly to `503 Service Unavailable` without leaking credentials or stack traces, and recover to `200` once DB is reachable. |

---

## 2. Bugs & Gaps Identified and Fixed During Phase 9

1. **Database Connection Failures Returned `500` Instead of `503`:**
   - *Fix:* Updated [errorMiddleware.js](file:///c:/Users/Ready-To-Go/Desktop/Versity%20Final%20Year%20Project/Tazivo-Organic/backend/src/middleware/errorMiddleware.js) to translate Oracle network/pool outage errors (`NJS-*`, `ORA-125*`, `ORA-03113/4`, `ECONNREFUSED`) to `503 Service Unavailable`, and updated `/api/health` in [routes/index.js](file:///c:/Users/Ready-To-Go/Desktop/Versity%20Final%20Year%20Project/Tazivo-Organic/backend/src/routes/index.js) to return `503` cleanly when `checkDatabaseHealth()` fails.
2. **Invalid Product Query Parameters (`minPrice=abc`, `limit=-5`) Reached Oracle:**
   - *Fix:* Added declarative query validation on `GET /api/products` in [product.routes.js](file:///c:/Users/Ready-To-Go/Desktop/Versity%20Final%20Year%20Project/Tazivo-Organic/backend/src/routes/product.routes.js) returning `400 Bad Request` before querying Oracle.
3. **Malformed JSON Payloads & Auth Brute-Force Hardening:**
   - *Fix:* Handled `entity.parse.failed` in `errorMiddleware.js` (`400 Malformed JSON request body`) and added [rateLimitMiddleware.js](file:///c:/Users/Ready-To-Go/Desktop/Versity%20Final%20Year%20Project/Tazivo-Organic/backend/src/middleware/rateLimitMiddleware.js) to `/api/auth/login`.
4. **Mobile Navbar Horizontal Overflow at `375x812` (Found via Live Browser QA):**
   - *Issue:* Desktop `Login` and `Register` buttons remained inline in `<header>` on `375px` mobile screens, pushing the hamburger button off-screen right by ~106px.
   - *Fix:* Moved mobile auth actions inside `.nav-links.mobile-open` in [Navbar.jsx](file:///c:/Users/Ready-To-Go/Desktop/Versity%20Final%20Year%20Project/Tazivo-Organic/frontend/src/components/common/Navbar.jsx) and [global.css](file:///c:/Users/Ready-To-Go/Desktop/Versity%20Final%20Year%20Project/Tazivo-Organic/frontend/src/styles/global.css). Re-verified at `375x812`: `0` horizontal overflow in both logged-out and logged-in states.
5. **Frontend Main Bundle Chunk Warning (>500 kB):**
   - *Fix:* Applied `React.lazy` + `Suspense` route-level code splitting in [App.jsx](file:///c:/Users/Ready-To-Go/Desktop/Versity%20Final%20Year%20Project/Tazivo-Organic/frontend/src/App.jsx), reducing the main bundle to `391.71 kB` (`121.99 kB` gzipped) with zero build warnings.

---

## 3. Security, Persistence & UI Summary

- **SQL Injection Audit:** All SQL and PL/SQL calls across `backend/src/repositories/*.js` use parameterized Oracle bind variables (`:param`). Live SQL injection payloads (`' OR '1'='1`, `1; DROP TABLE USERS`) were rejected/neutralized.
- **Security Headers:** Helmet headers (`x-content-type-options: nosniff`, `x-dns-prefetch-control: off`) verified on responses.
- **Docker Restart & Recreate Persistence:** Verified `docker compose restart oracle-db` and `docker compose up -d --wait` (recreating `tazivo-oracle-26ai` with `/opt/oracle/checkDBStatus.sh` healthcheck). Persistent volume `tazivo_oracle_free_data` retained all 19 tables, PL/SQL objects, and data (`01_verify_database.sql` passed 9/9; `test:db` passed).
- **Automated Test Suites After Final Edit:**
  - `cd backend; npm.cmd test` → **17 / 17 passed, 0 failures** (`auth.test.js`, `api.test.js`, `security-and-qa.test.js`).
  - `cd frontend; npm.cmd run build` → **Passed in 6.13s**.
  - Live Browser QA (`http://localhost:5173`) → **Desktop `1280x800` & Mobile `375x812` passed with 0 console errors**.
