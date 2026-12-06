# 7. Oracle PL/SQL & Advanced Analytics Documentation (Phase 8)

This document catalogs every Oracle Database Free 26ai PL/SQL object, reporting view, analytical query pattern, transaction mechanism, and audit trigger implemented in **Tazivo Organic**, along with its direct business purpose.

---

## 1. Stored Procedures

| Procedure | Parameters | Business Purpose & Transaction Safety |
| :--- | :--- | :--- |
| `SP_PLACE_ORDER` | `p_customer_id`, `p_address_id`, `p_payment_method`, `p_delivery_fee`, `p_notes`, `OUT p_order_id`, `OUT p_order_number` | Executes atomic checkout using `SAVEPOINT sp_place_order_start` and deterministic `SELECT ... FOR UPDATE ORDER BY PRODUCT_ID` row locks. Validates active customer, shipping address ownership, approved/active products, and available stock; creates `ORDERS` (`STOCK_DEDUCTED = 1`), price-snapshotted `ORDER_ITEMS`, `PAYMENTS`, `DELIVERIES`; deducts `INVENTORY` once via `PKG_STOCK_CTX`; and clears `CART_ITEMS`. Rolls back cleanly if any item lacks stock. |
| `SP_CANCEL_ORDER` | `p_order_id`, `p_actor_user_id`, `p_reason` | Locks the order row (`FOR UPDATE`), permits cancellation only for `PLACED` or `CONFIRMED`, restores stock **only once** (`STOCK_DEDUCTED = 1 → 0`), updates payment (`REFUNDED`/`FAILED`) and delivery (`CANCELLED`), and blocks duplicate cancellations (`-20020`). |
| `SP_RESTOCK_PRODUCT` | `p_product_id`, `p_add_qty`, `p_actor_user_id`, `p_notes` | Locks the inventory row, sets `PKG_STOCK_CTX` to `'RESTOCK'`, increments `QUANTITY_AVAILABLE`, and stamps `LAST_RESTOCKED_AT`. |
| `SP_UPDATE_DELIVERY_STATUS` | `p_order_id`, `p_new_status`, `p_actor_user_id`, `p_notes` | Synchronizes `ORDERS.ORDER_STATUS` and `DELIVERIES.DELIVERY_STATUS`, records `DISPATCHED_AT` / `DELIVERED_AT` timestamps, and automatically marks Cash-on-Delivery (`COD`) payments as `PAID` upon `DELIVERED`. |
| `SP_GET_SALES_REPORT` | `p_start_date`, `p_end_date`, `OUT p_cursor` | Returns daily order count, units sold, item revenue, and delivery fees via `SYS_REFCURSOR` using an order-level CTE to prevent duplicate-amount aggregation errors. |
| `SP_GET_FARMER_PERFORMANCE_HAVING` | `p_min_revenue`, `OUT p_cursor` | Returns farmer-wise order count, units sold, and gross revenue filtered dynamically via `GROUP BY` + `HAVING NVL(ROUND(SUM(oi.LINE_TOTAL), 2), 0) >= :minRevenue`. |

---

## 2. PL/SQL Functions

| Function | Signature | Business Purpose |
| :--- | :--- | :--- |
| `FN_GET_PRODUCT_AVG_RATING` | `(p_product_id) RETURN NUMBER` | Computes rounded average star rating (`0` if unreviewed) for storefront & top-product views. |
| `FN_GET_PRODUCT_REVIEW_COUNT` | `(p_product_id) RETURN NUMBER` | Returns total verified review count per product. |
| `FN_CALC_CART_TOTAL` | `(p_user_id) RETURN NUMBER` | Computes authoritative live cart subtotal from approved, active products in Oracle. |
| `FN_GET_FARMER_REVENUE` | `(p_farmer_id) RETURN NUMBER` | Calculates total gross item revenue earned by a farmer excluding `CANCELLED` orders. |
| `FN_IS_STOCK_AVAILABLE` | `(p_product_id, p_qty) RETURN NUMBER` | Returns `1` only if product is `APPROVED`, `IS_ACTIVE = 1`, and `QUANTITY_AVAILABLE >= p_qty`. |
| `FN_GET_MONTHLY_REVENUE` | `(p_year, p_month) RETURN NUMBER` | Computes gross platform revenue for a specific calendar year and month (powering Admin monthly KPIs). |
| `FN_GET_PRODUCT_TOTAL_SOLD` | `(p_product_id) RETURN NUMBER` | Calculates cumulative non-cancelled units sold for a product. |

---

## 3. Packages & Triggers (Automated Audit History)

- **`PKG_STOCK_CTX`:** Session package passing structured audit metadata (`G_CHANGE_TYPE`, `G_ORDER_ID`, `G_USER_ID`, `G_NOTES`) into inventory audit triggers without mutating `INVENTORY` inside triggers.
- **`TRG_INVENTORY_STOCK_AUDIT` (`AFTER INSERT OR UPDATE OF QUANTITY_AVAILABLE ON INVENTORY`):** Automatically logs every initial stock entry, restock, order deduction, order restoration, and manual adjustment into `STOCK_LOGS` with `PREVIOUS_QTY`, `QUANTITY_DELTA`, `NEW_QTY`, and `REFERENCE_ORDER_ID`.
- **`TRG_ORDERS_AUDIT_LOG` (`AFTER INSERT OR UPDATE OF ORDER_STATUS ON ORDERS`):** Records order creation and every status transition (`OLD_VALUE → NEW_VALUE`) into `AUDIT_LOGS`.
- **`TRG_PRODUCTS_APPROVAL_AUDIT` (`AFTER INSERT OR UPDATE OF APPROVAL_STATUS ON PRODUCTS`):** Records every farmer product submission and Admin approval/rejection decision into `AUDIT_LOGS`.
- **`TRG_REVIEWS_VERIFIED_PURCHASE` (`BEFORE INSERT ON REVIEWS`):** Enforces business integrity so only customers with a `DELIVERED` order containing that product can publish a review.
- **`TRG_*_UPD_TS` Triggers:** Automatically maintain `UPDATED_AT := SYSTIMESTAMP` across transactional tables.

---

## 4. Reporting Views

| View | Underlying Sources | Business Support |
| :--- | :--- | :--- |
| `VW_CATALOG_PRODUCTS` | `PRODUCTS`, `CATEGORIES`, `FARMERS`, `INVENTORY` + rating functions | Exposes only approved, active products from verified farms to the storefront. |
| `VW_ORDER_SUMMARY` | `ORDERS`, `USERS`, `PAYMENTS`, `DELIVERIES`, `ORDER_ITEMS` | Powers customer order history, farmer fulfillment queues, and admin order console. |
| `VW_FARMER_SALES_REPORT` | `FARMERS`, `ORDER_ITEMS`, `ORDERS` | Summarizes farmer-wise orders, units sold, and gross revenue. |
| `VW_INVENTORY_HEALTH` | `INVENTORY`, `PRODUCTS`, `CATEGORIES`, `FARMERS` | Classifies stock into `IN_STOCK`, `LOW_STOCK`, and `OUT_OF_STOCK`. |
| `VW_CATEGORY_SALES_SUMMARY` | `CATEGORIES`, `PRODUCTS`, `ORDER_ITEMS`, `ORDERS` | Tracks product count, units sold, and revenue per organic category. |
| `VW_MONTHLY_SALES_ANALYTICS` | `ORDERS`, `ORDER_ITEMS` (CTE per `ORDER_ID`) | Aggregates monthly orders, units sold, item revenue, and gross order totals without double-counting. |
| `VW_TOP_SELLING_PRODUCTS` | `ORDER_ITEMS`, `ORDERS`, `PRODUCTS`, `CATEGORIES`, `FARMERS` | Uses `GROUP BY`, `HAVING SUM(oi.QUANTITY) > 0`, and `RANK() OVER (...)` to rank top-performing organic items. |
| `VW_LOW_STOCK_REPORT` | `VW_INVENTORY_HEALTH`, `PRODUCTS`, `FARMERS`, `USERS` | Surfaces shortage quantities and farmer email contacts for urgent restocking. |

---

## 5. Transaction Handling & Concurrency Guarantees

1. **Row-Level Locking (`FOR UPDATE`):** `SP_PLACE_ORDER` locks `INVENTORY` rows in ascending `PRODUCT_ID` order, preventing deadlocks and race conditions during simultaneous checkouts.
2. **Single Deduction Guarantee:** Stock is deducted exclusively inside `SP_PLACE_ORDER` (`ORDERS.STOCK_DEDUCTED = 1`), and restored exclusively inside `SP_CANCEL_ORDER` (`1 → 0`), preventing duplicate deductions or duplicate restorations.
3. **Check Constraints:** `CK_INVENTORY_QTY_NONNEG (QUANTITY_AVAILABLE >= 0)` guarantees negative stock can never be committed by any code path.
4. **No Duplicate Business Logic:** Express analytics endpoints (`GET /api/admin/analytics`, `GET /api/admin/audit-history`) query these Oracle views, functions, and procedures directly rather than recomputing totals in JavaScript.
