const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const productService = require('../services/productService');

const listProducts = asyncHandler(async (req, res) => {
  const products = await productService.listProducts({
    search: req.query.search,
    categoryId: req.query.categoryId,
    farmerId: req.query.farmerId,
    minPrice: req.query.minPrice,
    maxPrice: req.query.maxPrice,
    includeUnapproved: req.query.includeUnapproved === 'true',
    limit: req.query.limit || 20,
    offset: req.query.offset || 0,
  });
  sendSuccess(res, { data: products, meta: { count: products.length } });
});

const getProductById = asyncHandler(async (req, res) => {
  const product = await productService.getProductById(Number(req.params.id));
  sendSuccess(res, { data: product });
});

const createProduct = asyncHandler(async (req, res) => {
  const product = await productService.createProduct(req.body);
  sendSuccess(res, {
    statusCode: 201,
    message: 'Product submitted for admin approval',
    data: product,
  });
});

const updateProduct = asyncHandler(async (req, res) => {
  const product = await productService.updateProduct(Number(req.params.id), req.body);
  sendSuccess(res, { message: 'Product updated', data: product });
});

module.exports = {
  listProducts,
  getProductById,
  createProduct,
  updateProduct,
};
