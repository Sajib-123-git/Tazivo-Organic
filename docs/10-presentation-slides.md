# Tazivo Organic — Project Presentation Slides (Defense / Viva Deck)

**Target Duration:** 12–15 Minutes (14 Slides)

---

### Slide 1: Title Slide
- **Title:** Tazivo Organic — Farm-to-Consumer Organic Grocery E-commerce Management System
- **Subtitle:** Full-Stack Web Application Powered by React, Express.js & Oracle Database Free 26ai
- **Presenter:** `[REVIEW REQUIRED: Student Name & ID]`
- **Supervisor:** `[REVIEW REQUIRED: Supervisor Name]`
- **Speaker Notes:** Introduce the domain motivation—bridging certified organic farmers and health-conscious households with strict database integrity.

---

### Slide 2: Problem Statement
- Consumers cannot verify organic claims or harvest freshness in conventional grocery chains.
- Small/mid-scale farmers lose margins to multi-tier intermediaries.
- Naive e-commerce backends risk overselling, negative inventory, and duplicate deductions under concurrent checkouts.
- Lack of automated database audit history for stock, order, and approval disputes.

---

### Slide 3: Objectives & System Roles
- **3 Strictly Separated Roles:**
  1. **Customer:** Browse/search verified organic goods, manage persistent cart, checkout (`COD` / `ONLINE_SANDBOX`), track orders, cancel eligible orders, submit reviews & complaints.
  2. **Farmer / Supplier:** Register farm, submit products with uploaded images, manage inventory, confirm/pack orders, track revenue.
  3. **Admin:** Approve/reject farmers & products, manage categories/users/payments/deliveries/complaints, analyze Oracle sales & audit reports.

---

### Slide 4: Technology Stack & Why Oracle 26ai
- **Frontend:** React 19 + Vite 6 + React Router + Axios (Responsive SPA, `React.lazy` code splitting).
- **Backend:** Node.js + Express.js (`Routes → Controllers → Services → Repositories`).
- **Database:** **Oracle Database Free 26ai** in **Docker Desktop**, connected via **`node-oracledb` Thin Mode** (pure JS, zero Instant Client binaries).
- **Security:** `bcryptjs` password hashing, JWT (`exp` + `jti` revocation), RBAC, parameterized bind variables, Helmet, rate limiting.

---

### Slide 5: System Architecture
- Present the 3-tier diagram from [02-system-architecture.md](./02-system-architecture.md):
  - React SPA (`localhost:5173`) → Vite `/api` & `/uploads` proxy → Express REST API (`localhost:5000`) → `node-oracledb` Thin Mode Pool → Oracle 26ai Container (`localhost:1521/FREEPDB1`) with persistent volume `tazivo_oracle_free_data`.

---

### Slide 6: Database Design (19 Normalized Tables)
- **Users & Access:** `ROLES`, `USERS`, `FARMERS`, `ADDRESSES`.
- **Catalog & Stock:** `CATEGORIES`, `PRODUCTS`, `INVENTORY` (`CHECK (QUANTITY_AVAILABLE >= 0)`).
- **Shopping & Orders:** `CARTS`, `CART_ITEMS`, `WISHLISTS`, `WISHLIST_ITEMS`, `ORDERS`, `ORDER_ITEMS` (price-snapshotted), `PAYMENTS`, `DELIVERIES`, `REVIEWS`.
- **Governance & Audit:** `COMPLAINTS`, `STOCK_LOGS`, `AUDIT_LOGS`.

---

### Slide 7: Transaction Safety & Concurrency Control
- **How `SP_PLACE_ORDER` prevents overselling & double-deduction:**
  1. `SAVEPOINT sp_place_order_start` + deterministic `FOR UPDATE` locking (`ORDER BY PRODUCT_ID`).
  2. Verifies `APPROVAL_STATUS = 'APPROVED'`, `IS_ACTIVE = 1`, and `QUANTITY_AVAILABLE >= QUANTITY`.
  3. Deducts stock once (`ORDERS.STOCK_DEDUCTED = 1`), clears `CART_ITEMS`, and creates `PAYMENTS` + `DELIVERIES` in one atomic commit.
  4. Backend `X-Idempotency-Key` + in-flight lock blocks accidental double-clicks.
  5. `SP_CANCEL_ORDER` restores stock once (`1 → 0`) and rejects duplicate cancellations (`-20020`).

---

### Slide 8: Oracle PL/SQL & Automated Audit Triggers
- **6 Stored Procedures:** `SP_PLACE_ORDER`, `SP_CANCEL_ORDER`, `SP_RESTOCK_PRODUCT`, `SP_UPDATE_DELIVERY_STATUS`, `SP_GET_SALES_REPORT`, `SP_GET_FARMER_PERFORMANCE_HAVING`.
- **7 Functions:** `FN_GET_FARMER_REVENUE`, `FN_CALC_CART_TOTAL`, `FN_GET_MONTHLY_REVENUE`, `FN_GET_PRODUCT_AVG_RATING`, etc.
- **Triggers:** `TRG_INVENTORY_STOCK_AUDIT` (with `PKG_STOCK_CTX`), `TRG_ORDERS_AUDIT_LOG`, `TRG_PRODUCTS_APPROVAL_AUDIT`, `TRG_REVIEWS_VERIFIED_PURCHASE`.
- **8 Reporting Views:** Monthly sales, top-selling (`RANK() OVER`), farmer revenue, category revenue, low-stock alerts.

---

### Slide 9: Security & RBAC Highlights
- Zero plain-text passwords (`bcrypt` cost 10); `PASSWORD_HASH` stripped from all API responses.
- Public `ADMIN` signup blocked (`403`); suspended users blocked immediately on live DB check (`403`).
- Strict ownership checks prevent Farmer A from viewing/editing/restocking Farmer B's products (`403`) or Customer A from accessing Customer B's cart/orders (`403`).
- 100% bind variables (`:param`) prevent SQL injection.

---

### Slide 10: Customer Experience (Storefront & Purchase Flow)
- Live Home, Shop (debounced search, category/price filters), Product Details + verified reviews, persistent Cart Drawer & Cart Page, Checkout (Address + COD/Sandbox), 5-step Order Tracking, Order Cancellation, and Support Complaints.

---

### Slide 11: Farmer & Admin Operational Dashboards
- **Farmer Dashboard (`/farmer/dashboard`):** Profile, Add/Edit/Delete products, real image upload, restock + audit logs, incoming orders, sales history & revenue.
- **Admin Console (`/admin/dashboard`):** Overview KPIs, Customer/User management, Farmer/Product approvals, Categories, Orders, Inventory, Payments, Deliveries, Complaints.

---

### Slide 12: Oracle Admin Analytics Page (`/admin/analytics`)
- Live KPI cards (`FN_GET_MONTHLY_REVENUE`), Monthly Sales bar visualization (`VW_MONTHLY_SALES_ANALYTICS`), Farmer Performance with dynamic `HAVING` threshold (`SP_GET_FARMER_PERFORMANCE_HAVING`), Top Selling Products (`VW_TOP_SELLING_PRODUCTS`), Low Stock Report, and combined Trigger Audit History.

---

### Slide 13: Testing, QA & Verification Results
- **Oracle PL/SQL Suite (`01_verify_database.sql`):** 9 / 9 Passed.
- **Backend Automated Suites (`auth.test.js`, `api.test.js`, `security-and-qa.test.js`):** 17 / 17 Passed (`0` failures).
- **Frontend Vite Build:** Clean (`391.71 kB` main bundle, route lazy loading).
- **Docker Persistence:** Data & all 19 tables verified across `docker compose restart` and container recreate.
- **Live Browser QA:** Desktop `1280x800` & Mobile `375x812` passed with `0` console errors and `0` horizontal overflow.

---

### Slide 14: Conclusion & Future Work
- **Conclusion:** Production-grade academic system proving clean separation of React, Express, and Oracle 26ai PL/SQL without duplicated business logic.
- **Future Work:** Commercial payment gateway integration, Redis-backed distributed sessions/rate-limits, automated email/SMS notifications, and cloud object storage.
- **Thank You — Questions & Live Demo Ready!**
