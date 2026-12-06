-- ============================================================================
-- Script: 03_procedures.sql
-- Schema: TAZIVO_APP (Oracle Database Free 26ai)
-- Purpose: Transaction-safe order placement, cancellation, restock & reporting
-- Note: Callers control COMMIT / ROLLBACK; procedures use SAVEPOINT for safety.
-- ============================================================================

-- 1. SP_PLACE_ORDER: Atomic checkout from persistent cart with row-level locking
CREATE OR REPLACE PROCEDURE SP_PLACE_ORDER(
    p_customer_id    IN  NUMBER,
    p_address_id     IN  NUMBER,
    p_payment_method IN  VARCHAR2,
    p_delivery_fee   IN  NUMBER   DEFAULT 60,
    p_notes          IN  VARCHAR2 DEFAULT NULL,
    p_order_id       OUT NUMBER,
    p_order_number   OUT VARCHAR2
) IS
    v_cart_id          CARTS.CART_ID%TYPE;
    v_user_status      USERS.STATUS%TYPE;
    v_ship_snapshot    ORDERS.SHIPPING_SNAPSHOT%TYPE;
    v_subtotal         NUMBER(12, 2) := 0;
    v_total            NUMBER(12, 2) := 0;
    v_item_count       NUMBER := 0;
    v_avail_qty        INVENTORY.QUANTITY_AVAILABLE%TYPE;
    v_prod_price       PRODUCTS.PRICE%TYPE;
    v_farmer_id        PRODUCTS.FARMER_ID%TYPE;
    v_approval_status  PRODUCTS.APPROVAL_STATUS%TYPE;
    v_is_active        PRODUCTS.IS_ACTIVE%TYPE;
    v_prod_name        PRODUCTS.PRODUCT_NAME%TYPE;
    v_payment_status   PAYMENTS.PAYMENT_STATUS%TYPE;
    v_tx_ref           PAYMENTS.TRANSACTION_REF%TYPE;
    v_paid_at          PAYMENTS.PAID_AT%TYPE;
    v_tracking_code    DELIVERIES.TRACKING_CODE%TYPE;
BEGIN
    SAVEPOINT sp_place_order_start;

    -- Validate payment method
    IF p_payment_method NOT IN ('COD', 'ONLINE_SANDBOX') THEN
        RAISE_APPLICATION_ERROR(-20001, 'Invalid payment method. Must be COD or ONLINE_SANDBOX.');
    END IF;

    IF NVL(p_delivery_fee, 0) < 0 THEN
        RAISE_APPLICATION_ERROR(-20002, 'Delivery fee cannot be negative.');
    END IF;

    -- Verify active customer
    SELECT STATUS INTO v_user_status
    FROM USERS
    WHERE USER_ID = p_customer_id;

    IF v_user_status <> 'ACTIVE' THEN
        RAISE_APPLICATION_ERROR(-20003, 'Customer account is not active.');
    END IF;

    -- Verify address belongs to customer and build snapshot
    SELECT RECIPIENT_NAME || ' (' || PHONE || '), ' || STREET_LINE || ', ' || CITY || ' - ' || POSTAL_CODE || ', ' || COUNTRY
    INTO v_ship_snapshot
    FROM ADDRESSES
    WHERE ADDRESS_ID = p_address_id
      AND USER_ID = p_customer_id;

    -- Locate customer cart
    BEGIN
        SELECT CART_ID INTO v_cart_id
        FROM CARTS
        WHERE USER_ID = p_customer_id
        FOR UPDATE;
    EXCEPTION
        WHEN NO_DATA_FOUND THEN
            RAISE_APPLICATION_ERROR(-20004, 'Customer does not have an active cart.');
    END;

    -- Deterministic lock ordering by PRODUCT_ID prevents deadlocks across concurrent checkouts
    FOR rec IN (
        SELECT ci.PRODUCT_ID, ci.QUANTITY
        FROM CART_ITEMS ci
        WHERE ci.CART_ID = v_cart_id
        ORDER BY ci.PRODUCT_ID
    ) LOOP
        v_item_count := v_item_count + 1;

        SELECT p.PRODUCT_NAME, p.PRICE, p.FARMER_ID, p.APPROVAL_STATUS, p.IS_ACTIVE, i.QUANTITY_AVAILABLE
        INTO v_prod_name, v_prod_price, v_farmer_id, v_approval_status, v_is_active, v_avail_qty
        FROM PRODUCTS p
        JOIN INVENTORY i ON i.PRODUCT_ID = p.PRODUCT_ID
        WHERE p.PRODUCT_ID = rec.PRODUCT_ID
        FOR UPDATE OF i.QUANTITY_AVAILABLE;

        IF v_approval_status <> 'APPROVED' OR v_is_active <> 1 THEN
            RAISE_APPLICATION_ERROR(-20005, 'Product "' || v_prod_name || '" is unavailable for purchase.');
        END IF;

        IF v_avail_qty < rec.QUANTITY THEN
            RAISE_APPLICATION_ERROR(-20006, 'Insufficient stock for "' || v_prod_name || '". Available: ' || v_avail_qty);
        END IF;

        v_subtotal := v_subtotal + ROUND(rec.QUANTITY * v_prod_price, 2);
    END LOOP;

    IF v_item_count = 0 THEN
        RAISE_APPLICATION_ERROR(-20007, 'Cannot place order with an empty cart.');
    END IF;

    v_total := ROUND(v_subtotal + NVL(p_delivery_fee, 0), 2);

    -- Create order header (temporary order_number updated immediately after identity ID is generated)
    INSERT INTO ORDERS (
        ORDER_NUMBER, CUSTOMER_ID, SHIPPING_ADDRESS_ID, SHIPPING_SNAPSHOT,
        SUBTOTAL_AMOUNT, DELIVERY_FEE, TOTAL_AMOUNT, ORDER_STATUS, STOCK_DEDUCTED, NOTES
    ) VALUES (
        'TMP-' || SYS_GUID(), p_customer_id, p_address_id, v_ship_snapshot,
        v_subtotal, NVL(p_delivery_fee, 0), v_total, 'PLACED', 1, p_notes
    )
    RETURNING ORDER_ID INTO p_order_id;

    p_order_number := 'TZV-' || TO_CHAR(SYSDATE, 'YYYYMMDD') || '-' || LPAD(p_order_id, 6, '0');

    UPDATE ORDERS
    SET ORDER_NUMBER = p_order_number
    WHERE ORDER_ID = p_order_id;

    -- Set stock audit context once for this order, insert ORDER_ITEMS, and deduct INVENTORY once
    PKG_STOCK_CTX.SET_CONTEXT(
        p_change_type => 'ORDER_DEDUCTION',
        p_order_id    => p_order_id,
        p_user_id     => p_customer_id,
        p_notes       => 'Stock deducted for order ' || p_order_number
    );

    FOR rec IN (
        SELECT ci.PRODUCT_ID, ci.QUANTITY, p.PRICE, p.FARMER_ID
        FROM CART_ITEMS ci
        JOIN PRODUCTS p ON p.PRODUCT_ID = ci.PRODUCT_ID
        WHERE ci.CART_ID = v_cart_id
        ORDER BY ci.PRODUCT_ID
    ) LOOP
        INSERT INTO ORDER_ITEMS (
            ORDER_ID, PRODUCT_ID, FARMER_ID, QUANTITY, UNIT_PRICE
        ) VALUES (
            p_order_id, rec.PRODUCT_ID, rec.FARMER_ID, rec.QUANTITY, rec.PRICE
        );

        UPDATE INVENTORY
        SET QUANTITY_AVAILABLE = QUANTITY_AVAILABLE - rec.QUANTITY
        WHERE PRODUCT_ID = rec.PRODUCT_ID;
    END LOOP;

    PKG_STOCK_CTX.CLEAR_CONTEXT;

    -- Create payment record
    IF p_payment_method = 'ONLINE_SANDBOX' THEN
        v_payment_status := 'PAID';
        v_tx_ref         := 'SBX-' || p_order_id || '-' || TO_CHAR(SYSTIMESTAMP, 'YYYYMMDDHH24MISSFF3');
        v_paid_at        := SYSTIMESTAMP;
    ELSE
        v_payment_status := 'PENDING';
        v_tx_ref         := 'COD-' || p_order_id;
        v_paid_at        := NULL;
    END IF;

    INSERT INTO PAYMENTS (
        ORDER_ID, PAYMENT_METHOD, AMOUNT, PAYMENT_STATUS, TRANSACTION_REF, PAID_AT
    ) VALUES (
        p_order_id, p_payment_method, v_total, v_payment_status, v_tx_ref, v_paid_at
    );

    -- Create delivery tracking record
    v_tracking_code := 'TRK-' || LPAD(p_order_id, 6, '0');

    INSERT INTO DELIVERIES (
        ORDER_ID, TRACKING_CODE, DELIVERY_STATUS, ESTIMATED_DELIVERY_DATE, UPDATED_BY, NOTES
    ) VALUES (
        p_order_id, v_tracking_code, 'PLACED', TRUNC(SYSDATE) + 2, p_customer_id, 'Order placed and awaiting confirmation'
    );

    -- Clear cart items in the same transaction
    DELETE FROM CART_ITEMS WHERE CART_ID = v_cart_id;

EXCEPTION
    WHEN NO_DATA_FOUND THEN
        PKG_STOCK_CTX.CLEAR_CONTEXT;
        ROLLBACK TO sp_place_order_start;
        RAISE_APPLICATION_ERROR(-20008, 'Customer or shipping address not found.');
    WHEN OTHERS THEN
        PKG_STOCK_CTX.CLEAR_CONTEXT;
        ROLLBACK TO sp_place_order_start;
        RAISE;
END SP_PLACE_ORDER;
/

-- 2. SP_CANCEL_ORDER: Safe cancellation with duplicate-restore guard
CREATE OR REPLACE PROCEDURE SP_CANCEL_ORDER(
    p_order_id      IN NUMBER,
    p_actor_user_id IN NUMBER,
    p_reason        IN VARCHAR2 DEFAULT 'Cancelled by user'
) IS
    v_order_status   ORDERS.ORDER_STATUS%TYPE;
    v_stock_deducted ORDERS.STOCK_DEDUCTED%TYPE;
    v_order_number   ORDERS.ORDER_NUMBER%TYPE;
BEGIN
    SAVEPOINT sp_cancel_order_start;

    SELECT ORDER_STATUS, STOCK_DEDUCTED, ORDER_NUMBER
    INTO v_order_status, v_stock_deducted, v_order_number
    FROM ORDERS
    WHERE ORDER_ID = p_order_id
    FOR UPDATE;

    IF v_order_status = 'CANCELLED' THEN
        RAISE_APPLICATION_ERROR(-20020, 'Order is already cancelled.');
    END IF;

    IF v_order_status NOT IN ('PLACED', 'CONFIRMED') THEN
        RAISE_APPLICATION_ERROR(-20021, 'Cannot cancel order in status ' || v_order_status);
    END IF;

    UPDATE ORDERS
    SET ORDER_STATUS   = 'CANCELLED',
        STOCK_DEDUCTED = 0,
        NOTES          = TRIM(NVL(NOTES, '') || ' | Cancel note: ' || NVL(p_reason, 'Cancelled'))
    WHERE ORDER_ID = p_order_id;

    -- Only restore stock if it was actually deducted and not yet restored
    IF v_stock_deducted = 1 THEN
        PKG_STOCK_CTX.SET_CONTEXT(
            p_change_type => 'ORDER_RESTORE',
            p_order_id    => p_order_id,
            p_user_id     => p_actor_user_id,
            p_notes       => 'Stock restored from cancelled order ' || v_order_number
        );

        FOR rec IN (
            SELECT PRODUCT_ID, QUANTITY
            FROM ORDER_ITEMS
            WHERE ORDER_ID = p_order_id
            ORDER BY PRODUCT_ID
        ) LOOP
            UPDATE INVENTORY
            SET QUANTITY_AVAILABLE = QUANTITY_AVAILABLE + rec.QUANTITY
            WHERE PRODUCT_ID = rec.PRODUCT_ID;
        END LOOP;

        PKG_STOCK_CTX.CLEAR_CONTEXT;
    END IF;

    UPDATE PAYMENTS
    SET PAYMENT_STATUS = CASE WHEN PAYMENT_STATUS = 'PAID' THEN 'REFUNDED' ELSE 'FAILED' END
    WHERE ORDER_ID = p_order_id;

    UPDATE DELIVERIES
    SET DELIVERY_STATUS = 'CANCELLED',
        UPDATED_BY      = p_actor_user_id,
        NOTES           = NVL(p_reason, 'Order cancelled')
    WHERE ORDER_ID = p_order_id;

EXCEPTION
    WHEN NO_DATA_FOUND THEN
        PKG_STOCK_CTX.CLEAR_CONTEXT;
        ROLLBACK TO sp_cancel_order_start;
        RAISE_APPLICATION_ERROR(-20022, 'Order not found.');
    WHEN OTHERS THEN
        PKG_STOCK_CTX.CLEAR_CONTEXT;
        ROLLBACK TO sp_cancel_order_start;
        RAISE;
END SP_CANCEL_ORDER;
/

-- 3. SP_RESTOCK_PRODUCT: Audited inventory restock
CREATE OR REPLACE PROCEDURE SP_RESTOCK_PRODUCT(
    p_product_id    IN NUMBER,
    p_add_qty       IN NUMBER,
    p_actor_user_id IN NUMBER,
    p_notes         IN VARCHAR2 DEFAULT 'Farmer harvest restock'
) IS
    v_dummy NUMBER;
BEGIN
    IF p_add_qty IS NULL OR p_add_qty <= 0 THEN
        RAISE_APPLICATION_ERROR(-20030, 'Restock quantity must be greater than zero.');
    END IF;

    SELECT INVENTORY_ID INTO v_dummy
    FROM INVENTORY
    WHERE PRODUCT_ID = p_product_id
    FOR UPDATE;

    PKG_STOCK_CTX.SET_CONTEXT(
        p_change_type => 'RESTOCK',
        p_order_id    => NULL,
        p_user_id     => p_actor_user_id,
        p_notes       => p_notes
    );

    UPDATE INVENTORY
    SET QUANTITY_AVAILABLE = QUANTITY_AVAILABLE + p_add_qty,
        LAST_RESTOCKED_AT  = SYSTIMESTAMP
    WHERE PRODUCT_ID = p_product_id;

    PKG_STOCK_CTX.CLEAR_CONTEXT;
EXCEPTION
    WHEN NO_DATA_FOUND THEN
        PKG_STOCK_CTX.CLEAR_CONTEXT;
        RAISE_APPLICATION_ERROR(-20031, 'Inventory record not found for product.');
    WHEN OTHERS THEN
        PKG_STOCK_CTX.CLEAR_CONTEXT;
        RAISE;
END SP_RESTOCK_PRODUCT;
/

-- 4. SP_UPDATE_DELIVERY_STATUS: Synchronize delivery lifecycle, order status, and COD payment
CREATE OR REPLACE PROCEDURE SP_UPDATE_DELIVERY_STATUS(
    p_order_id      IN NUMBER,
    p_new_status    IN VARCHAR2,
    p_actor_user_id IN NUMBER,
    p_notes         IN VARCHAR2 DEFAULT NULL
) IS
    v_cur_status ORDERS.ORDER_STATUS%TYPE;
BEGIN
    IF p_new_status NOT IN ('CONFIRMED', 'PACKED', 'SHIPPED', 'DELIVERED') THEN
        RAISE_APPLICATION_ERROR(-20040, 'Invalid delivery transition status: ' || p_new_status);
    END IF;

    SELECT ORDER_STATUS INTO v_cur_status
    FROM ORDERS
    WHERE ORDER_ID = p_order_id
    FOR UPDATE;

    IF v_cur_status = 'CANCELLED' THEN
        RAISE_APPLICATION_ERROR(-20041, 'Cannot update delivery for a cancelled order.');
    END IF;

    UPDATE ORDERS
    SET ORDER_STATUS = p_new_status
    WHERE ORDER_ID = p_order_id;

    UPDATE DELIVERIES
    SET DELIVERY_STATUS = p_new_status,
        DISPATCHED_AT   = CASE WHEN p_new_status = 'SHIPPED'   AND DISPATCHED_AT IS NULL THEN SYSTIMESTAMP ELSE DISPATCHED_AT END,
        DELIVERED_AT    = CASE WHEN p_new_status = 'DELIVERED' AND DELIVERED_AT  IS NULL THEN SYSTIMESTAMP ELSE DELIVERED_AT  END,
        UPDATED_BY      = p_actor_user_id,
        NOTES           = NVL(p_notes, NOTES)
    WHERE ORDER_ID = p_order_id;

    -- Auto-settle COD payments once delivered
    IF p_new_status = 'DELIVERED' THEN
        UPDATE PAYMENTS
        SET PAYMENT_STATUS = 'PAID',
            PAID_AT        = NVL(PAID_AT, SYSTIMESTAMP)
        WHERE ORDER_ID = p_order_id
          AND PAYMENT_METHOD = 'COD'
          AND PAYMENT_STATUS = 'PENDING';
    END IF;
EXCEPTION
    WHEN NO_DATA_FOUND THEN
        RAISE_APPLICATION_ERROR(-20042, 'Order not found.');
END SP_UPDATE_DELIVERY_STATUS;
/

-- 5. SP_GET_SALES_REPORT: Parameterized sales report cursor for Admin & Phase 8 analytics
CREATE OR REPLACE PROCEDURE SP_GET_SALES_REPORT(
    p_start_date IN  DATE,
    p_end_date   IN  DATE,
    p_cursor     OUT SYS_REFCURSOR
) IS
BEGIN
    OPEN p_cursor FOR
        WITH order_daily AS (
            SELECT
                o.ORDER_ID,
                TRUNC(o.CREATED_AT) AS SALE_DATE,
                o.DELIVERY_FEE,
                (SELECT NVL(SUM(oi.QUANTITY), 0) FROM ORDER_ITEMS oi WHERE oi.ORDER_ID = o.ORDER_ID) AS UNITS_IN_ORDER,
                (SELECT NVL(SUM(oi.LINE_TOTAL), 0) FROM ORDER_ITEMS oi WHERE oi.ORDER_ID = o.ORDER_ID) AS ITEM_REV_IN_ORDER
            FROM ORDERS o
            WHERE o.ORDER_STATUS <> 'CANCELLED'
              AND TRUNC(o.CREATED_AT) BETWEEN NVL(p_start_date, TRUNC(SYSDATE) - 30)
                                          AND NVL(p_end_date, TRUNC(SYSDATE))
        )
        SELECT
            SALE_DATE,
            COUNT(ORDER_ID)                          AS TOTAL_ORDERS,
            NVL(SUM(UNITS_IN_ORDER), 0)              AS TOTAL_UNITS_SOLD,
            NVL(ROUND(SUM(ITEM_REV_IN_ORDER), 2), 0) AS GROSS_ITEM_REVENUE,
            NVL(ROUND(SUM(DELIVERY_FEE), 2), 0)      AS TOTAL_DELIVERY_FEES
        FROM order_daily
        GROUP BY SALE_DATE
        ORDER BY SALE_DATE DESC;
END SP_GET_SALES_REPORT;
/
