import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { fetchCategories, fetchProducts } from '../services/catalogService';
import { getApiErrorMessage } from '../services/apiClient';
import AlertBanner from '../components/common/AlertBanner';
import Loader from '../components/common/Loader';
import ProductCard from '../components/shop/ProductCard';

export default function ShopPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [categoryId, setCategoryId] = useState(searchParams.get('categoryId') || '');
  const [minPrice, setMinPrice] = useState(searchParams.get('minPrice') || '');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') || '');

  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchCategories()
      .then(setCategories)
      .catch(() => {});
  }, []);

  useEffect(() => {
    const paramCat = searchParams.get('categoryId') || '';
    setCategoryId(paramCat);
  }, [searchParams]);

  useEffect(() => {
    let active = true;
    async function loadProducts() {
      setLoading(true);
      setError('');
      try {
        const data = await fetchProducts({
          search: search.trim(),
          categoryId,
          minPrice,
          maxPrice,
          limit: 50,
        });
        if (active) setProducts(data);
      } catch (err) {
        if (active) setError(getApiErrorMessage(err, 'Failed to fetch products.'));
      } finally {
        if (active) setLoading(false);
      }
    }
    const timer = setTimeout(loadProducts, 200);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [search, categoryId, minPrice, maxPrice]);

  const handleCategoryChange = (value) => {
    setCategoryId(value);
    const next = new URLSearchParams(searchParams);
    if (value) next.set('categoryId', value);
    else next.delete('categoryId');
    setSearchParams(next);
  };

  const resetFilters = () => {
    setSearch('');
    setCategoryId('');
    setMinPrice('');
    setMaxPrice('');
    setSearchParams({});
  };

  return (
    <section className="section">
      <div className="container">
        <div className="section-header">
          <div>
            <h1 className="section-title">Organic Grocery Shop</h1>
            <p className="section-subtitle">
              Browse verified seasonal produce, grains, raw honey, and farm-fresh staples
            </p>
          </div>
          <span className="badge badge-green">{products.length} products found</span>
        </div>

        <div className="card card-body" style={{ marginBottom: '2rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem', color: 'var(--green-800)' }}>
            <SlidersHorizontal size={18} />
            <strong>Search & Filter</strong>
          </div>

          <div className="grid-4" style={{ alignItems: 'end' }}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" htmlFor="shop-search">Search Products</label>
              <div style={{ position: 'relative' }}>
                <Search size={16} style={{ position: 'absolute', left: 10, top: 12, color: 'var(--text-secondary)' }} />
                <input
                  id="shop-search"
                  className="input"
                  style={{ paddingLeft: '2rem' }}
                  placeholder="Spinach, rice, mango..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" htmlFor="shop-category">Category</label>
              <select
                id="shop-category"
                className="select"
                value={categoryId}
                onChange={(e) => handleCategoryChange(e.target.value)}
              >
                <option value="">All Categories</option>
                {categories.map((c) => (
                  <option key={c.CATEGORY_ID} value={c.CATEGORY_ID}>
                    {c.CATEGORY_NAME}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" htmlFor="shop-min">Min Price (৳)</label>
              <input
                id="shop-min"
                type="number"
                min="0"
                className="input"
                placeholder="0"
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'flex-end' }}>
              <div className="form-group" style={{ marginBottom: 0, flex: 1 }}>
                <label className="form-label" htmlFor="shop-max">Max Price (৳)</label>
                <input
                  id="shop-max"
                  type="number"
                  min="0"
                  className="input"
                  placeholder="Any"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                />
              </div>
              <button type="button" className="btn btn-outline" onClick={resetFilters} title="Reset filters">
                <RotateCcw size={16} />
              </button>
            </div>
          </div>
        </div>

        <AlertBanner type="error" message={error} />

        {loading ? (
          <Loader message="Fetching organic products..." />
        ) : products.length === 0 ? (
          <div className="card card-body" style={{ textAlign: 'center', padding: '3rem 1rem' }}>
            <h3>No matching organic products found</h3>
            <p style={{ color: 'var(--text-secondary)' }}>
              Try clearing your filters or searching a different keyword.
            </p>
            <button type="button" className="btn btn-primary" onClick={resetFilters}>
              Clear All Filters
            </button>
          </div>
        ) : (
          <div className="grid-3">
            {products.map((product) => (
              <ProductCard key={product.PRODUCT_ID} product={product} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
