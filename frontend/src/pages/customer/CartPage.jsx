import { Link } from 'react-router-dom';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { formatPrice } from '../../utils/formatters';
import AlertBanner from '../../components/common/AlertBanner';
import Loader from '../../components/common/Loader';
import ProductVisual from '../../components/shop/ProductVisual';

const STANDARD_DELIVERY_FEE = 60;

export default function CartPage() {
  const { isAuthenticated, user } = useAuth();
  const { cart, cartLoading, cartError, updateQuantity, removeFromCart, clearAll } = useCart();

  if (!isAuthenticated) {
    return (
      <section className="section">
        <div className="container" style={{ maxWidth: 620 }}>
          <div className="card card-body" style={{ textAlign: 'center', padding: '2.5rem' }}>
            <ShoppingBag size={40} color="#2d6a4f" style={{ marginBottom: '0.75rem' }} />
            <h1 className="section-title" style={{ fontSize: '1.7rem' }}>Your Shopping Cart</h1>
            <p style={{ color: 'var(--text-secondary)' }}>
              Sign in with a Customer account to manage your persistent organic grocery cart.
            </p>
            <Link to="/login" state={{ from: '/cart' }} className="btn btn-primary">
              Sign In to View Cart
            </Link>
          </div>
        </div>
      </section>
    );
  }

  if (user?.ROLE_NAME !== 'CUSTOMER') {
    return (
      <section className="section">
        <div className="container">
          <AlertBanner type="info" message="Shopping cart and checkout are available for Customer accounts." />
        </div>
      </section>
    );
  }

  const subtotal = Number(cart.subtotal || 0);
  const deliveryFee = cart.items.length > 0 ? STANDARD_DELIVERY_FEE : 0;
  const total = subtotal + deliveryFee;

  return (
    <section className="section">
      <div className="container">
        <div className="section-header">
          <div>
            <h1 className="section-title">Shopping Cart</h1>
            <p className="section-subtitle">Review quantities and live farm stock before checkout</p>
          </div>
          {cart.items.length > 0 && (
            <button type="button" className="btn btn-outline btn-sm" onClick={clearAll}>
              Clear Cart
            </button>
          )}
        </div>

        <AlertBanner type="error" message={cartError} />

        {cartLoading ? (
          <Loader message="Loading your shopping cart..." />
        ) : cart.items.length === 0 ? (
          <div className="card card-body" style={{ textAlign: 'center', padding: '3rem 1rem' }}>
            <h2 style={{ fontSize: '1.4rem' }}>Your cart is empty</h2>
            <p style={{ color: 'var(--text-secondary)' }}>
              Explore fresh organic vegetables, fruits, grains, and farm staples in our shop.
            </p>
            <Link to="/shop" className="btn btn-primary">
              Browse Organic Shop
            </Link>
          </div>
        ) : (
          <div className="hero-grid" style={{ alignItems: 'start' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {cart.items.map((item) => (
                <div
                  key={item.PRODUCT_ID}
                  className="card card-body"
                  style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}
                >
                  <div style={{ width: 92, borderRadius: 10, overflow: 'hidden', flexShrink: 0 }}>
                    <ProductVisual imageUrl={item.IMAGE_URL} altText={item.PRODUCT_NAME} height={86} />
                  </div>

                  <div style={{ flex: 1, minWidth: 180 }}>
                    <Link to={`/products/${item.PRODUCT_ID}`}>
                      <strong style={{ fontSize: '1.05rem', color: 'var(--green-900)' }}>
                        {item.PRODUCT_NAME}
                      </strong>
                    </Link>
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                      {item.FARM_NAME} • {formatPrice(item.PRICE)} / {item.UNIT}
                    </div>
                    <div style={{ marginTop: '0.35rem' }}>
                      <span className={`badge ${item.QUANTITY_AVAILABLE >= item.QUANTITY ? 'badge-green' : 'badge-red'}`}>
                        {item.QUANTITY_AVAILABLE} available
                      </span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      disabled={item.QUANTITY <= 1}
                      onClick={() => updateQuantity(item.PRODUCT_ID, Number(item.QUANTITY) - 1)}
                      aria-label={`Decrease ${item.PRODUCT_NAME}`}
                    >
                      <Minus size={14} />
                    </button>
                    <span style={{ minWidth: 32, textAlign: 'center', fontWeight: 600 }}>
                      {item.QUANTITY}
                    </span>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      disabled={item.QUANTITY >= item.QUANTITY_AVAILABLE}
                      onClick={() => updateQuantity(item.PRODUCT_ID, Number(item.QUANTITY) + 1)}
                      aria-label={`Increase ${item.PRODUCT_NAME}`}
                    >
                      <Plus size={14} />
                    </button>
                  </div>

                  <div style={{ textAlign: 'right', minWidth: 100 }}>
                    <strong style={{ display: 'block', fontSize: '1.05rem' }}>
                      {formatPrice(item.LINE_TOTAL)}
                    </strong>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      style={{ color: 'var(--red-600)' }}
                      onClick={() => removeFromCart(item.PRODUCT_ID)}
                    >
                      <Trash2 size={14} /> Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="card card-body">
              <h2 style={{ fontSize: '1.35rem', marginBottom: '1rem' }}>Order Summary</h2>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.6rem' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Subtotal</span>
                <strong>{formatPrice(subtotal)}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.85rem' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Standard Delivery Fee</span>
                <strong>{formatPrice(deliveryFee)}</strong>
              </div>
              <div style={{ borderTop: '1px solid var(--border)', paddingTop: '0.85rem', display: 'flex', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
                <strong>Estimated Total</strong>
                <strong style={{ fontSize: '1.25rem', color: 'var(--green-800)' }}>
                  {formatPrice(total)}
                </strong>
              </div>
              <Link to="/checkout" className="btn btn-primary" style={{ width: '100%' }}>
                Proceed to Checkout <ArrowRight size={17} />
              </Link>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
