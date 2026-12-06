import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useAuth } from './AuthContext';
import * as cartService from '../services/cartService';
import { getApiErrorMessage } from '../services/apiClient';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const { user, isAuthenticated } = useAuth();
  const [cart, setCart] = useState({ items: [], subtotal: 0 });
  const [cartLoading, setCartLoading] = useState(false);
  const [cartError, setCartError] = useState('');
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const isCustomer = isAuthenticated && user?.ROLE_NAME === 'CUSTOMER';

  const loadCart = useCallback(async () => {
    if (!isCustomer || !user?.USER_ID) {
      setCart({ items: [], subtotal: 0 });
      return;
    }
    setCartLoading(true);
    setCartError('');
    try {
      const data = await cartService.fetchCart(user.USER_ID);
      setCart(data);
    } catch (err) {
      setCartError(getApiErrorMessage(err, 'Failed to load shopping cart'));
    } finally {
      setCartLoading(false);
    }
  }, [isCustomer, user?.USER_ID]);

  useEffect(() => {
    loadCart();
  }, [loadCart]);

  const addToCart = async (productId, quantity = 1) => {
    if (!isCustomer) {
      throw new Error('Please sign in with a Customer account to add items to your cart.');
    }
    setCartError('');
    const updated = await cartService.addCartItem(user.USER_ID, { productId, quantity });
    setCart(updated);
    setIsDrawerOpen(true);
    return updated;
  };

  const updateQuantity = async (productId, quantity) => {
    if (!isCustomer) return;
    setCartError('');
    const updated = await cartService.updateCartItemQty(user.USER_ID, productId, quantity);
    setCart(updated);
  };

  const removeFromCart = async (productId) => {
    if (!isCustomer) return;
    setCartError('');
    const updated = await cartService.removeCartItem(user.USER_ID, productId);
    setCart(updated);
  };

  const clearAll = async () => {
    if (!isCustomer) return;
    setCartError('');
    const updated = await cartService.clearCart(user.USER_ID);
    setCart(updated);
  };

  const itemCount = cart.items.reduce((sum, item) => sum + Number(item.QUANTITY || 0), 0);

  return (
    <CartContext.Provider
      value={{
        cart,
        itemCount,
        cartLoading,
        cartError,
        isDrawerOpen,
        openDrawer: () => setIsDrawerOpen(true),
        closeDrawer: () => setIsDrawerOpen(false),
        loadCart,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearAll,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used inside CartProvider');
  }
  return ctx;
}
