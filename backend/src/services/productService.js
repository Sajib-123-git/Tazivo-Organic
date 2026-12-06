const { withTransaction } = require('../config/db');
const AppError = require('../utils/AppError');
const productRepo = require('../repositories/productRepository');
const farmerRepo = require('../repositories/farmerRepository');
const categoryRepo = require('../repositories/categoryRepository');

async function listProducts(filters) {
  return productRepo.findProducts(filters);
}

async function getProductById(productId) {
  const product = await productRepo.findProductById(productId);
  if (!product) {
    throw new AppError('Product not found', 404);
  }
  return product;
}

async function createProduct(payload) {
  const [farmer, category] = await Promise.all([
    farmerRepo.findFarmerById(payload.farmerId),
    categoryRepo.findCategoryById(payload.categoryId),
  ]);

  if (!farmer) {
    throw new AppError('Referenced farmer not found', 404);
  }
  if (!category || category.IS_ACTIVE !== 1) {
    throw new AppError('Referenced category is not available', 400);
  }

  const productId = await withTransaction((connection) =>
    productRepo.createProductWithInventory(payload, connection)
  );
  return productRepo.findProductById(productId);
}

async function updateProduct(productId, payload) {
  const affected = await productRepo.updateProduct(productId, payload);
  if (!affected) {
    throw new AppError('Product not found', 404);
  }
  return productRepo.findProductById(productId);
}

async function deleteProduct(productId) {
  const result = await productRepo.deleteProductById(productId);
  if (!result.rowsAffected) {
    throw new AppError('Product not found', 404);
  }
  return result;
}

module.exports = {
  listProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
};
