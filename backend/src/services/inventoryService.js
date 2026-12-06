const AppError = require('../utils/AppError');
const inventoryRepo = require('../repositories/inventoryRepository');

async function listInventoryHealth(filters) {
  return inventoryRepo.findInventoryHealth(filters);
}

async function getProductInventory(productId) {
  const record = await inventoryRepo.findInventoryByProductId(productId);
  if (!record) {
    throw new AppError('Inventory record not found for product', 404);
  }
  return record;
}

async function restockProduct(productId, { addQty, actorUserId, notes }) {
  await inventoryRepo.restockProduct({ productId, addQty, actorUserId, notes });
  return getProductInventory(productId);
}

async function listStockLogs(filters) {
  return inventoryRepo.findStockLogs(filters);
}

module.exports = {
  listInventoryHealth,
  getProductInventory,
  restockProduct,
  listStockLogs,
};
