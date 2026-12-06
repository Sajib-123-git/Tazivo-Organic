const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const { sendSuccess } = require('../utils/response');
const productService = require('../services/productService');

const listProducts = asyncHandler(async (req, res) => {
  const wantsUnapproved = req.query.includeUnapproved === 'true';
  let includeUnapproved = false;
  let scopedFarmerId = req.query.farmerId;

  if (wantsUnapproved) {
    if (req.user?.role === 'ADMIN') {
      includeUnapproved = true;
    } else if (req.user?.role === 'FARMER') {
      includeUnapproved = true;
      scopedFarmerId = req.user.farmerId; // Farmers can only see their own unapproved items
    }
  }

  const products = await productService.listProducts({
    search: req.query.search,
    categoryId: req.query.categoryId,
    farmerId: scopedFarmerId,
    minPrice: req.query.minPrice,
    maxPrice: req.query.maxPrice,
    includeUnapproved,
    limit: req.query.limit || 20,
    offset: req.query.offset || 0,
  });
  sendSuccess(res, { data: products, meta: { count: products.length } });
});

const getProductById = asyncHandler(async (req, res) => {
  const product = await productService.getProductById(Number(req.params.id));
  const isPublic =
    product.APPROVAL_STATUS === 'APPROVED' &&
    product.IS_ACTIVE === 1 &&
    product.VERIFICATION_STATUS === 'APPROVED';

  if (!isPublic) {
    const isAdmin = req.user?.role === 'ADMIN';
    const isOwnerFarmer = req.user?.role === 'FARMER' && req.user.farmerId === product.FARMER_ID;
    if (!isAdmin && !isOwnerFarmer) {
      throw new AppError('Product is not publicly available', 403);
    }
  }

  sendSuccess(res, { data: product });
});

const createProduct = asyncHandler(async (req, res) => {
  let farmerId = req.body.farmerId;
  if (req.user.role === 'FARMER') {
    if (!req.user.farmerId) {
      throw new AppError('Farmer profile not found for this account', 400);
    }
    farmerId = req.user.farmerId;
  } else if (!farmerId) {
    throw new AppError('farmerId is required when creating product as Admin', 400);
  }

  const product = await productService.createProduct({
    ...req.body,
    farmerId,
    actorUserId: req.user.userId,
  });
  sendSuccess(res, {
    statusCode: 201,
    message: 'Product submitted for admin approval',
    data: product,
  });
});

const updateProduct = asyncHandler(async (req, res) => {
  const productId = Number(req.params.id);
  const existing = await productService.getProductById(productId);

  if (req.user.role === 'FARMER' && existing.FARMER_ID !== req.user.farmerId) {
    throw new AppError('Forbidden: you cannot modify another farmer product', 403);
  }

  const product = await productService.updateProduct(productId, req.body);
  sendSuccess(res, { message: 'Product updated', data: product });
});

const uploadImage = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new AppError('Please choose an image file to upload', 400);
  }
  const imageUrl = `/uploads/products/${req.file.filename}`;
  sendSuccess(res, {
    statusCode: 201,
    message: 'Product image uploaded successfully',
    data: { imageUrl, filename: req.file.filename },
  });
});

const deleteProduct = asyncHandler(async (req, res) => {
  const productId = Number(req.params.id);
  const existing = await productService.getProductById(productId);

  if (req.user.role === 'FARMER' && existing.FARMER_ID !== req.user.farmerId) {
    throw new AppError('Forbidden: you cannot delete another farmer product', 403);
  }

  const result = await productService.deleteProduct(productId);
  sendSuccess(res, {
    message: result.softDeactivated
      ? 'Product has past orders and was safely deactivated instead of hard-deleted'
      : 'Product deleted permanently',
    data: result,
  });
});

module.exports = {
  listProducts,
  getProductById,
  createProduct,
  updateProduct,
  uploadImage,
  deleteProduct,
};
