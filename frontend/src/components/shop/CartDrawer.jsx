import { Link } from 'react-router-dom';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { formatPrice } from '../../utils/formatters';
import AlertBanner from '../common/AlertBanner';
import Loader from '../common/Loader';

export default function CartDrawer() {
  const { isAuthenticated, user } = useAuth();
  const {
    cart,
    cartLoading,
    cartError,
    isDrawerOpen,
    closeDrawer,
    updateQuantity,
    removeFromCart,
    clearAll,
  } = useCart();

  if (!isDrawerOpen) return null;

  return (
    <div className="drawer-backdrop" onClick={closeDrawer}>
      <aside className="drawer-panel" onClick={(e) => e.stopPropagation()} aria-label="Shopping Cart">
        <div className="drawer-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <ShoppingBag size={20} color="#1b4332" />
            <strong style={{ fontSize: '1.08rem' }}>Your Organic Cart</strong>
          </div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={closeDrawer} aria-label="Close cart">
            <X size={18} />
          </button>
        </div>

        <div className="drawer-body">
          <AlertBanner type="error" message={cartError} />

          {!isAuthenticated ? (
            <div style={{ textAlign: 'center', padding: '2rem 0.5rem' }}>
              <p style={{ color: 'var(--text-secondary)', marginBottom: '1rem' }}>
                Sign in with a Customer account to save and manage your organic grocery cart in Oracle.
              </p>
              <Link to="/login" className="btn btn-primary" onClick={closeDrawer}>
                Sign In to Continue
              </Link>
            </div>
          ) : user?.ROLE_NAME !== 'CUSTOMER' ? (
            <AlertBanner type="info" message="Shopping cart is available for Customer accounts." />
          ) : cartLoading ? (
            <Loader message="Loading your cart..." />
          ) : cart.items.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2rem 0.5rem' }}>
              <p style={{ color: 'var(--text-secondary)', marginBottom: '1rem' }}>
                Your cart is currently empty.
              </p>
              <Link to="/shop" className="btn btn-outline" onClick={closeDrawer}>
                Browse Organic Produce
              </Link>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
              {cart.items.map((item) => (
                <div
                  key={item.PRODUCT_ID}
                  style={{
                    border: '1px solid var(--border)',
                    borderRadius: '10px',
                    padding: '0.85rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.5rem',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem' }}>
                    <div>
                      <strong style={{ fontSize: '0.96rem' }}>{item.PRODUCT_NAME}</strong>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                        {formatPrice(item.PRICE)} / {item.UNIT} • {item.FARM_NAME}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => removeFromCart(item.PRODUCT_ID)}
                      aria-label={`Remove ${item.PRODUCT_NAME}`}
                    >
                      <Trash2 size={15} color="#dc2626" />
                    </button>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        disabled={item.QUANTITY <= 1}
                        onClick={() => updateQuantity(item.PRODUCT_ID, Number(item.QUANTITY) - 1)}
                      >
                        <Minus size={14} />
                      </button>
                      <span style={{ minWidth: 28, textAlign: 'center', fontWeight: 600 }}>
                        {item.QUANTITY}
                      </span>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        disabled={item.QUANTITY >= item.QUANTITY_AVAILABLE}
                        onClick={() => updateQuantity(item.PRODUCT_ID, Number(item.QUANTITY) + 1)}
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                    <strong>{formatPrice(item.LINE_TOTAL)}</strong>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {isAuthenticated && user?.ROLE_NAME === 'CUSTOMER' && cart.items.length > 0 && (
          <div className="drawer-footer">
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.85rem' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Cart Subtotal</span>
              <strong style={{ fontSize: '1.15rem', color: 'var(--green-800)' }}>
                {formatPrice(cart.subtotal)}
              </strong>
            </div>
            <div style={{ display: 'flex', gap: '0.6rem' }}>
              <button type="button" className="btn btn-outline btn-sm" onClick={clearAll}>
                Clear
              </button>
              <Link
                to="/dashboard"
                className="btn btn-primary"
                style={{ flex: 1 }}
                onClick={closeDrawer}
              >
                View Cart in Dashboard
              </Link>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
