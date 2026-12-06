import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Leaf, ShieldCheck, Truck } from 'lucide-react';
import { fetchCategories, fetchProducts } from '../services/catalogService';
import { getApiErrorMessage } from '../services/apiClient';
import AlertBanner from '../components/common/AlertBanner';
import Loader from '../components/common/Loader';
import ProductCard from '../components/shop/ProductCard';

export default function HomePage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function loadHomeData() {
      setLoading(true);
      setError('');
      try {
        const [prods, cats] = await Promise.all([
          fetchProducts({ limit: 6 }),
          fetchCategories(),
        ]);
        if (active) {
          setProducts(prods);
          setCategories(cats);
        }
      } catch (err) {
        if (active) {
          setError(getApiErrorMessage(err, 'Unable to load organic storefront data.'));
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadHomeData();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div>
      <section className="hero">
        <div className="container hero-grid">
          <div>
            <span className="eyebrow">
              <Leaf size={15} /> 100% Verified Farm-to-Consumer Organic
            </span>
            <h1>Pure Organic Harvests, Straight from Local Farms</h1>
            <p>
              Tazivo Organic connects certified regional farmers directly to your kitchen table.
              Every listing is admin-verified for authentic chemical-free cultivation and fair farm-gate pricing.
            </p>
            <div className="hero-actions">
              <Link to="/shop" className="btn btn-primary">
                Shop Fresh Produce <ArrowRight size={17} />
              </Link>
              <Link to="/register" className="btn btn-outline">
                Join as Customer or Farmer
              </Link>
            </div>
          </div>

          <div className="hero-card">
            <h3 style={{ color: 'var(--green-800)', marginBottom: '1rem' }}>
              Why Households Trust Tazivo Organic
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
                <ShieldCheck size={22} color="#2d6a4f" style={{ flexShrink: 0 }} />
                <div>
                  <strong>Admin-Moderated Organic Quality</strong>
                  <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                    Every farm and product passes certification review before appearing in the catalog.
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
                <CheckCircle2 size={22} color="#2d6a4f" style={{ flexShrink: 0 }} />
                <div>
                  <strong>Harvest Traceability</strong>
                  <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                    View exact farm origin, harvest dates, and authentic buyer reviews on every item.
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
                <Truck size={22} color="#2d6a4f" style={{ flexShrink: 0 }} />
                <div>
                  <strong>Real-Time Stock & Order Tracking</strong>
                  <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                    Backed by transactional Oracle inventory protection so you only order fresh available stock.
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-header">
            <div>
              <h2 className="section-title">Shop by Organic Category</h2>
              <p className="section-subtitle">Explore seasonal harvests curated across verified farm categories</p>
            </div>
            <Link to="/categories" className="btn btn-outline btn-sm">
              All Categories <ArrowRight size={15} />
            </Link>
          </div>

          <AlertBanner type="error" message={error} />

          {loading ? (
            <Loader message="Loading categories and featured produce..." />
          ) : (
            <>
              <div className="grid-3" style={{ marginBottom: '3rem' }}>
                {categories.slice(0, 6).map((cat) => (
                  <Link
                    key={cat.CATEGORY_ID}
                    to={`/shop?categoryId=${cat.CATEGORY_ID}`}
                    className="card"
                    style={{ padding: '1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                  >
                    <div>
                      <strong style={{ color: 'var(--green-900)', fontSize: '1.05rem' }}>
                        {cat.CATEGORY_NAME}
                      </strong>
                      <p style={{ margin: '0.25rem 0 0', fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                        {cat.DESCRIPTION}
                      </p>
                    </div>
                    <ArrowRight size={18} color="#2d6a4f" style={{ flexShrink: 0 }} />
                  </Link>
                ))}
              </div>

              <div className="section-header">
                <div>
                  <h2 className="section-title">Featured Fresh Produce</h2>
                  <p className="section-subtitle">Live approved organic listings directly from our partner farms</p>
                </div>
                <Link to="/shop" className="btn btn-primary btn-sm">
                  View Full Shop <ArrowRight size={15} />
                </Link>
              </div>

              {products.length === 0 ? (
                <AlertBanner type="info" message="No approved products are currently listed." />
              ) : (
                <div className="grid-3">
                  {products.map((product) => (
                    <ProductCard key={product.PRODUCT_ID} product={product} />
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </div>
  );
}
