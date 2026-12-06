-- ============================================================================
-- Script: 01_seed_data.sql
-- Schema: TAZIVO_APP (Oracle Database Free 26ai)
-- Purpose: Realistic sample data for Tazivo Organic (no plain-text passwords)
-- Note: Sample bcrypt hashes below are standard 60-char bcrypt digests
-- ============================================================================

SET DEFINE OFF;

-- 1. ROLES (idempotent merge)
MERGE INTO ROLES r USING (SELECT 'CUSTOMER' AS ROLE_NAME, 'Regular buyer browsing and purchasing organic groceries' AS DESCRIPTION FROM DUAL) s
ON (r.ROLE_NAME = s.ROLE_NAME)
WHEN NOT MATCHED THEN INSERT (ROLE_NAME, DESCRIPTION) VALUES (s.ROLE_NAME, s.DESCRIPTION);

MERGE INTO ROLES r USING (SELECT 'FARMER' AS ROLE_NAME, 'Verified organic farmer or agricultural supplier' AS DESCRIPTION FROM DUAL) s
ON (r.ROLE_NAME = s.ROLE_NAME)
WHEN NOT MATCHED THEN INSERT (ROLE_NAME, DESCRIPTION) VALUES (s.ROLE_NAME, s.DESCRIPTION);

MERGE INTO ROLES r USING (SELECT 'ADMIN' AS ROLE_NAME, 'Platform administrator moderating farmers, products, and orders' AS DESCRIPTION FROM DUAL) s
ON (r.ROLE_NAME = s.ROLE_NAME)
WHEN NOT MATCHED THEN INSERT (ROLE_NAME, DESCRIPTION) VALUES (s.ROLE_NAME, s.DESCRIPTION);

-- 2. USERS (Password hashes stored as bcrypt digests; never plain-text)
DECLARE
    v_role_customer NUMBER;
    v_role_farmer   NUMBER;
    v_role_admin    NUMBER;

    v_admin_id      NUMBER;
    v_farmer1_uid   NUMBER;
    v_farmer2_uid   NUMBER;
    v_cust1_id      NUMBER;
    v_cust2_id      NUMBER;

    v_farmer1_id    NUMBER;
    v_farmer2_id    NUMBER;

    v_addr1_id      NUMBER;
    v_addr2_id      NUMBER;

    v_cat_veg       NUMBER;
    v_cat_fruit     NUMBER;
    v_cat_grain     NUMBER;
    v_cat_honey     NUMBER;
    v_cat_dairy     NUMBER;

    v_p1            NUMBER;
    v_p2            NUMBER;
    v_p3            NUMBER;
    v_p4            NUMBER;
    v_p5            NUMBER;
    v_p6            NUMBER;

    v_cart1_id      NUMBER;
    v_cart2_id      NUMBER;
    v_wl1_id        NUMBER;

    v_order_id      NUMBER;
    v_order_num     VARCHAR2(40);
BEGIN
    SELECT ROLE_ID INTO v_role_customer FROM ROLES WHERE ROLE_NAME = 'CUSTOMER';
    SELECT ROLE_ID INTO v_role_farmer   FROM ROLES WHERE ROLE_NAME = 'FARMER';
    SELECT ROLE_ID INTO v_role_admin    FROM ROLES WHERE ROLE_NAME = 'ADMIN';

    INSERT INTO USERS (ROLE_ID, FULL_NAME, EMAIL, PHONE, PASSWORD_HASH, STATUS)
    VALUES (v_role_admin, 'Tahmid Hasan (Admin)', 'admin@tazivo.org', '+8801711000001',
            '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'ACTIVE')
    RETURNING USER_ID INTO v_admin_id;

    INSERT INTO USERS (ROLE_ID, FULL_NAME, EMAIL, PHONE, PASSWORD_HASH, STATUS)
    VALUES (v_role_farmer, 'Rafiqul Islam', 'rafiq.farm@tazivo.org', '+8801711000002',
            '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'ACTIVE')
    RETURNING USER_ID INTO v_farmer1_uid;

    INSERT INTO USERS (ROLE_ID, FULL_NAME, EMAIL, PHONE, PASSWORD_HASH, STATUS)
    VALUES (v_role_farmer, 'Nasrin Akter', 'nasrin.orchard@tazivo.org', '+8801711000003',
            '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'ACTIVE')
    RETURNING USER_ID INTO v_farmer2_uid;

    INSERT INTO USERS (ROLE_ID, FULL_NAME, EMAIL, PHONE, PASSWORD_HASH, STATUS)
    VALUES (v_role_customer, 'Ayesha Rahman', 'ayesha.rahman@example.com', '+8801811000004',
            '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'ACTIVE')
    RETURNING USER_ID INTO v_cust1_id;

    INSERT INTO USERS (ROLE_ID, FULL_NAME, EMAIL, PHONE, PASSWORD_HASH, STATUS)
    VALUES (v_role_customer, 'Nafis Karim', 'nafis.karim@example.com', '+8801911000005',
            '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'ACTIVE')
    RETURNING USER_ID INTO v_cust2_id;

    -- 3. FARMERS
    INSERT INTO FARMERS (
        USER_ID, FARM_NAME, FARM_LOCATION, CERTIFICATION_NO, CERTIFICATION_BODY,
        BIO, VERIFICATION_STATUS, VERIFIED_BY, VERIFIED_AT
    ) VALUES (
        v_farmer1_uid, 'Green Valley Organic Agro', 'Bogura, Bangladesh',
        'BD-ORG-2026-104', 'Bangladesh Organic Agriculture Network',
        'Pesticide-free seasonal vegetables and heirloom rice cultivated with vermicompost.',
        'APPROVED', v_admin_id, SYSTIMESTAMP
    ) RETURNING FARMER_ID INTO v_farmer1_id;

    INSERT INTO FARMERS (
        USER_ID, FARM_NAME, FARM_LOCATION, CERTIFICATION_NO, CERTIFICATION_BODY,
        BIO, VERIFICATION_STATUS
    ) VALUES (
        v_farmer2_uid, 'Sundarban Pure Harvest', 'Satkhira, Bangladesh',
        'BD-ORG-2026-219', 'Natural Harvest Certifiers',
        'Raw forest honey, cold-pressed mustard oil, and sun-ripened tropical fruits.',
        'PENDING'
    ) RETURNING FARMER_ID INTO v_farmer2_id;

    -- 4. ADDRESSES
    INSERT INTO ADDRESSES (USER_ID, LABEL, RECIPIENT_NAME, PHONE, STREET_LINE, CITY, POSTAL_CODE, COUNTRY, IS_DEFAULT)
    VALUES (v_cust1_id, 'Home', 'Ayesha Rahman', '+8801811000004', 'House 14, Road 6, Dhanmondi', 'Dhaka', '1205', 'Bangladesh', 1)
    RETURNING ADDRESS_ID INTO v_addr1_id;

    INSERT INTO ADDRESSES (USER_ID, LABEL, RECIPIENT_NAME, PHONE, STREET_LINE, CITY, POSTAL_CODE, COUNTRY, IS_DEFAULT)
    VALUES (v_cust2_id, 'Office', 'Nafis Karim', '+8801911000005', 'Level 4, Agrabad Commercial Area', 'Chattogram', '4100', 'Bangladesh', 1)
    RETURNING ADDRESS_ID INTO v_addr2_id;

    -- 5. CATEGORIES
    INSERT INTO CATEGORIES (CATEGORY_NAME, SLUG, DESCRIPTION)
    VALUES ('Organic Vegetables', 'organic-vegetables', 'Freshly harvested chemical-free leafy greens and root vegetables')
    RETURNING CATEGORY_ID INTO v_cat_veg;

    INSERT INTO CATEGORIES (CATEGORY_NAME, SLUG, DESCRIPTION)
    VALUES ('Organic Fruits', 'organic-fruits', 'Naturally ripened seasonal orchard fruits')
    RETURNING CATEGORY_ID INTO v_cat_fruit;

    INSERT INTO CATEGORIES (CATEGORY_NAME, SLUG, DESCRIPTION)
    VALUES ('Grains & Pulses', 'grains-and-pulses', 'Unpolished rice, lentils, and traditional whole grains')
    RETURNING CATEGORY_ID INTO v_cat_grain;

    INSERT INTO CATEGORIES (CATEGORY_NAME, SLUG, DESCRIPTION)
    VALUES ('Raw Honey & Oils', 'raw-honey-and-oils', 'Unheated raw honey and cold-pressed cooking oils')
    RETURNING CATEGORY_ID INTO v_cat_honey;

    INSERT INTO CATEGORIES (CATEGORY_NAME, SLUG, DESCRIPTION)
    VALUES ('Dairy & Farm Eggs', 'dairy-and-farm-eggs', 'Free-range country eggs and grass-fed dairy products')
    RETURNING CATEGORY_ID INTO v_cat_dairy;

    -- 6. PRODUCTS & 7. INVENTORY
    INSERT INTO PRODUCTS (
        FARMER_ID, CATEGORY_ID, PRODUCT_NAME, SKU, DESCRIPTION, UNIT, PRICE,
        HARVEST_DATE, ORGANIC_NOTES, IMAGE_URL, APPROVAL_STATUS, APPROVED_BY, APPROVED_AT, IS_ACTIVE
    ) VALUES (
        v_farmer1_id, v_cat_veg, 'Organic Red Spinach (Lal Shak)', 'TZV-VEG-001',
        'Crisp pesticide-free red amaranth greens harvested at dawn.', '500g', 45.00,
        TRUNC(SYSDATE) - 1, 'Grown in organic compost without synthetic NPK.', '/images/red-spinach.jpg',
        'APPROVED', v_admin_id, SYSTIMESTAMP, 1
    ) RETURNING PRODUCT_ID INTO v_p1;

    INSERT INTO PRODUCTS (
        FARMER_ID, CATEGORY_ID, PRODUCT_NAME, SKU, DESCRIPTION, UNIT, PRICE,
        HARVEST_DATE, ORGANIC_NOTES, IMAGE_URL, APPROVAL_STATUS, APPROVED_BY, APPROVED_AT, IS_ACTIVE
    ) VALUES (
        v_farmer1_id, v_cat_veg, 'Heirloom Vine Tomatoes', 'TZV-VEG-002',
        'Juicy, naturally ripened heirloom tomatoes with rich aroma.', '1kg', 120.00,
        TRUNC(SYSDATE) - 1, 'Zero chemical ripening agents used.', '/images/heirloom-tomatoes.jpg',
        'APPROVED', v_admin_id, SYSTIMESTAMP, 1
    ) RETURNING PRODUCT_ID INTO v_p2;

    INSERT INTO PRODUCTS (
        FARMER_ID, CATEGORY_ID, PRODUCT_NAME, SKU, DESCRIPTION, UNIT, PRICE,
        HARVEST_DATE, ORGANIC_NOTES, IMAGE_URL, APPROVAL_STATUS, APPROVED_BY, APPROVED_AT, IS_ACTIVE
    ) VALUES (
        v_farmer1_id, v_cat_grain, 'Unpolished Kalijira Aromatic Rice', 'TZV-GRN-001',
        'Traditional short-grain aromatic rice milled gently to preserve bran.', '2kg', 310.00,
        TRUNC(SYSDATE) - 10, 'Single-origin Bogura paddy, zero polishing chemicals.', '/images/kalijira-rice.jpg',
        'APPROVED', v_admin_id, SYSTIMESTAMP, 1
    ) RETURNING PRODUCT_ID INTO v_p3;

    INSERT INTO PRODUCTS (
        FARMER_ID, CATEGORY_ID, PRODUCT_NAME, SKU, DESCRIPTION, UNIT, PRICE,
        HARVEST_DATE, ORGANIC_NOTES, IMAGE_URL, APPROVAL_STATUS, APPROVED_BY, APPROVED_AT, IS_ACTIVE
    ) VALUES (
        v_farmer1_id, v_cat_fruit, 'Organic Rajshahi Himsagar Mango', 'TZV-FRT-001',
        'Tree-ripened sweet Himsagar mangoes free of carbide.', '2kg', 380.00,
        TRUNC(SYSDATE) - 2, '100% carbide-free natural orchard ripening.', '/images/himsagar-mango.jpg',
        'APPROVED', v_admin_id, SYSTIMESTAMP, 1
    ) RETURNING PRODUCT_ID INTO v_p4;

    INSERT INTO PRODUCTS (
        FARMER_ID, CATEGORY_ID, PRODUCT_NAME, SKU, DESCRIPTION, UNIT, PRICE,
        HARVEST_DATE, ORGANIC_NOTES, IMAGE_URL, APPROVAL_STATUS, APPROVED_BY, APPROVED_AT, IS_ACTIVE
    ) VALUES (
        v_farmer1_id, v_cat_dairy, 'Free-Range Country Duck Eggs', 'TZV-DRY-001',
        'Nutrient-rich eggs from free-foraging farm ducks.', '12 pcs', 240.00,
        TRUNC(SYSDATE), 'Antibiotic-free natural feed.', '/images/duck-eggs.jpg',
        'APPROVED', v_admin_id, SYSTIMESTAMP, 1
    ) RETURNING PRODUCT_ID INTO v_p5;

    INSERT INTO PRODUCTS (
        FARMER_ID, CATEGORY_ID, PRODUCT_NAME, SKU, DESCRIPTION, UNIT, PRICE,
        HARVEST_DATE, ORGANIC_NOTES, IMAGE_URL, APPROVAL_STATUS, IS_ACTIVE
    ) VALUES (
        v_farmer2_id, v_cat_honey, 'Sundarban Raw Multiflora Honey', 'TZV-HNY-001',
        'Unfiltered, unheated raw wildflower honey.', '500g', 650.00,
        TRUNC(SYSDATE) - 5, 'Pending admin lab-certificate review.', '/images/raw-honey.jpg',
        'PENDING', 1
    ) RETURNING PRODUCT_ID INTO v_p6;

    -- Insert initial inventory (triggers automatically record INITIAL_STOCK in STOCK_LOGS)
    PKG_STOCK_CTX.SET_CONTEXT('INITIAL_STOCK', NULL, v_admin_id, 'Initial seed inventory');
    INSERT INTO INVENTORY (PRODUCT_ID, QUANTITY_AVAILABLE, REORDER_LEVEL, LAST_RESTOCKED_AT) VALUES (v_p1, 80, 15, SYSTIMESTAMP);
    INSERT INTO INVENTORY (PRODUCT_ID, QUANTITY_AVAILABLE, REORDER_LEVEL, LAST_RESTOCKED_AT) VALUES (v_p2, 50, 10, SYSTIMESTAMP);
    INSERT INTO INVENTORY (PRODUCT_ID, QUANTITY_AVAILABLE, REORDER_LEVEL, LAST_RESTOCKED_AT) VALUES (v_p3, 40, 10, SYSTIMESTAMP);
    INSERT INTO INVENTORY (PRODUCT_ID, QUANTITY_AVAILABLE, REORDER_LEVEL, LAST_RESTOCKED_AT) VALUES (v_p4, 8,  10, SYSTIMESTAMP); -- Intentionally LOW_STOCK
    INSERT INTO INVENTORY (PRODUCT_ID, QUANTITY_AVAILABLE, REORDER_LEVEL, LAST_RESTOCKED_AT) VALUES (v_p5, 35, 10, SYSTIMESTAMP);
    INSERT INTO INVENTORY (PRODUCT_ID, QUANTITY_AVAILABLE, REORDER_LEVEL, LAST_RESTOCKED_AT) VALUES (v_p6, 25, 5,  SYSTIMESTAMP);
    PKG_STOCK_CTX.CLEAR_CONTEXT;

    -- 8. CARTS & 9. CART_ITEMS
    INSERT INTO CARTS (USER_ID) VALUES (v_cust1_id) RETURNING CART_ID INTO v_cart1_id;
    INSERT INTO CARTS (USER_ID) VALUES (v_cust2_id) RETURNING CART_ID INTO v_cart2_id;

    -- Put items in Customer 1's cart, place a sample delivered order, then repopulate active cart
    INSERT INTO CART_ITEMS (CART_ID, PRODUCT_ID, QUANTITY) VALUES (v_cart1_id, v_p1, 4);
    INSERT INTO CART_ITEMS (CART_ID, PRODUCT_ID, QUANTITY) VALUES (v_cart1_id, v_p3, 2);

    SP_PLACE_ORDER(
        p_customer_id    => v_cust1_id,
        p_address_id     => v_addr1_id,
        p_payment_method => 'ONLINE_SANDBOX',
        p_delivery_fee   => 60,
        p_notes          => 'Please deliver before 5 PM',
        p_order_id       => v_order_id,
        p_order_number   => v_order_num
    );

    SP_UPDATE_DELIVERY_STATUS(v_order_id, 'CONFIRMED', v_admin_id, 'Order verified');
    SP_UPDATE_DELIVERY_STATUS(v_order_id, 'PACKED',    v_farmer1_uid, 'Packed fresh at Bogura farm');
    SP_UPDATE_DELIVERY_STATUS(v_order_id, 'SHIPPED',   v_admin_id, 'Dispatched via Tazivo Green Express');
    SP_UPDATE_DELIVERY_STATUS(v_order_id, 'DELIVERED', v_admin_id, 'Received by customer');

    -- Verified review on delivered order
    INSERT INTO REVIEWS (PRODUCT_ID, CUSTOMER_ID, ORDER_ID, RATING, COMMENT_TEXT)
    VALUES (v_p1, v_cust1_id, v_order_id, 5, 'Super fresh red spinach! Arrived crisp with zero chemical smell.');

    INSERT INTO REVIEWS (PRODUCT_ID, CUSTOMER_ID, ORDER_ID, RATING, COMMENT_TEXT)
    VALUES (v_p3, v_cust1_id, v_order_id, 5, 'Wonderful aroma on the Kalijira rice.');

    -- Active cart items left for Customer 2
    INSERT INTO CART_ITEMS (CART_ID, PRODUCT_ID, QUANTITY) VALUES (v_cart2_id, v_p2, 3);
    INSERT INTO CART_ITEMS (CART_ID, PRODUCT_ID, QUANTITY) VALUES (v_cart2_id, v_p5, 1);

    -- 10. WISHLISTS & 11. WISHLIST_ITEMS
    INSERT INTO WISHLISTS (USER_ID) VALUES (v_cust1_id) RETURNING WISHLIST_ID INTO v_wl1_id;
    INSERT INTO WISHLIST_ITEMS (WISHLIST_ID, PRODUCT_ID) VALUES (v_wl1_id, v_p4);
    INSERT INTO WISHLIST_ITEMS (WISHLIST_ID, PRODUCT_ID) VALUES (v_wl1_id, v_p5);

    COMMIT;
END;
/
