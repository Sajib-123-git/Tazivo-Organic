const { executeQuery, oracledb } = require('../config/db');
const { getReturningId } = require('../utils/sqlHelpers');

/**
 * Data access layer for PRODUCTS and storefront catalog queries.
 */
async function findProducts({
  search,
  categoryId,
  farmerId,
  minPrice,
  maxPrice,
  includeUnapproved = false,
  limit = 20,
  offset = 0,
} = {}) {
  const conditions = [];
  const binds = { limit: Number(limit), offset: Number(offset) };

  if (!includeUnapproved) {
    conditions.push(`p.APPROVAL_STATUS = 'APPROVED'`);
    conditions.push(`p.IS_ACTIVE = 1`);
    conditions.push(`c.IS_ACTIVE = 1`);
    conditions.push(`f.VERIFICATION_STATUS = 'APPROVED'`);
  }

  if (search) {
    conditions.push(
      `(LOWER(p.PRODUCT_NAME) LIKE LOWER(:search) OR LOWER(p.DESCRIPTION) LIKE LOWER(:search))`
    );
    binds.search = `%${search.trim()}%`;
  }
  if (categoryId) {
    conditions.push(`p.CATEGORY_ID = :categoryId`);
    binds.categoryId = Number(categoryId);
  }
  if (farmerId) {
    conditions.push(`p.FARMER_ID = :farmerId`);
    binds.farmerId = Number(farmerId);
  }
  if (minPrice !== undefined && minPrice !== '') {
    conditions.push(`p.PRICE >= :minPrice`);
    binds.minPrice = Number(minPrice);
  }
  if (maxPrice !== undefined && maxPrice !== '') {
    conditions.push(`p.PRICE <= :maxPrice`);
    binds.maxPrice = Number(maxPrice);
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const sql = `
    SELECT p.PRODUCT_ID, p.SKU, p.PRODUCT_NAME, p.DESCRIPTION, p.UNIT, p.PRICE,
           p.HARVEST_DATE, p.ORGANIC_NOTES, p.IMAGE_URL, p.APPROVAL_STATUS,
           p.REJECTION_REASON, p.IS_ACTIVE, p.CREATED_AT,
           c.CATEGORY_ID, c.CATEGORY_NAME, c.SLUG AS CATEGORY_SLUG,
           f.FARMER_ID, f.FARM_NAME, f.FARM_LOCATION,
           i.QUANTITY_AVAILABLE, i.REORDER_LEVEL,
           FN_GET_PRODUCT_AVG_RATING(p.PRODUCT_ID) AS AVG_RATING,
           FN_GET_PRODUCT_REVIEW_COUNT(p.PRODUCT_ID) AS REVIEW_COUNT
    FROM PRODUCTS p
    JOIN CATEGORIES c ON c.CATEGORY_ID = p.CATEGORY_ID
    JOIN FARMERS f    ON f.FARMER_ID   = p.FARMER_ID
    JOIN INVENTORY i  ON i.PRODUCT_ID  = p.PRODUCT_ID
    ${whereClause}
    ORDER BY p.PRODUCT_ID DESC
    OFFSET :offset ROWS FETCH NEXT :limit ROWS ONLY
  `;
  const result = await executeQuery(sql, binds);
  return result.rows;
}

async function findProductById(productId) {
  const sql = `
    SELECT p.PRODUCT_ID, p.SKU, p.PRODUCT_NAME, p.DESCRIPTION, p.UNIT, p.PRICE,
           p.HARVEST_DATE, p.ORGANIC_NOTES, p.IMAGE_URL, p.APPROVAL_STATUS,
           p.REJECTION_REASON, p.APPROVED_BY, p.APPROVED_AT, p.IS_ACTIVE,
           p.CREATED_AT, p.UPDATED_AT,
           c.CATEGORY_ID, c.CATEGORY_NAME, c.SLUG AS CATEGORY_SLUG,
           f.FARMER_ID, f.FARM_NAME, f.FARM_LOCATION, f.VERIFICATION_STATUS,
           i.QUANTITY_AVAILABLE, i.RESERVED_QUANTITY, i.REORDER_LEVEL,
           FN_GET_PRODUCT_AVG_RATING(p.PRODUCT_ID) AS AVG_RATING,
           FN_GET_PRODUCT_REVIEW_COUNT(p.PRODUCT_ID) AS REVIEW_COUNT
    FROM PRODUCTS p
    JOIN CATEGORIES c ON c.CATEGORY_ID = p.CATEGORY_ID
    JOIN FARMERS f    ON f.FARMER_ID   = p.FARMER_ID
    JOIN INVENTORY i  ON i.PRODUCT_ID  = p.PRODUCT_ID
    WHERE p.PRODUCT_ID = :productId
  `;
  const result = await executeQuery(sql, { productId });
  return result.rows[0] || null;
}

async function createProductWithInventory(
  {
    farmerId,
    categoryId,
    productName,
    sku,
    description,
    unit,
    price,
    harvestDate,
    organicNotes,
    imageUrl,
    initialStock = 0,
    reorderLevel = 10,
    actorUserId = null,
  },
  connection
) {
  const insertProductSql = `
    INSERT INTO PRODUCTS (
      FARMER_ID, CATEGORY_ID, PRODUCT_NAME, SKU, DESCRIPTION, UNIT, PRICE,
      HARVEST_DATE, ORGANIC_NOTES, IMAGE_URL, APPROVAL_STATUS, IS_ACTIVE
    ) VALUES (
      :farmerId, :categoryId, :productName, UPPER(:sku), :description, :unit, :price,
      TO_DATE(:harvestDate, 'YYYY-MM-DD'), :organicNotes, :imageUrl, 'PENDING', 1
    )
    RETURNING PRODUCT_ID INTO :id
  `;

  const prodRes = await connection.execute(
    insertProductSql,
    {
      farmerId,
      categoryId,
      productName,
      sku,
      description: description || null,
      unit,
      price,
      harvestDate: harvestDate || null,
      organicNotes: organicNotes || null,
      imageUrl: imageUrl || null,
      id: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER },
    },
    { autoCommit: false }
  );
  const productId = getReturningId(prodRes);

  // Set audit context so TRG_INVENTORY_STOCK_AUDIT captures actor user ID
  await connection.execute(
    `BEGIN PKG_STOCK_CTX.SET_CONTEXT('INITIAL_STOCK', NULL, :actorUserId, 'Initial stock on product creation'); END;`,
    { actorUserId },
    { autoCommit: false }
  );

  await connection.execute(
    `INSERT INTO INVENTORY (PRODUCT_ID, QUANTITY_AVAILABLE, REORDER_LEVEL, LAST_RESTOCKED_AT)
     VALUES (:productId, :initialStock, :reorderLevel, SYSTIMESTAMP)`,
    { productId, initialStock, reorderLevel },
    { autoCommit: false }
  );

  await connection.execute(`BEGIN PKG_STOCK_CTX.CLEAR_CONTEXT; END;`, {}, { autoCommit: false });
  return productId;
}

async function updateProduct(
  productId,
  { categoryId, productName, description, unit, price, organicNotes, imageUrl, isActive }
) {
  const sql = `
    UPDATE PRODUCTS
    SET CATEGORY_ID   = COALESCE(:categoryId, CATEGORY_ID),
        PRODUCT_NAME  = COALESCE(:productName, PRODUCT_NAME),
        DESCRIPTION   = COALESCE(:description, DESCRIPTION),
        UNIT          = COALESCE(:unit, UNIT),
        PRICE         = COALESCE(:price, PRICE),
        ORGANIC_NOTES = COALESCE(:organicNotes, ORGANIC_NOTES),
        IMAGE_URL     = COALESCE(:imageUrl, IMAGE_URL),
        IS_ACTIVE     = COALESCE(:isActive, IS_ACTIVE)
    WHERE PRODUCT_ID = :productId
  `;
  const result = await executeQuery(sql, {
    productId,
    categoryId: categoryId ?? null,
    productName: productName ?? null,
    description: description ?? null,
    unit: unit ?? null,
    price: price ?? null,
    organicNotes: organicNotes ?? null,
    imageUrl: imageUrl ?? null,
    isActive: isActive !== undefined ? (isActive ? 1 : 0) : null,
  });
  return result.rowsAffected;
}

async function updateProductApproval(productId, { status, rejectionReason, adminUserId }) {
  const sql = `
    UPDATE PRODUCTS
    SET APPROVAL_STATUS  = :status,
        REJECTION_REASON = :rejectionReason,
        APPROVED_BY      = :adminUserId,
        APPROVED_AT      = SYSTIMESTAMP
    WHERE PRODUCT_ID = :productId
  `;
  const result = await executeQuery(sql, {
    productId,
    status: status.toUpperCase(),
    rejectionReason: status.toUpperCase() === 'REJECTED' ? rejectionReason || 'Did not meet organic criteria' : null,
    adminUserId,
  });
  return result.rowsAffected;
}

async function deleteProductById(productId) {
  const orderRef = await executeQuery(
    `SELECT COUNT(*) AS CNT FROM ORDER_ITEMS WHERE PRODUCT_ID = :productId`,
    { productId }
  );
  const orderCount = orderRef.rows[0]?.CNT || 0;

  if (orderCount > 0) {
    // Preserve financial order history by soft-deactivating ordered products
    const res = await executeQuery(
      `UPDATE PRODUCTS SET IS_ACTIVE = 0 WHERE PRODUCT_ID = :productId`,
      { productId }
    );
    return { rowsAffected: res.rowsAffected, softDeactivated: true };
  }

  const res = await executeQuery(`DELETE FROM PRODUCTS WHERE PRODUCT_ID = :productId`, { productId });
  return { rowsAffected: res.rowsAffected, softDeactivated: false };
}

module.exports = {
  findProducts,
  findProductById,
  createProductWithInventory,
  updateProduct,
  updateProductApproval,
  deleteProductById,
};
