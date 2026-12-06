import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { MapPin, ShoppingCart, Star } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { getApiErrorMessage } from '../../services/apiClient';
import { formatPrice } from '../../utils/formatters';
import ProductVisual from './ProductVisual';

export default function ProductCard({ product }) {
  const { isAuthenticated, user } = useAuth();
  const { addToCart } = useCart();
  const navigate = useNavigate();
  const [adding, setAdding] = useState(false);
  const [feedback, setFeedback] = useState('');

  const inStock = Number(product.QUANTITY_AVAILABLE) > 0;

  const handleAdd = async () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: `/products/${product.PRODUCT_ID}` } });
      return;
    }
    if (user?.ROLE_NAME !== 'CUSTOMER') {
      setFeedback('Only Customer accounts can add items to cart.');
      return;
    }

    setAdding(true);
    setFeedback('');
    try {
      await addToCart(product.PRODUCT_ID, 1);
    } catch (err) {
      setFeedback(getApiErrorMessage(err));
    } finally {
      setAdding(false);
    }
  };

  return (
    <article className="card product-card">
      <Link to={`/products/${product.PRODUCT_ID}`}>
        <ProductVisual
          imageUrl={product.IMAGE_URL}
          altText={product.PRODUCT_NAME}
          categoryName={product.CATEGORY_NAME}
        />
      </Link>

      <div className="card-body" style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
          <span className="badge badge-green">{product.CATEGORY_NAME}</span>
          <span className={`badge ${inStock ? 'badge-green' : 'badge-red'}`}>
            {inStock ? `${product.QUANTITY_AVAILABLE} in stock` : 'Out of stock'}
          </span>
        </div>

        <Link to={`/products/${product.PRODUCT_ID}`}>
          <h3 style={{ fontSize: '1.12rem', marginBottom: '0.35rem', color: 'var(--green-900)' }}>
            {product.PRODUCT_NAME}
          </h3>
        </Link>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.84rem', color: 'var(--text-secondary)', marginBottom: '0.65rem' }}>
          <MapPin size={14} />
          <span>{product.FARM_NAME} • {product.FARM_LOCATION}</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.85rem', marginBottom: '0.9rem' }}>
          <Star size={15} fill="#d97706" color="#d97706" />
          <strong>{Number(product.AVG_RATING || 0).toFixed(1)}</strong>
          <span style={{ color: 'var(--text-secondary)' }}>({product.REVIEW_COUNT || 0} reviews)</span>
        </div>

        <div style={{ marginTop: 'auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem' }}>
          <div>
            <strong style={{ fontSize: '1.15rem', color: 'var(--green-800)' }}>
              {formatPrice(product.PRICE)}
            </strong>
            <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}> / {product.UNIT}</span>
          </div>

          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={!inStock || adding}
            onClick={handleAdd}
          >
            <ShoppingCart size={15} />
            <span>{adding ? 'Adding...' : 'Add'}</span>
          </button>
        </div>

        {feedback && (
          <p style={{ color: 'var(--red-600)', fontSize: '0.8rem', margin: '0.5rem 0 0' }}>
            {feedback}
          </p>
        )}
      </div>
    </article>
  );
}
