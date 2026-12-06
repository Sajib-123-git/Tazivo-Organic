const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const { sendSuccess } = require('../utils/response');
const inventoryService = require('../services/inventoryService');
const productService = require('../services/productService');

async function assertProductOwnership(req, productId) {
  if (req.user.role === 'FARMER') {
    const product = await productService.getProductById(productId);
    if (product.FARMER_ID !== req.user.farmerId) {
      throw new AppError('Forbidden: cannot access or restock another farmer inventory', 403);
    }
  }
}

const listInventoryHealth = asyncHandler(async (req, res) => {
  const farmerId = req.user.role === 'FARMER' ? req.user.farmerId : undefined;
  const items = await inventoryService.listInventoryHealth({
    status: req.query.status,
    farmerId,
  });
  sendSuccess(res, { data: items });
});

const getProductInventory = asyncHandler(async (req, res) => {
  const productId = Number(req.params.productId);
  await assertProductOwnership(req, productId);
  const record = await inventoryService.getProductInventory(productId);
  sendSuccess(res, { data: record });
});

const restockProduct = asyncHandler(async (req, res) => {
  const productId = Number(req.params.productId);
  await assertProductOwnership(req, productId);
  const record = await inventoryService.restockProduct(productId, {
    ...req.body,
    actorUserId: req.user.userId,
  });
  sendSuccess(res, { message: 'Product restocked', data: record });
});

const listStockLogs = asyncHandler(async (req, res) => {
  const farmerId = req.user.role === 'FARMER' ? req.user.farmerId : undefined;
  const logs = await inventoryService.listStockLogs({
    productId: req.query.productId,
    farmerId,
    limit: req.query.limit || 50,
  });
  sendSuccess(res, { data: logs });
});

module.exports = {
  listInventoryHealth,
  getProductInventory,
  restockProduct,
  listStockLogs,
};
