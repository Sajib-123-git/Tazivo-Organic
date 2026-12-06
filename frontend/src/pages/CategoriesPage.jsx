import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Sprout } from 'lucide-react';
import { fetchCategories } from '../services/catalogService';
import { getApiErrorMessage } from '../services/apiClient';
import AlertBanner from '../components/common/AlertBanner';
import Loader from '../components/common/Loader';

export default function CategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    fetchCategories()
      .then((data) => {
        if (active) setCategories(data);
      })
      .catch((err) => {
        if (active) setError(getApiErrorMessage(err, 'Failed to load categories.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="section">
      <div className="container">
        <div className="section-header">
          <div>
            <h1 className="section-title">Organic Grocery Categories</h1>
            <p className="section-subtitle">
              Select a category to filter approved organic products in the shop
            </p>
          </div>
        </div>

        <AlertBanner type="error" message={error} />

        {loading ? (
          <Loader message="Loading categories..." />
        ) : categories.length === 0 ? (
          <AlertBanner type="info" message="No active categories available." />
        ) : (
          <div className="grid-3">
            {categories.map((cat) => (
              <Link
                key={cat.CATEGORY_ID}
                to={`/shop?categoryId=${cat.CATEGORY_ID}`}
                className="card product-card"
                style={{ padding: '1.5rem' }}
              >
                <div style={{ width: 46, height: 46, borderRadius: 12, background: 'var(--green-100)', color: 'var(--green-800)', display: 'grid', placeItems: 'center', marginBottom: '1rem' }}>
                  <Sprout size={24} />
                </div>
                <h2 style={{ fontSize: '1.3rem', color: 'var(--green-900)', marginBottom: '0.5rem' }}>
                  {cat.CATEGORY_NAME}
                </h2>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', marginBottom: '1.25rem', flex: 1 }}>
                  {cat.DESCRIPTION || 'Certified organic farm products.'}
                </p>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontWeight: 600, color: 'var(--green-700)' }}>
                  Explore Products <ArrowRight size={16} />
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
