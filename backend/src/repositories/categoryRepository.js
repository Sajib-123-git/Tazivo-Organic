const { executeQuery, oracledb } = require('../config/db');
const { getReturningId } = require('../utils/sqlHelpers');

/**
 * Data access layer for CATEGORIES.
 */
async function findAllCategories({ includeInactive = false } = {}) {
  const whereClause = includeInactive ? '' : 'WHERE IS_ACTIVE = 1';
  const sql = `
    SELECT CATEGORY_ID, CATEGORY_NAME, SLUG, DESCRIPTION, IS_ACTIVE, CREATED_AT, UPDATED_AT
    FROM CATEGORIES
    ${whereClause}
    ORDER BY CATEGORY_NAME ASC
  `;
  const result = await executeQuery(sql);
  return result.rows;
}

async function findCategoryById(categoryId) {
  const sql = `
    SELECT CATEGORY_ID, CATEGORY_NAME, SLUG, DESCRIPTION, IS_ACTIVE, CREATED_AT, UPDATED_AT
    FROM CATEGORIES
    WHERE CATEGORY_ID = :categoryId
  `;
  const result = await executeQuery(sql, { categoryId });
  return result.rows[0] || null;
}

async function createCategory({ categoryName, slug, description }) {
  const sql = `
    INSERT INTO CATEGORIES (CATEGORY_NAME, SLUG, DESCRIPTION)
    VALUES (:categoryName, LOWER(:slug), :description)
    RETURNING CATEGORY_ID INTO :id
  `;
  const result = await executeQuery(sql, {
    categoryName,
    slug,
    description: description || null,
    id: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER },
  });
  return getReturningId(result);
}

async function updateCategory(categoryId, { categoryName, slug, description, isActive }) {
  const sql = `
    UPDATE CATEGORIES
    SET CATEGORY_NAME = COALESCE(:categoryName, CATEGORY_NAME),
        SLUG          = COALESCE(LOWER(:slug), SLUG),
        DESCRIPTION   = COALESCE(:description, DESCRIPTION),
        IS_ACTIVE     = COALESCE(:isActive, IS_ACTIVE)
    WHERE CATEGORY_ID = :categoryId
  `;
  const result = await executeQuery(sql, {
    categoryId,
    categoryName: categoryName ?? null,
    slug: slug ?? null,
    description: description ?? null,
    isActive: isActive !== undefined ? (isActive ? 1 : 0) : null,
  });
  return result.rowsAffected;
}

module.exports = {
  findAllCategories,
  findCategoryById,
  createCategory,
  updateCategory,
};
