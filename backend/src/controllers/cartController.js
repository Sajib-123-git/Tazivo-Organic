const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const cartService = require('../services/cartService');

const getCart = asyncHandler(async (req, res) => {
  const cart = await cartService.getCart(Number(req.params.userId));
  sendSuccess(res, { data: cart });
});

const addCartItem = asyncHandler(async (req, res) => {
  const cart = await cartService.addItem(Number(req.params.userId), req.body);
  sendSuccess(res, { statusCode: 201, message: 'Item added to cart', data: cart });
});

const updateCartItem = asyncHandler(async (req, res) => {
  const cart = await cartService.updateItemQuantity(
    Number(req.params.userId),
    Number(req.params.productId),
    Number(req.body.quantity)
  );
  sendSuccess(res, { message: 'Cart item updated', data: cart });
});

const removeCartItem = asyncHandler(async (req, res) => {
  const cart = await cartService.removeItem(
    Number(req.params.userId),
    Number(req.params.productId)
  );
  sendSuccess(res, { message: 'Cart item removed', data: cart });
});

const clearCart = asyncHandler(async (req, res) => {
  const cart = await cartService.clearUserCart(Number(req.params.userId));
  sendSuccess(res, { message: 'Cart cleared', data: cart });
});

module.exports = {
  getCart,
  addCartItem,
  updateCartItem,
  removeCartItem,
  clearCart,
};
