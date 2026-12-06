# Tazivo Organic — Entity-Relationship Diagram (ERD) & Normalization

## 1. Complete ER Diagram (17 Normalized Tables)

```mermaid
erDiagram
    ROLES ||--o{ USERS : "assigns"
    USERS ||--o| FARMERS : "extends (if FARMER)"
    USERS ||--o{ FARMERS : "verifies (ADMIN)"
    USERS ||--o{ ADDRESSES : "owns"
    USERS ||--o| CARTS : "has"
    USERS ||--o| WISHLISTS : "has"
    USERS ||--o{ ORDERS : "places (CUSTOMER)"
    USERS ||--o{ REVIEWS : "writes (CUSTOMER)"
    USERS ||--o{ PRODUCTS : "approves (ADMIN)"
    USERS ||--o{ DELIVERIES : "updates (ADMIN/FARMER)"
    USERS ||--o{ STOCK_LOGS : "triggers"

    FARMERS ||--o{ PRODUCTS : "supplies"
    FARMERS ||--o{ ORDER_ITEMS : "fulfills"

    CATEGORIES ||--o{ PRODUCTS : "classifies"

    PRODUCTS ||--|| INVENTORY : "tracks stock"
    PRODUCTS ||--o{ CART_ITEMS : "added to"
    PRODUCTS ||--o{ WISHLIST_ITEMS : "saved in"
    PRODUCTS ||--o{ ORDER_ITEMS : "ordered as"
    PRODUCTS ||--o{ REVIEWS : "receives"
    PRODUCTS ||--o{ STOCK_LOGS : "audits"

    CARTS ||--o{ CART_ITEMS : "contains"
    WISHLISTS ||--o{ WISHLIST_ITEMS : "contains"

    ADDRESSES ||--o{ ORDERS : "ships to"

    ORDERS ||--|{ ORDER_ITEMS : "includes"
    ORDERS ||--|| PAYMENTS : "settled by"
    ORDERS ||--|| DELIVERIES : "tracked by"
    ORDERS ||--o{ REVIEWS : "verifies purchase"
    ORDERS ||--o{ STOCK_LOGS : "references"

    ROLES {
        NUMBER role_id PK
        VARCHAR2 role_name UK
        VARCHAR2 description
        TIMESTAMP created_at
    }

    USERS {
        NUMBER user_id PK
        NUMBER role_id FK
        VARCHAR2 full_name
        VARCHAR2 email UK
        VARCHAR2 phone
        VARCHAR2 password_hash
        VARCHAR2 status
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }

    FARMERS {
        NUMBER farmer_id PK
        NUMBER user_id FK
        VARCHAR2 farm_name
        VARCHAR2 farm_location
        VARCHAR2 certification_no
        VARCHAR2 certification_body
        VARCHAR2 bio
        VARCHAR2 verification_status
        NUMBER verified_by FK
        TIMESTAMP verified_at
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }

    ADDRESSES {
        NUMBER address_id PK
        NUMBER user_id FK
        VARCHAR2 label
        VARCHAR2 recipient_name
        VARCHAR2 phone
        VARCHAR2 street_line
        VARCHAR2 city
        VARCHAR2 postal_code
        VARCHAR2 country
        NUMBER is_default
        TIMESTAMP created_at
    }

    CATEGORIES {
        NUMBER category_id PK
        VARCHAR2 category_name UK
        VARCHAR2 slug UK
        VARCHAR2 description
        NUMBER is_active
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }

    PRODUCTS {
        NUMBER product_id PK
        NUMBER farmer_id FK
        NUMBER category_id FK
        VARCHAR2 product_name
        VARCHAR2 sku UK
        VARCHAR2 description
        VARCHAR2 unit
        NUMBER price
        DATE harvest_date
        VARCHAR2 organic_notes
        VARCHAR2 image_url
        VARCHAR2 approval_status
        VARCHAR2 rejection_reason
        NUMBER approved_by FK
        TIMESTAMP approved_at
        NUMBER is_active
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }

    INVENTORY {
        NUMBER inventory_id PK
        NUMBER product_id FK
        NUMBER quantity_available
        NUMBER reserved_quantity
        NUMBER reorder_level
        TIMESTAMP last_restocked_at
        TIMESTAMP updated_at
    }

    CARTS {
        NUMBER cart_id PK
        NUMBER user_id FK
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }

    CART_ITEMS {
        NUMBER cart_item_id PK
        NUMBER cart_id FK
        NUMBER product_id FK
        NUMBER quantity
        TIMESTAMP added_at
    }

    WISHLISTS {
        NUMBER wishlist_id PK
        NUMBER user_id FK
        TIMESTAMP created_at
    }

    WISHLIST_ITEMS {
        NUMBER wishlist_item_id PK
        NUMBER wishlist_id FK
        NUMBER product_id FK
        TIMESTAMP added_at
    }

    ORDERS {
        NUMBER order_id PK
        VARCHAR2 order_number UK
        NUMBER customer_id FK
        NUMBER shipping_address_id FK
        VARCHAR2 shipping_snapshot
        NUMBER subtotal_amount
        NUMBER delivery_fee
        NUMBER total_amount
        VARCHAR2 order_status
        NUMBER stock_deducted
        VARCHAR2 notes
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }

    ORDER_ITEMS {
        NUMBER order_item_id PK
        NUMBER order_id FK
        NUMBER product_id FK
        NUMBER farmer_id FK
        NUMBER quantity
        NUMBER unit_price
        NUMBER line_total
    }

    PAYMENTS {
        NUMBER payment_id PK
        NUMBER order_id FK
        VARCHAR2 payment_method
        NUMBER amount
        VARCHAR2 payment_status
        VARCHAR2 transaction_ref UK
        TIMESTAMP paid_at
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }

    DELIVERIES {
        NUMBER delivery_id PK
        NUMBER order_id FK
        VARCHAR2 tracking_code UK
        VARCHAR2 delivery_status
        VARCHAR2 courier_name
        DATE estimated_delivery_date
        TIMESTAMP dispatched_at
        TIMESTAMP delivered_at
        NUMBER updated_by FK
        VARCHAR2 notes
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }

    REVIEWS {
        NUMBER review_id PK
        NUMBER product_id FK
        NUMBER customer_id FK
        NUMBER order_id FK
        NUMBER rating
        VARCHAR2 comment_text
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }

    STOCK_LOGS {
        NUMBER log_id PK
        NUMBER product_id FK
        VARCHAR2 change_type
        NUMBER quantity_delta
        NUMBER previous_qty
        NUMBER new_qty
        NUMBER reference_order_id FK
        NUMBER changed_by FK
        VARCHAR2 notes
        TIMESTAMP created_at
    }
```

---

## 2. Normalization Analysis (1NF → 3NF / BCNF)

- **1NF (Atomic Values & No Repeating Groups):** Every column holds an atomic scalar value; multi-item carts, wishlists, and orders are decomposed into `CART_ITEMS`, `WISHLIST_ITEMS`, and `ORDER_ITEMS`.
- **2NF (No Partial Dependencies):** Every table uses a single-column surrogate Primary Key (`*_ID`), and composite business uniqueness (such as `(CART_ID, PRODUCT_ID)` and `(ORDER_ID, PRODUCT_ID)`) has all non-key attributes functionally dependent on the full key.
- **3NF (No Transitive Dependencies):**
  - Role metadata (`ROLE_NAME`, `DESCRIPTION`) lives in `ROLES` rather than repeating on `USERS`.
  - Farm-specific attributes (`FARM_NAME`, `CERTIFICATION_NO`, `VERIFICATION_STATUS`) are isolated in `FARMERS` so non-farmer `USERS` do not carry nullable farm columns.
  - Stock quantities and reorder thresholds live in `INVENTORY` (1:1 with `PRODUCTS`), separating catalog metadata from mutable stock operations and row-level locking.
  - Payment and delivery lifecycles are separated into `PAYMENTS` and `DELIVERIES` instead of crowding `ORDERS`.
  - Historical snapshots (`SHIPPING_SNAPSHOT` on `ORDERS`, `UNIT_PRICE` on `ORDER_ITEMS`) are intentional domain snapshots required for immutable financial/audit records.
