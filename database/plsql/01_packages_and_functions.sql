-- ============================================================================
-- Script: 01_packages_and_functions.sql
-- Schema: TAZIVO_APP (Oracle Database Free 26ai)
-- Purpose: Session context package for stock audit triggers + PL/SQL functions
-- ============================================================================

-- 1. Context Package so triggers record accurate change types without duplicate logging
CREATE OR REPLACE PACKAGE PKG_STOCK_CTX AS
    G_CHANGE_TYPE VARCHAR2(30) := 'MANUAL_ADJUSTMENT';
    G_ORDER_ID    NUMBER       := NULL;
    G_USER_ID     NUMBER       := NULL;
    G_NOTES       VARCHAR2(500):= NULL;

    PROCEDURE SET_CONTEXT(
        p_change_type IN VARCHAR2,
        p_order_id    IN NUMBER DEFAULT NULL,
        p_user_id     IN NUMBER DEFAULT NULL,
        p_notes       IN VARCHAR2 DEFAULT NULL
    );

    PROCEDURE CLEAR_CONTEXT;
END PKG_STOCK_CTX;
/

CREATE OR REPLACE PACKAGE BODY PKG_STOCK_CTX AS
    PROCEDURE SET_CONTEXT(
        p_change_type IN VARCHAR2,
        p_order_id    IN NUMBER DEFAULT NULL,
        p_user_id     IN NUMBER DEFAULT NULL,
        p_notes       IN VARCHAR2 DEFAULT NULL
    ) IS
    BEGIN
        G_CHANGE_TYPE := NVL(p_change_type, 'MANUAL_ADJUSTMENT');
        G_ORDER_ID    := p_order_id;
        G_USER_ID     := p_user_id;
        G_NOTES       := p_notes;
    END SET_CONTEXT;

    PROCEDURE CLEAR_CONTEXT IS
    BEGIN
        G_CHANGE_TYPE := 'MANUAL_ADJUSTMENT';
        G_ORDER_ID    := NULL;
        G_USER_ID     := NULL;
        G_NOTES       := NULL;
    END CLEAR_CONTEXT;
END PKG_STOCK_CTX;
/

-- 2. Function: Average rating for a product (0 if no reviews)
CREATE OR REPLACE FUNCTION FN_GET_PRODUCT_AVG_RATING(
    p_product_id IN NUMBER
) RETURN NUMBER DETERMINISTIC IS
    v_avg NUMBER(4, 2);
BEGIN
    SELECT NVL(ROUND(AVG(RATING), 2), 0)
    INTO v_avg
    FROM REVIEWS
    WHERE PRODUCT_ID = p_product_id;

    RETURN v_avg;
END FN_GET_PRODUCT_AVG_RATING;
/

-- 3. Function: Total review count for a product
CREATE OR REPLACE FUNCTION FN_GET_PRODUCT_REVIEW_COUNT(
    p_product_id IN NUMBER
) RETURN NUMBER IS
    v_cnt NUMBER;
BEGIN
    SELECT COUNT(*)
    INTO v_cnt
    FROM REVIEWS
    WHERE PRODUCT_ID = p_product_id;

    RETURN v_cnt;
END FN_GET_PRODUCT_REVIEW_COUNT;
/

-- 4. Function: Live cart total for a customer
CREATE OR REPLACE FUNCTION FN_CALC_CART_TOTAL(
    p_user_id IN NUMBER
) RETURN NUMBER IS
    v_total NUMBER(12, 2);
BEGIN
    SELECT NVL(ROUND(SUM(ci.QUANTITY * p.PRICE), 2), 0)
    INTO v_total
    FROM CARTS c
    JOIN CART_ITEMS ci ON ci.CART_ID = c.CART_ID
    JOIN PRODUCTS p    ON p.PRODUCT_ID = ci.PRODUCT_ID
    WHERE c.USER_ID = p_user_id
      AND p.APPROVAL_STATUS = 'APPROVED'
      AND p.IS_ACTIVE = 1;

    RETURN v_total;
END FN_CALC_CART_TOTAL;
/

-- 5. Function: Total gross sales revenue earned by a farmer (excluding cancelled orders)
CREATE OR REPLACE FUNCTION FN_GET_FARMER_REVENUE(
    p_farmer_id IN NUMBER
) RETURN NUMBER IS
    v_revenue NUMBER(14, 2);
BEGIN
    SELECT NVL(ROUND(SUM(oi.LINE_TOTAL), 2), 0)
    INTO v_revenue
    FROM ORDER_ITEMS oi
    JOIN ORDERS o ON o.ORDER_ID = oi.ORDER_ID
    WHERE oi.FARMER_ID = p_farmer_id
      AND o.ORDER_STATUS <> 'CANCELLED';

    RETURN v_revenue;
END FN_GET_FARMER_REVENUE;
/

-- 6. Function: Check whether requested stock quantity is available for purchase (1 = yes, 0 = no)
CREATE OR REPLACE FUNCTION FN_IS_STOCK_AVAILABLE(
    p_product_id IN NUMBER,
    p_qty        IN NUMBER
) RETURN NUMBER IS
    v_count NUMBER;
BEGIN
    IF p_qty IS NULL OR p_qty <= 0 THEN
        RETURN 0;
    END IF;

    SELECT COUNT(*)
    INTO v_count
    FROM PRODUCTS p
    JOIN INVENTORY i ON i.PRODUCT_ID = p.PRODUCT_ID
    WHERE p.PRODUCT_ID = p_product_id
      AND p.APPROVAL_STATUS = 'APPROVED'
      AND p.IS_ACTIVE = 1
      AND i.QUANTITY_AVAILABLE >= p_qty;

    RETURN CASE WHEN v_count > 0 THEN 1 ELSE 0 END;
END FN_IS_STOCK_AVAILABLE;
/
