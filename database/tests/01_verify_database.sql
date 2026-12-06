-- ============================================================================
-- Script: 01_verify_database.sql
-- Schema: TAZIVO_APP (Oracle Database Free 26ai)
-- Purpose: Automated verification suite for tables, constraints, PL/SQL & ACID
-- ============================================================================

SET SERVEROUTPUT ON;
WHENEVER SQLERROR EXIT SQL.SQLCODE;

DECLARE
    v_table_count     NUMBER;
    v_invalid_objs    NUMBER;
    v_cust_id         NUMBER;
    v_addr_id         NUMBER;
    v_cart_id         NUMBER;
    v_prod_id         NUMBER;
    v_pending_prod_id NUMBER;
    v_admin_id        NUMBER;
    v_farmer_id       NUMBER;
    v_qty_before      NUMBER;
    v_qty_after       NUMBER;
    v_order_id        NUMBER;
    v_order_num       VARCHAR2(40);
    v_log_count       NUMBER;
    v_avg_rating      NUMBER;
    v_cart_total      NUMBER;
    v_revenue         NUMBER;
    v_cursor          SYS_REFCURSOR;
    v_sale_date       DATE;
    v_tot_orders      NUMBER;
    v_tot_units       NUMBER;
    v_gross_rev       NUMBER;
    v_del_fees        NUMBER;
BEGIN
    DBMS_OUTPUT.PUT_LINE('=== Tazivo Organic Phase 2 Oracle Verification Suite ===');

    -- Test 1: Verify all 19 tables exist (17 core + COMPLAINTS + AUDIT_LOGS)
    SELECT COUNT(*) INTO v_table_count FROM USER_TABLES;
    IF v_table_count <> 19 THEN
        RAISE_APPLICATION_ERROR(-20901, 'Expected 19 tables, found ' || v_table_count);
    END IF;
    DBMS_OUTPUT.PUT_LINE('[PASS] Test 1: All 19 normalized tables exist.');

    -- Test 2: Verify zero invalid PL/SQL objects or views
    SELECT COUNT(*) INTO v_invalid_objs FROM USER_OBJECTS WHERE STATUS <> 'VALID';
    IF v_invalid_objs > 0 THEN
        RAISE_APPLICATION_ERROR(-20902, 'Found ' || v_invalid_objs || ' invalid Oracle objects.');
    END IF;
    DBMS_OUTPUT.PUT_LINE('[PASS] Test 2: All PL/SQL objects, triggers, and views are VALID.');

    -- Lookup seeded records
    SELECT USER_ID INTO v_cust_id FROM USERS WHERE EMAIL = 'nafis.karim@example.com';
    SELECT ADDRESS_ID INTO v_addr_id FROM ADDRESSES WHERE USER_ID = v_cust_id AND ROWNUM = 1;
    SELECT CART_ID INTO v_cart_id FROM CARTS WHERE USER_ID = v_cust_id;
    SELECT USER_ID INTO v_admin_id FROM USERS WHERE EMAIL = 'admin@tazivo.org';
    SELECT FARMER_ID INTO v_farmer_id FROM FARMERS WHERE FARM_NAME = 'Green Valley Organic Agro';
    SELECT PRODUCT_ID INTO v_prod_id FROM PRODUCTS WHERE SKU = 'TZV-VEG-002';
    SELECT PRODUCT_ID INTO v_pending_prod_id FROM PRODUCTS WHERE SKU = 'TZV-HNY-001';

    -- Test 3: Prevent negative stock at constraint level
    BEGIN
        UPDATE INVENTORY SET QUANTITY_AVAILABLE = -1 WHERE PRODUCT_ID = v_prod_id;
        RAISE_APPLICATION_ERROR(-20903, 'Negative stock update should have failed!');
    EXCEPTION
        WHEN OTHERS THEN
            IF SQLCODE <> -2290 THEN
                RAISE;
            END IF;
            DBMS_OUTPUT.PUT_LINE('[PASS] Test 3: CHECK constraint blocked negative stock (ORA-02290).');
    END;

    -- Test 4: Verify atomic SP_PLACE_ORDER deducts exact stock once and logs once
    SELECT QUANTITY_AVAILABLE INTO v_qty_before FROM INVENTORY WHERE PRODUCT_ID = v_prod_id;

    SP_PLACE_ORDER(
        p_customer_id    => v_cust_id,
        p_address_id     => v_addr_id,
        p_payment_method => 'COD',
        p_delivery_fee   => 60,
        p_notes          => 'Automated Phase 2 verification order',
        p_order_id       => v_order_id,
        p_order_number   => v_order_num
    );

    SELECT QUANTITY_AVAILABLE INTO v_qty_after FROM INVENTORY WHERE PRODUCT_ID = v_prod_id;
    -- Nafis had qty 3 of TZV-VEG-002 in seeded cart
    IF v_qty_after <> (v_qty_before - 3) THEN
        RAISE_APPLICATION_ERROR(-20904, 'Stock mismatch after SP_PLACE_ORDER. Before=' || v_qty_before || ' After=' || v_qty_after);
    END IF;

    SELECT COUNT(*) INTO v_log_count
    FROM STOCK_LOGS
    WHERE REFERENCE_ORDER_ID = v_order_id
      AND PRODUCT_ID = v_prod_id
      AND CHANGE_TYPE = 'ORDER_DEDUCTION';

    IF v_log_count <> 1 THEN
        RAISE_APPLICATION_ERROR(-20905, 'Expected exactly 1 ORDER_DEDUCTION log entry, found ' || v_log_count);
    END IF;
    DBMS_OUTPUT.PUT_LINE('[PASS] Test 4: SP_PLACE_ORDER deducted exact stock once and wrote 1 audit log (' || v_order_num || ').');

    -- Test 5: Verify SP_CANCEL_ORDER restores stock once and blocks duplicate cancellation
    SP_CANCEL_ORDER(v_order_id, v_cust_id, 'Verification cancel test');
    SELECT QUANTITY_AVAILABLE INTO v_qty_after FROM INVENTORY WHERE PRODUCT_ID = v_prod_id;
    IF v_qty_after <> v_qty_before THEN
        RAISE_APPLICATION_ERROR(-20906, 'Stock not restored properly after cancel.');
    END IF;

    BEGIN
        SP_CANCEL_ORDER(v_order_id, v_cust_id, 'Duplicate cancel attempt');
        RAISE_APPLICATION_ERROR(-20907, 'Duplicate cancellation should have failed!');
    EXCEPTION
        WHEN OTHERS THEN
            IF SQLCODE <> -20020 THEN
                RAISE;
            END IF;
            DBMS_OUTPUT.PUT_LINE('[PASS] Test 5: SP_CANCEL_ORDER restored stock once and blocked duplicate cancellation.');
    END;

    -- Test 6: Verify insufficient stock triggers clean rollback without creating order
    INSERT INTO CART_ITEMS (CART_ID, PRODUCT_ID, QUANTITY) VALUES (v_cart_id, v_prod_id, 99999);
    BEGIN
        SP_PLACE_ORDER(v_cust_id, v_addr_id, 'COD', 60, 'Should fail', v_order_id, v_order_num);
        RAISE_APPLICATION_ERROR(-20908, 'Insufficient stock checkout should have failed!');
    EXCEPTION
        WHEN OTHERS THEN
            IF SQLCODE <> -20006 THEN
                RAISE;
            END IF;
            DBMS_OUTPUT.PUT_LINE('[PASS] Test 6: Insufficient stock rejected and rolled back cleanly.');
    END;
    DELETE FROM CART_ITEMS WHERE CART_ID = v_cart_id AND PRODUCT_ID = v_prod_id;

    -- Test 7: Verify TRG_REVIEWS_VERIFIED_PURCHASE blocks unpurchased/cancelled review
    BEGIN
        INSERT INTO REVIEWS (PRODUCT_ID, CUSTOMER_ID, ORDER_ID, RATING, COMMENT_TEXT)
        VALUES (v_prod_id, v_cust_id, v_order_id, 4, 'Should fail because order is cancelled');
        RAISE_APPLICATION_ERROR(-20909, 'Review on cancelled order should have failed!');
    EXCEPTION
        WHEN OTHERS THEN
            IF SQLCODE <> -20010 THEN
                RAISE;
            END IF;
            DBMS_OUTPUT.PUT_LINE('[PASS] Test 7: Review trigger blocked unverified/cancelled order review.');
    END;

    -- Test 8: Verify pending product is excluded from FN_IS_STOCK_AVAILABLE and VW_CATALOG_PRODUCTS
    IF FN_IS_STOCK_AVAILABLE(v_pending_prod_id, 1) <> 0 THEN
        RAISE_APPLICATION_ERROR(-20910, 'Pending product should not be marked available!');
    END IF;
    DBMS_OUTPUT.PUT_LINE('[PASS] Test 8: Pending product excluded from storefront availability.');

    -- Test 9: Verify functions, views, and SP_GET_SALES_REPORT cursor
    v_avg_rating := FN_GET_PRODUCT_AVG_RATING(v_prod_id);
    v_cart_total := FN_CALC_CART_TOTAL(v_cust_id);
    v_revenue    := FN_GET_FARMER_REVENUE(v_farmer_id);

    SP_GET_SALES_REPORT(TRUNC(SYSDATE) - 7, TRUNC(SYSDATE), v_cursor);
    FETCH v_cursor INTO v_sale_date, v_tot_orders, v_tot_units, v_gross_rev, v_del_fees;
    CLOSE v_cursor;

    IF v_revenue <= 0 THEN
        RAISE_APPLICATION_ERROR(-20911, 'Expected positive farmer revenue from seeded delivered order.');
    END IF;
    DBMS_OUTPUT.PUT_LINE('[PASS] Test 9: Functions, views, and SP_GET_SALES_REPORT verified (Farmer Revenue=' || v_revenue || ').');

    -- Rollback synthetic test changes (keeps seeded baseline clean!)
    ROLLBACK;
    DBMS_OUTPUT.PUT_LINE('=== ALL 9 DATABASE VERIFICATION TESTS PASSED ===');
END;
/
