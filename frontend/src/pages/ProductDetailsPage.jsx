import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, MapPin, ShieldCheck, ShoppingCart, Star } from 'lucide-react';
import { fetchProductById, fetchProductReviews } from '../services/catalogService';
import { getApiErrorMessage } from '../services/apiClient';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { formatDate, formatPrice } from '../utils/formatters';
import AlertBanner from '../components/common/AlertBanner';
import Loader from '../components/common/Loader';
import ProductVisual from '../components/shop/ProductVisual';

export default function ProductDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();
  const { addToCart } = useCart();

  const [product, setProduct] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cartMsg, setCartMsg] = useState('');
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadDetails() {
      setLoading(true);
      setError('');
      try {
        const [prod, revs] = await Promise.all([
          fetchProductById(id),
          fetchProductReviews(id),
        ]);
        if (active) {
          setProduct(prod);
          setReviews(revs);
        }
      } catch (err) {
        if (active) setError(getApiErrorMessage(err, 'Unable to load product details.'));
      } finally {
        if (active) setLoading(false);
      }
    }
    loadDetails();
    return () => {
      active = false;
    };
  }, [id]);

  const handleAddToCart = async () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: `/products/${id}` } });
      return;
    }
    if (user?.ROLE_NAME !== 'CUSTOMER') {
      setCartMsg('Please sign in as a Customer to purchase items.');
      return;
    }

    setAdding(true);
    setCartMsg('');
    try {
      await addToCart(product.PRODUCT_ID, Number(quantity));
    } catch (err) {
      setCartMsg(getApiErrorMessage(err));
    } finally {
      setAdding(false);
    }
  };

  if (loading) {
    return (
      <div className="container section">
        <Loader message="Loading product details..." />
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="container section">
        <AlertBanner type="error" message={error || 'Product not found'} />
        <Link to="/shop" className="btn btn-outline">
          <ArrowLeft size={16} /> Back to Shop
        </Link>
      </div>
    );
  }

  const inStock = Number(product.QUANTITY_AVAILABLE) > 0;

  return (
    <section className="section">
      <div className="container">
        <Link to="/shop" className="btn btn-ghost btn-sm" style={{ marginBottom: '1.25rem' }}>
          <ArrowLeft size={16} /> Back to Shop
        </Link>

        <div className="card" style={{ padding: '1.75rem', marginBottom: '2.5rem' }}>
          <div className="grid-2" style={{ alignItems: 'start' }}>
            <div style={{ borderRadius: '14px', overflow: 'hidden', border: '1px solid var(--border)' }}>
              <ProductVisual
                imageUrl={product.IMAGE_URL}
                altText={product.PRODUCT_NAME}
                categoryName={product.CATEGORY_NAME}
                height={340}
              />
            </div>

            <div>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.75rem' }}>
                <span className="badge badge-green">{product.CATEGORY_NAME}</span>
                <span className={`badge ${inStock ? 'badge-green' : 'badge-red'}`}>
                  {inStock ? `${product.QUANTITY_AVAILABLE} available` : 'Out of Stock'}
                </span>
                <span className="badge badge-amber">SKU: {product.SKU}</span>
              </div>

              <h1 style={{ fontSize: '2rem', color: 'var(--green-900)', marginBottom: '0.5rem' }}>
                {product.PRODUCT_NAME}
              </h1>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
                <Star size={17} fill="#d97706" color="#d97706" />
                <strong>{Number(product.AVG_RATING || 0).toFixed(1)}</strong>
                <span style={{ color: 'var(--text-secondary)' }}>
                  ({product.REVIEW_COUNT || 0} verified customer reviews)
                </span>
              </div>

              <div style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--green-800)', marginBottom: '1rem' }}>
                {formatPrice(product.PRICE)}{' '}
                <span style={{ fontSize: '0.95rem', fontWeight: 500, color: 'var(--text-secondary)' }}>
                  / {product.UNIT}
                </span>
              </div>

              <p style={{ color: 'var(--text-secondary)', marginBottom: '1.25rem' }}>
                {product.DESCRIPTION || 'Freshly harvested organic produce directly from verified partner farms.'}
              </p>

              <div style={{ background: 'var(--green-50)', padding: '1rem', borderRadius: '10px', marginBottom: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.9rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <MapPin size={16} color="#2d6a4f" />
                  <span><strong>Farm:</strong> {product.FARM_NAME} ({product.FARM_LOCATION})</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Calendar size={16} color="#2d6a4f" />
                  <span><strong>Harvest Date:</strong> {formatDate(product.HARVEST_DATE)}</span>
                </div>
                {product.ORGANIC_NOTES && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <ShieldCheck size={16} color="#2d6a4f" />
                    <span><strong>Organic Notes:</strong> {product.ORGANIC_NOTES}</span>
                  </div>
                )}
              </div>

              <AlertBanner type="error" message={cartMsg} />

              <div style={{ display: 'flex', gap: '0.85rem', alignItems: 'center', flexWrap: 'wrap' }}>
                <input
                  type="number"
                  min="1"
                  max={product.QUANTITY_AVAILABLE || 1}
                  className="input"
                  style={{ width: 95 }}
                  value={quantity}
                  disabled={!inStock}
                  onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
                  aria-label="Quantity"
                />
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={!inStock || adding}
                  onClick={handleAddToCart}
                >
                  <ShoppingCart size={18} />
                  <span>{adding ? 'Adding to Cart...' : 'Add to Cart'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        <div>
          <h2 className="section-title" style={{ fontSize: '1.55rem' }}>Customer Reviews</h2>
          {reviews.length === 0 ? (
            <AlertBanner type="info" message="No verified buyer reviews yet for this product." />
          ) : (
            <div className="grid-2">
              {reviews.map((rev) => (
                <div key={rev.REVIEW_ID} className="card card-body">
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                    <strong>{rev.CUSTOMER_NAME}</strong>
                    <span className="badge badge-amber">★ {rev.RATING} / 5</span>
                  </div>
                  <p style={{ margin: '0 0 0.5rem', color: 'var(--text-secondary)' }}>
                    {rev.COMMENT_TEXT}
                  </p>
                  <small style={{ color: 'var(--text-secondary)' }}>
                    Verified Purchase • {formatDate(rev.CREATED_AT)}
                  </small>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
