const AppError = require('../utils/AppError');
const cartRepo = require('../repositories/cartRepository');
const productRepo = require('../repositories/productRepository');
const userRepo = require('../repositories/userRepository');

async function ensureCustomerExists(userId) {
  const user = await userRepo.findUserById(userId);
  if (!user) {
    throw new AppError('User not found', 404);
  }
  if (user.STATUS !== 'ACTIVE') {
    throw new AppError('User account is not active', 403);
  }
  return user;
}

async function validatePurchasableProduct(productId, requestedQty) {
  const product = await productRepo.findProductById(productId);
  if (!product) {
    throw new AppError('Product not found', 404);
  }
  if (product.APPROVAL_STATUS !== 'APPROVED' || product.IS_ACTIVE !== 1) {
    throw new AppError('Product is not approved or active for purchase', 400);
  }
  if (product.QUANTITY_AVAILABLE < requestedQty) {
    throw new AppError(
      `Insufficient stock for ${product.PRODUCT_NAME}. Available: ${product.QUANTITY_AVAILABLE}`,
      409
    );
  }
  return product;
}

async function getCart(userId) {
  await ensureCustomerExists(userId);
  await cartRepo.ensureCartForUser(userId);
  return cartRepo.getCartDetailsByUserId(userId);
}

async function addItem(userId, { productId, quantity }) {
  await ensureCustomerExists(userId);
  const cartId = await cartRepo.ensureCartForUser(userId);
  const currentCart = await cartRepo.getCartDetailsByUserId(userId);
  const existingItem = currentCart.items.find((i) => i.PRODUCT_ID === Number(productId));
  const combinedQty = (existingItem ? Number(existingItem.QUANTITY) : 0) + Number(quantity);

  await validatePurchasableProduct(productId, combinedQty);
  await cartRepo.upsertCartItem({ cartId, productId, quantity });
  return cartRepo.getCartDetailsByUserId(userId);
}

async function updateItemQuantity(userId, productId, quantity) {
  await ensureCustomerExists(userId);
  const cartId = await cartRepo.ensureCartForUser(userId);
  await validatePurchasableProduct(productId, Number(quantity));

  const affected = await cartRepo.setCartItemQuantity({ cartId, productId, quantity });
  if (!affected) {
    throw new AppError('Item not found in cart', 404);
  }
  return cartRepo.getCartDetailsByUserId(userId);
}

async function removeItem(userId, productId) {
  await ensureCustomerExists(userId);
  const cartId = await cartRepo.ensureCartForUser(userId);
  const affected = await cartRepo.removeCartItem({ cartId, productId });
  if (!affected) {
    throw new AppError('Item not found in cart', 404);
  }
  return cartRepo.getCartDetailsByUserId(userId);
}

async function clearUserCart(userId) {
  await ensureCustomerExists(userId);
  const cartId = await cartRepo.ensureCartForUser(userId);
  await cartRepo.clearCart(cartId);
  return cartRepo.getCartDetailsByUserId(userId);
}

module.exports = {
  getCart,
  addItem,
  updateItemQuantity,
  removeItem,
  clearUserCart,
};
