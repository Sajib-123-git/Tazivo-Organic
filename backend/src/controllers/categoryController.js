const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const categoryService = require('../services/categoryService');

const listCategories = asyncHandler(async (req, res) => {
  const includeInactive = req.query.includeInactive === 'true';
  const categories = await categoryService.listCategories({ includeInactive });
  sendSuccess(res, { data: categories });
});

const getCategoryById = asyncHandler(async (req, res) => {
  const category = await categoryService.getCategoryById(Number(req.params.id));
  sendSuccess(res, { data: category });
});

const createCategory = asyncHandler(async (req, res) => {
  const category = await categoryService.createCategory(req.body);
  sendSuccess(res, { statusCode: 201, message: 'Category created', data: category });
});

const updateCategory = asyncHandler(async (req, res) => {
  const category = await categoryService.updateCategory(Number(req.params.id), req.body);
  sendSuccess(res, { message: 'Category updated', data: category });
});

module.exports = {
  listCategories,
  getCategoryById,
  createCategory,
  updateCategory,
};
