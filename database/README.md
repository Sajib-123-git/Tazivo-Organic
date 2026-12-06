# Tazivo Organic — Oracle Database (Phase 2)

This directory contains the complete **Oracle Database Free 26ai** design, ER diagram, normalized DDL schema (17 tables), PL/SQL packages/functions/triggers/procedures/views, realistic seed data, SQL JOIN queries, and automated verification tests.

---

## Directory Layout

| Path | Description |
| :--- | :--- |
| [erd/er-diagram.md](./erd/er-diagram.md) | Full Mermaid ER Diagram (17 tables) and 1NF–3NF normalization analysis |
| [init/01_create_app_user.sql](./init/01_create_app_user.sql) | Creates `TAZIVO_APP` user in `FREEPDB1` with required privileges |
| [schema/01_users_roles_addresses.sql](./schema/01_users_roles_addresses.sql) | `ROLES`, `USERS`, `FARMERS`, `ADDRESSES` + constraints & indexes |
| [schema/02_catalog_inventory.sql](./schema/02_catalog_inventory.sql) | `CATEGORIES`, `PRODUCTS`, `INVENTORY` + negative-stock check constraint |
| [schema/03_carts_wishlists.sql](./schema/03_carts_wishlists.sql) | `CARTS`, `CART_ITEMS`, `WISHLISTS`, `WISHLIST_ITEMS` |
| [schema/04_orders_payments_reviews.sql](./schema/04_orders_payments_reviews.sql) | `ORDERS`, `ORDER_ITEMS`, `PAYMENTS`, `DELIVERIES`, `REVIEWS`, `STOCK_LOGS` |
| [schema/05_complaints.sql](./schema/05_complaints.sql) | `COMPLAINTS` table + trigger + sample support ticket |
| [plsql/01_packages_and_functions.sql](./plsql/01_packages_and_functions.sql) | `PKG_STOCK_CTX` + 5 PL/SQL calculation/check functions |
| [plsql/02_triggers.sql](./plsql/02_triggers.sql) | Timestamp triggers, `TRG_INVENTORY_STOCK_AUDIT`, `TRG_REVIEWS_VERIFIED_PURCHASE` |
| [plsql/03_procedures.sql](./plsql/03_procedures.sql) | `SP_PLACE_ORDER`, `SP_CANCEL_ORDER`, `SP_RESTOCK_PRODUCT`, `SP_UPDATE_DELIVERY_STATUS`, `SP_GET_SALES_REPORT` |
| [plsql/04_views.sql](./plsql/04_views.sql) | 5 reporting and storefront views |
| [plsql/05_phase8_analytics_and_audit.sql](./plsql/05_phase8_analytics_and_audit.sql) | `AUDIT_LOGS`, order/product audit triggers, monthly/top/low-stock analytics views, `SP_GET_FARMER_PERFORMANCE_HAVING` |
| [seeds/01_seed_data.sql](./seeds/01_seed_data.sql) | Realistic sample data (bcrypt hashes only; never plain-text passwords) |
| [queries/01_useful_join_queries.sql](./queries/01_useful_join_queries.sql) | 8 analytical & operational SQL JOIN queries |
| [queries/02_phase8_analytics_queries.sql](./queries/02_phase8_analytics_queries.sql) | Phase 8 `GROUP BY`, `HAVING`, window ranking & combined audit queries |
| [tests/01_verify_database.sql](./tests/01_verify_database.sql) | Automated PL/SQL test suite validating constraints, stock safety & reports |

---

## Key Architectural Safeguards

1. **No Negative Stock:** `INVENTORY.QUANTITY_AVAILABLE` enforces `CHECK (QUANTITY_AVAILABLE >= 0)`.
2. **No Duplicate Stock Deduction:** Stock deduction happens exclusively inside `SP_PLACE_ORDER` using deterministic row-level locking (`SELECT ... FOR UPDATE ORDER BY PRODUCT_ID`). `TRG_INVENTORY_STOCK_AUDIT` only records audit entries into `STOCK_LOGS` and never modifies `INVENTORY`. `ORDERS.STOCK_DEDUCTED` (`0`/`1`) guards against double restoration in `SP_CANCEL_ORDER`.
3. **No Plain-Text Passwords:** `USERS.PASSWORD_HASH` enforces minimum hash length and stores bcrypt digests only.

---

## Execution Order

### Step 1: Start Oracle Database Free 26ai Container
Copy `.env.example` to `.env` at the project root (if not already created), then run:
```powershell
docker compose up -d
```
Wait until Docker healthcheck reports `healthy`:
```powershell
docker ps
```

### Step 2: Create Application Schema User (`TAZIVO_APP`)
Run as `SYSDBA` inside the container (the script automatically switches to `FREEPDB1` and creates `USERS` tablespace if needed):
```powershell
(Get-Content .\database\init\01_create_app_user.sql -Raw) + "`nEXIT;" | docker exec -i tazivo-oracle-26ai sqlplus -s / as sysdba
```

### Step 3: Execute Schema, PL/SQL, and Seed Scripts in Exact Order (as `TAZIVO_APP`)
1. `database/schema/01_users_roles_addresses.sql`
2. `database/schema/02_catalog_inventory.sql`
3. `database/schema/03_carts_wishlists.sql`
4. `database/schema/04_orders_payments_reviews.sql`
5. `database/plsql/01_packages_and_functions.sql`
6. `database/plsql/02_triggers.sql`
7. `database/plsql/03_procedures.sql`
8. `database/plsql/04_views.sql`
9. `database/seeds/01_seed_data.sql`

PowerShell helper to run them sequentially and stop on any SQL error:
```powershell
$scripts = @(
  "database\schema\01_users_roles_addresses.sql",
  "database\schema\02_catalog_inventory.sql",
  "database\schema\03_carts_wishlists.sql",
  "database\schema\04_orders_payments_reviews.sql",
  "database\plsql\01_packages_and_functions.sql",
  "database\plsql\02_triggers.sql",
  "database\plsql\03_procedures.sql",
  "database\plsql\04_views.sql",
  "database\seeds\01_seed_data.sql"
)
foreach ($s in $scripts) {
  Write-Host "Running $s..."
  $content = "WHENEVER SQLERROR EXIT SQL.SQLCODE;`n" + (Get-Content $s -Raw) + "`nEXIT;"
  $content | docker exec -i tazivo-oracle-26ai sqlplus -s TAZIVO_APP/TazivoApp26ai!@localhost:1521/FREEPDB1
  if ($LASTEXITCODE -ne 0) { throw "Failed on $s" }
}
```

### Step 4: Run Automated Verification Suite & Sample JOIN Queries
```powershell
$testSql = (Get-Content .\database\tests\01_verify_database.sql -Raw) + "`nEXIT;"
$testSql | docker exec -i tazivo-oracle-26ai sqlplus -s TAZIVO_APP/TazivoApp26ai!@localhost:1521/FREEPDB1
```
Then test the analytical JOIN queries:
```powershell
$qSql = (Get-Content .\database\queries\01_useful_join_queries.sql -Raw) + "`nEXIT;"
$qSql | docker exec -i tazivo-oracle-26ai sqlplus -s TAZIVO_APP/TazivoApp26ai!@localhost:1521/FREEPDB1
```
