const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const inventoryService = require('../services/inventoryService');

const listInventoryHealth = asyncHandler(async (req, res) => {
  const items = await inventoryService.listInventoryHealth({ status: req.query.status });
  sendSuccess(res, { data: items });
});

const getProductInventory = asyncHandler(async (req, res) => {
  const record = await inventoryService.getProductInventory(Number(req.params.productId));
  sendSuccess(res, { data: record });
});

const restockProduct = asyncHandler(async (req, res) => {
  const record = await inventoryService.restockProduct(Number(req.params.productId), req.body);
  sendSuccess(res, { message: 'Product restocked', data: record });
});

const listStockLogs = asyncHandler(async (req, res) => {
  const logs = await inventoryService.listStockLogs({
    productId: req.query.productId,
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
