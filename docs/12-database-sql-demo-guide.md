# Tazivo Organic — Database SQL & PL/SQL Demonstration Guide

Use this step-by-step guide during your university lab evaluation or viva defense to demonstrate live **Oracle Database Free 26ai** features inside Docker (`tazivo-oracle-26ai`).

---

## 1. Connect to Oracle Interactive SQL*Plus
```powershell
docker exec -it tazivo-oracle-26ai sqlplus TAZIVO_APP/TazivoApp26ai!@localhost:1521/FREEPDB1
```
Run `SET PAGESIZE 50 LINESIZE 160 SERVEROUTPUT ON;` for clean formatting.

---

## 2. Show All 19 Normalized Tables & Valid PL/SQL Objects
```sql
SELECT TABLE_NAME FROM USER_TABLES ORDER BY TABLE_NAME;

SELECT OBJECT_TYPE, COUNT(*) AS TOTAL_COUNT
FROM USER_OBJECTS
WHERE STATUS = 'VALID'
GROUP BY OBJECT_TYPE
ORDER BY OBJECT_TYPE;
```
*Expected:* 19 tables, all `PROCEDURE`, `FUNCTION`, `PACKAGE`, `TRIGGER`, `VIEW`, `TABLE`, and `INDEX` objects `VALID` (0 invalid objects).

---

## 3. Demonstrate Foreign Keys, Constraints & Negative-Stock Protection
```sql
-- Inspect key CHECK and UNIQUE constraints
SELECT CONSTRAINT_NAME, TABLE_NAME, CONSTRAINT_TYPE, SEARCH_CONDITION
FROM USER_CONSTRAINTS
WHERE TABLE_NAME IN ('INVENTORY', 'ORDERS', 'REVIEWS', 'USERS')
  AND CONSTRAINT_TYPE IN ('C', 'U')
ORDER BY TABLE_NAME;

-- Attempt illegal negative stock (blocked by CK_INVENTORY_QTY_NONNEG -> ORA-02290)
UPDATE INVENTORY SET QUANTITY_AVAILABLE = -5 WHERE PRODUCT_ID = 1;
```

---

## 4. Demonstrate Multi-Table JOIN Queries & Reporting Views
```sql
-- Public approved storefront view (joins PRODUCTS, CATEGORIES, FARMERS, INVENTORY + rating functions)
SELECT PRODUCT_NAME, CATEGORY_NAME, FARM_NAME, PRICE, QUANTITY_AVAILABLE, AVG_RATING
FROM VW_CATALOG_PRODUCTS;

-- Unified order summary (joins ORDERS, USERS, PAYMENTS, DELIVERIES)
SELECT ORDER_NUMBER, CUSTOMER_NAME, TOTAL_AMOUNT, ORDER_STATUS, PAYMENT_METHOD, PAYMENT_STATUS, DELIVERY_STATUS
FROM VW_ORDER_SUMMARY;

-- Low stock alert view
SELECT SKU, PRODUCT_NAME, QUANTITY_AVAILABLE, REORDER_LEVEL, SHORTAGE_QTY, STOCK_STATUS
FROM VW_LOW_STOCK_REPORT;
```

---

## 5. Demonstrate `GROUP BY`, `HAVING`, and Window Ranking (`RANK()`)
```sql
-- Top-selling products ranked by revenue
SELECT SALES_RANK, PRODUCT_NAME, TOTAL_UNITS_SOLD, TOTAL_REVENUE, AVG_RATING
FROM VW_TOP_SELLING_PRODUCTS;

-- Monthly sales analytics
SELECT SALE_MONTH, TOTAL_ORDERS, TOTAL_UNITS_SOLD, ITEM_REVENUE, GROSS_ORDER_TOTAL
FROM VW_MONTHLY_SALES_ANALYTICS;

-- Execute Stored Procedure with HAVING filter (p_min_revenue = 500)
VARIABLE rc REFCURSOR;
EXEC SP_GET_FARMER_PERFORMANCE_HAVING(500, :rc);
PRINT rc;
```

---

## 6. Demonstrate Transactional Checkout, Cancellation & Audit Triggers
```sql
-- Run the full 9-test automated PL/SQL verification suite (rolls back test mutations cleanly)
@/path/to/01_verify_database.sql
```
Or inspect live trigger-generated audit logs from `STOCK_LOGS` and `AUDIT_LOGS`:
```sql
SELECT LOG_ID, PRODUCT_ID, CHANGE_TYPE, PREVIOUS_QTY, QUANTITY_DELTA, NEW_QTY, NOTES
FROM STOCK_LOGS
ORDER BY LOG_ID DESC
FETCH FIRST 10 ROWS ONLY;

SELECT AUDIT_ID, ENTITY_NAME, ENTITY_ID, ACTION_TYPE, OLD_VALUE, NEW_VALUE, DETAILS
FROM AUDIT_LOGS
ORDER BY AUDIT_ID DESC
FETCH FIRST 10 ROWS ONLY;
```
