# Tazivo Organic — Viva Questions & Answers Guide

Prepared from actual implementation details to help you defend architectural, database, security, and full-stack decisions in your university viva.

---

## Section A: Oracle Database & PL/SQL

**Q1. Why did you choose Oracle Database Free 26ai instead of MongoDB, MySQL, or SQLite?**  
**A:** E-commerce inventory and order placement require strict ACID transactions, row-level locking (`FOR UPDATE`), database-enforced `CHECK` constraints (`QUANTITY_AVAILABLE >= 0`), and rich PL/SQL constructs (`PKG_STOCK_CTX`, stored procedures, `SYS_REFCURSOR`, triggers, analytical views, and window functions like `RANK() OVER`). MongoDB lacks multi-table relational integrity, and SQLite is unsuitable for concurrent multi-user server pools.

**Q2. What is `node-oracledb` Thin Mode and why did you use it?**  
**A:** Thin Mode (`oracledb@6.10.0`) is a pure-JavaScript driver mode that communicates directly with Oracle Database over TCP/IP (port `1521`) without requiring OS-specific Oracle Instant Client binaries or C++ library paths. This makes local setup on Windows and Dockerized deployments portable and reliable.

**Q3. How do you prevent negative stock during concurrent checkouts?**  
**A:** Two layers protect stock:
1. **Constraint layer:** `INVENTORY` defines `CONSTRAINT CK_INVENTORY_QTY_NONNEG CHECK (QUANTITY_AVAILABLE >= 0)`.
2. **Procedural locking layer:** `SP_PLACE_ORDER` executes `SELECT ... FROM PRODUCTS p JOIN INVENTORY i ... FOR UPDATE OF i.QUANTITY_AVAILABLE` ordered deterministically by `PRODUCT_ID` (preventing deadlocks), verifies `v_avail_qty >= rec.QUANTITY`, and rolls back cleanly (`-20006`) if any item has insufficient stock.

**Q4. How do you prevent duplicate stock deduction or duplicate stock restoration?**  
**A:**
- Stock deduction happens **only** inside `SP_PLACE_ORDER` (no trigger on `ORDER_ITEMS` deducts stock).
- `TRG_INVENTORY_STOCK_AUDIT` only inserts an audit record into `STOCK_LOGS`; it never modifies `INVENTORY`.
- `ORDERS.STOCK_DEDUCTED` (`1` when placed, flipped to `0` on cancel) ensures `SP_CANCEL_ORDER` restores stock **only once** and rejects duplicate cancellation attempts (`-20020`).
- On the API/UI side, `CheckoutPage` sends a unique `X-Idempotency-Key` header checked by `orderService.js`.

**Q5. Why does `ORDER_ITEMS` store `UNIT_PRICE` instead of only referencing `PRODUCTS.PRICE`?**  
**A:** Farmers can edit product prices later. Snapshotting `UNIT_PRICE` onto `ORDER_ITEMS` at checkout guarantees historical invoices, customer receipts, and farmer revenue reports remain accurate forever.

**Q6. Explain why `VW_MONTHLY_SALES_ANALYTICS` and `SP_GET_SALES_REPORT` use a CTE (`WITH order_totals AS (...)`) instead of `SUM(DISTINCT o.TOTAL_AMOUNT)`.**  
**A:** Joining `ORDERS` with `ORDER_ITEMS` repeats `o.TOTAL_AMOUNT` once per line item. Using `SUM(DISTINCT o.TOTAL_AMOUNT)` would wrongly drop a second order if two orders happened to have the exact same total amount (e.g., two `৳420` orders). Pre-aggregating per `ORDER_ID` in a CTE guarantees exact totals.

**Q7. How does `TRG_INVENTORY_STOCK_AUDIT` know whether a stock change came from an order, a cancellation, or a restock?**  
**A:** Before updating `INVENTORY`, `SP_PLACE_ORDER`, `SP_CANCEL_ORDER`, and `SP_RESTOCK_PRODUCT` call `PKG_STOCK_CTX.SET_CONTEXT(...)` to store the change type (`ORDER_DEDUCTION`, `ORDER_RESTORE`, `RESTOCK`), order ID, and user ID in Oracle package state. The `AFTER INSERT OR UPDATE` trigger reads `PKG_STOCK_CTX` and writes a single `STOCK_LOGS` row, defaulting to `MANUAL_ADJUSTMENT` for direct SQL updates.

**Q8. How do you enforce that only verified buyers can review a product?**  
**A:** `TRG_REVIEWS_VERIFIED_PURCHASE` (`BEFORE INSERT ON REVIEWS`) queries `ORDERS` joined with `ORDER_ITEMS` to confirm the `CUSTOMER_ID` owns `ORDER_ID`, `ORDER_STATUS = 'DELIVERED'`, and the product exists in that order. Additionally, `UQ_REVIEWS_CUST_PROD_ORD` limits customers to one review per product per order.

**Q9. How do you demonstrate `GROUP BY` and `HAVING` in your project?**  
**A:** `SP_GET_FARMER_PERFORMANCE_HAVING(p_min_revenue, OUT p_cursor)` groups sales by farmer and filters `HAVING NVL(ROUND(SUM(oi.LINE_TOTAL), 2), 0) >= NVL(p_min_revenue, 0)`, which is wired directly to the **Min Farmer Revenue (HAVING ৳)** input on `/admin/analytics`. `VW_TOP_SELLING_PRODUCTS` also uses `GROUP BY ... HAVING SUM(oi.QUANTITY) > 0` with `RANK() OVER`.

---

## Section B: Node.js, Express & Security

**Q10. Why did you organize the backend into `Routes → Controllers → Services → Repositories`?**  
**A:** Separating concerns keeps HTTP routing/validation in `routes` & `controllers`, business workflows and transactions in `services`, and parameterized Oracle SQL/PL-SQL in `repositories`. It prevents duplicate SQL queries and makes automated testing straightforward.

**Q11. How do you prevent SQL Injection?**  
**A:** 100% of queries in `backend/src/repositories/*.js` use `node-oracledb` bind variables (`:email`, `:productId`, `:search`). User input is never concatenated into SQL strings. This was verified by automated SQLi payload tests in `tests/security-and-qa.test.js`.

**Q12. How do you handle JWT expiration and logout?**  
**A:** Login signs JWTs with `expiresIn` (`1d`) and a unique `jti`. `POST /api/auth/logout` records the `jti` in `tokenBlacklist.js` until its natural expiration, so subsequent requests with a logged-out token immediately fail with `401`. Also, `authenticate` queries live `USERS.STATUS` in Oracle so suspended users are blocked immediately with `403`.

**Q13. How do you prevent a Farmer from modifying another Farmer's products or inventory?**  
**A:** `authMiddleware` resolves `req.user.farmerId` from the `FARMERS` table. Controllers (`productController.js`, `inventoryController.js`, `farmerController.js`, `orderController.js`) compare the target record's `FARMER_ID` against `req.user.farmerId` and throw `403 Forbidden` on mismatch.

**Q14. What happens if a Farmer tries to delete a product that customers have already ordered?**  
**A:** `productRepository.deleteProductById` checks `ORDER_ITEMS`. If orders reference the product, it safely soft-deactivates it (`IS_ACTIVE = 0`) instead of violating `FK_ORDER_ITEMS_PRODUCT`, preserving past order invoices. Unused products are deleted cleanly.

**Q15. How does the backend respond if Oracle Database goes offline?**  
**A:** `errorMiddleware.js` detects Oracle network/pool codes (`NJS-*`, `ORA-125*`, `ORA-03113/4`, `ECONNREFUSED`) and `/api/health` catches `checkDatabaseHealth()` errors, returning HTTP `503 Service Unavailable` with a safe JSON message without exposing database credentials or internal stack traces.

---

## Section C: React Frontend & Architecture

**Q16. Does React ever connect directly to Oracle Database?**  
**A:** Never. React communicates strictly over HTTP/JSON with the Express REST API (`VITE_API_BASE_URL=/api` proxied to `http://localhost:5000`), keeping database credentials isolated in `backend/.env`.

**Q17. How do you prevent unapproved farmer products from appearing in the Shop?**  
**A:** Public `GET /api/products` filters `p.APPROVAL_STATUS = 'APPROVED' AND p.IS_ACTIVE = 1 AND c.IS_ACTIVE = 1 AND f.VERIFICATION_STATUS = 'APPROVED'`. Even if `?includeUnapproved=true` is passed in the query string, `productController.js` ignores it for guests/customers and scopes it to `req.user.farmerId` for farmers.

**Q18. How did you optimize frontend bundle performance and mobile responsiveness?**  
**A:** Route-level `React.lazy` + `Suspense` splits Customer, Farmer, and Admin dashboards into separate chunks (`391.71 kB` main bundle). During Phase 9 browser QA at `375x812`, we also identified and fixed a mobile navbar horizontal overflow by moving mobile auth buttons into the hamburger dropdown menu.
