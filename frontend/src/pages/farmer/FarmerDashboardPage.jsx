import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Boxes,
  CheckCircle2,
  DollarSign,
  Edit3,
  Package,
  Plus,
  Sprout,
  Trash2,
  Upload,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { fetchCategories } from '../../services/catalogService';
import { fetchOrders } from '../../services/customerService';
import {
  createProduct,
  deleteProduct,
  fetchFarmerDashboard,
  fetchFarmerSalesHistory,
  fetchInventoryHealth,
  fetchManagedProducts,
  fetchStockLogs,
  restockInventory,
  updateFarmerProfile,
  updateOrderStatus,
  updateProduct,
  uploadProductImage,
} from '../../services/dashboardService';
import { getApiErrorMessage } from '../../services/apiClient';
import { formatDate, formatPrice } from '../../utils/formatters';
import { paginateItems, statusBadgeClass } from '../../utils/tableUtils';
import AlertBanner from '../../components/common/AlertBanner';
import Loader from '../../components/common/Loader';
import ProductVisual from '../../components/shop/ProductVisual';
import ConfirmDialog from '../../components/dashboard/ConfirmDialog';
import PaginationBar from '../../components/dashboard/PaginationBar';
import StatCard from '../../components/dashboard/StatCard';

const TABS = [
  { id: 'overview', label: 'Revenue & Overview' },
  { id: 'products', label: 'Products & Approvals' },
  { id: 'stock', label: 'Stock Management' },
  { id: 'orders', label: 'Orders' },
  { id: 'sales', label: 'Sales History' },
  { id: 'profile', label: 'Farmer Profile' },
];

const EMPTY_PRODUCT_FORM = {
  productName: '',
  sku: '',
  categoryId: '',
  unit: '1kg',
  price: '',
  initialStock: '20',
  reorderLevel: '10',
  harvestDate: '',
  description: '',
  organicNotes: '',
  imageUrl: '',
};

export default function FarmerDashboardPage() {
  const { refreshProfile } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');

  const [dashboard, setDashboard] = useState(null);
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [stockLogs, setStockLogs] = useState([]);
  const [orders, setOrders] = useState([]);
  const [sales, setSales] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Filters & Pagination
  const [prodSearch, setProdSearch] = useState('');
  const [prodStatusFilter, setProdStatusFilter] = useState('ALL');
  const [prodPage, setProdPage] = useState(1);

  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('ALL');
  const [orderPage, setOrderPage] = useState(1);

  const [salesSearch, setSalesSearch] = useState('');
  const [salesPage, setSalesPage] = useState(1);

  // Farmer profile edit state
  const [profileForm, setProfileForm] = useState({
    farmName: '',
    farmLocation: '',
    certificationNo: '',
    certificationBody: '',
    bio: '',
  });
  const [savingProfile, setSavingProfile] = useState(false);

  // Add / Edit Product Form State
  const [showProductForm, setShowProductForm] = useState(false);
  const [editingProductId, setEditingProductId] = useState(null);
  const [productForm, setProductForm] = useState(EMPTY_PRODUCT_FORM);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [savingProduct, setSavingProduct] = useState(false);

  // Confirmation dialog state
  const [confirmState, setConfirmState] = useState({ open: false });
  const [actionBusy, setActionBusy] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [dashData, catList, prodList, invList, logsList, ordList, salesList] =
        await Promise.all([
          fetchFarmerDashboard(),
          fetchCategories(),
          fetchManagedProducts(),
          fetchInventoryHealth(),
          fetchStockLogs({ limit: 30 }),
          fetchOrders(),
          fetchFarmerSalesHistory(),
        ]);

      setDashboard(dashData);
      setCategories(catList);
      setProducts(prodList);
      setInventory(invList);
      setStockLogs(logsList);
      setOrders(ordList);
      setSales(salesList);

      if (dashData?.profile) {
        setProfileForm({
          farmName: dashData.profile.FARM_NAME || '',
          farmLocation: dashData.profile.FARM_LOCATION || '',
          certificationNo: dashData.profile.CERTIFICATION_NO || '',
          certificationBody: dashData.profile.CERTIFICATION_BODY || '',
          bio: dashData.profile.BIO || '',
        });
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load Farmer Dashboard.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    if (!dashboard?.profile?.FARMER_ID) return;
    setSavingProfile(true);
    setError('');
    setSuccessMsg('');
    try {
      await updateFarmerProfile(dashboard.profile.FARMER_ID, profileForm);
      await refreshProfile();
      await loadAll();
      setSuccessMsg('Farmer profile updated successfully.');
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setSavingProfile(false);
    }
  };

  const handleImageSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    setError('');
    try {
      const res = await uploadProductImage(file);
      setProductForm((prev) => ({ ...prev, imageUrl: res.imageUrl }));
      setSuccessMsg('Product image uploaded.');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Image upload failed.'));
    } finally {
      setUploadingImage(false);
    }
  };

  const openAddProduct = () => {
    setEditingProductId(null);
    setProductForm({
      ...EMPTY_PRODUCT_FORM,
      categoryId: categories[0] ? String(categories[0].CATEGORY_ID) : '',
    });
    setShowProductForm(true);
  };

  const openEditProduct = (prod) => {
    setEditingProductId(prod.PRODUCT_ID);
    setProductForm({
      productName: prod.PRODUCT_NAME || '',
      sku: prod.SKU || '',
      categoryId: String(prod.CATEGORY_ID || ''),
      unit: prod.UNIT || '1kg',
      price: String(prod.PRICE || ''),
      initialStock: String(prod.QUANTITY_AVAILABLE || 0),
      reorderLevel: String(prod.REORDER_LEVEL || 10),
      harvestDate: prod.HARVEST_DATE ? String(prod.HARVEST_DATE).slice(0, 10) : '',
      description: prod.DESCRIPTION || '',
      organicNotes: prod.ORGANIC_NOTES || '',
      imageUrl: prod.IMAGE_URL || '',
    });
    setShowProductForm(true);
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    setSavingProduct(true);
    setError('');
    setSuccessMsg('');
    try {
      if (editingProductId) {
        await updateProduct(editingProductId, {
          categoryId: Number(productForm.categoryId),
          productName: productForm.productName,
          description: productForm.description,
          unit: productForm.unit,
          price: Number(productForm.price),
          organicNotes: productForm.organicNotes,
          imageUrl: productForm.imageUrl,
        });
        setSuccessMsg('Product updated successfully.');
      } else {
        await createProduct({
          categoryId: Number(productForm.categoryId),
          productName: productForm.productName,
          sku: productForm.sku,
          unit: productForm.unit,
          price: Number(productForm.price),
          initialStock: Number(productForm.initialStock || 0),
          reorderLevel: Number(productForm.reorderLevel || 10),
          harvestDate: productForm.harvestDate || undefined,
          description: productForm.description,
          organicNotes: productForm.organicNotes,
          imageUrl: productForm.imageUrl,
        });
        setSuccessMsg('Product submitted for Admin approval.');
      }
      setShowProductForm(false);
      await loadAll();
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setSavingProduct(false);
    }
  };

  const requestDeleteProduct = (prod) => {
    setConfirmState({
      open: true,
      title: 'Delete or Deactivate Product',
      message: `Are you sure you want to remove "${prod.PRODUCT_NAME}"? Products with existing orders will be safely deactivated.`,
      confirmLabel: 'Delete Product',
      confirmVariant: 'danger',
      onConfirm: async () => {
        setActionBusy(true);
        try {
          const res = await deleteProduct(prod.PRODUCT_ID);
          setSuccessMsg(res.message);
          setConfirmState({ open: false });
          await loadAll();
        } catch (err) {
          setError(getApiErrorMessage(err));
        } finally {
          setActionBusy(false);
        }
      },
    });
  };

  const requestRestock = (inv) => {
    setConfirmState({
      open: true,
      title: `Restock ${inv.PRODUCT_NAME}`,
      message: `Current available stock: ${inv.QUANTITY_AVAILABLE}. Enter additional harvested quantity to add:`,
      confirmLabel: 'Add Stock',
      inputLabel: 'Quantity to Add',
      inputPlaceholder: 'e.g. 25',
      inputRequired: true,
      onConfirm: async (qtyVal) => {
        const addQty = Number(qtyVal);
        if (!addQty || addQty <= 0) {
          setError('Please enter a positive restock quantity.');
          return;
        }
        setActionBusy(true);
        try {
          await restockInventory(inv.PRODUCT_ID, {
            addQty,
            notes: 'Restocked from Farmer Dashboard',
          });
          setSuccessMsg(`Added ${addQty} stock to ${inv.PRODUCT_NAME}.`);
          setConfirmState({ open: false });
          await loadAll();
        } catch (err) {
          setError(getApiErrorMessage(err));
        } finally {
          setActionBusy(false);
        }
      },
    });
  };

  const requestOrderAdvance = (ord, nextStatus) => {
    setConfirmState({
      open: true,
      title: `Mark Order ${ord.ORDER_NUMBER} as ${nextStatus}`,
      message: `Confirm updating order ${ord.ORDER_NUMBER} from ${ord.ORDER_STATUS} to ${nextStatus}?`,
      confirmLabel: `Mark ${nextStatus}`,
      onConfirm: async () => {
        setActionBusy(true);
        try {
          await updateOrderStatus(ord.ORDER_ID, {
            status: nextStatus,
            notes: `Marked ${nextStatus} by Farmer`,
          });
          setSuccessMsg(`Order ${ord.ORDER_NUMBER} updated to ${nextStatus}.`);
          setConfirmState({ open: false });
          await loadAll();
        } catch (err) {
          setError(getApiErrorMessage(err));
        } finally {
          setActionBusy(false);
        }
      },
    });
  };

  const filteredProducts = useMemo(() => {
    const q = prodSearch.trim().toLowerCase();
    return products.filter((p) => {
      const matchesQ =
        !q ||
        p.PRODUCT_NAME.toLowerCase().includes(q) ||
        p.SKU.toLowerCase().includes(q);
      const matchesStatus =
        prodStatusFilter === 'ALL' || p.APPROVAL_STATUS === prodStatusFilter;
      return matchesQ && matchesStatus;
    });
  }, [products, prodSearch, prodStatusFilter]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((o) => {
      const matchesQ =
        !q ||
        o.ORDER_NUMBER.toLowerCase().includes(q) ||
        o.CUSTOMER_NAME.toLowerCase().includes(q);
      const matchesStatus =
        orderStatusFilter === 'ALL' || o.ORDER_STATUS === orderStatusFilter;
      return matchesQ && matchesStatus;
    });
  }, [orders, orderSearch, orderStatusFilter]);

  const filteredSales = useMemo(() => {
    const q = salesSearch.trim().toLowerCase();
    return sales.filter(
      (s) =>
        !q ||
        s.PRODUCT_NAME.toLowerCase().includes(q) ||
        s.ORDER_NUMBER.toLowerCase().includes(q)
    );
  }, [sales, salesSearch]);

  const prodPaged = paginateItems(filteredProducts, prodPage, 6);
  const orderPaged = paginateItems(filteredOrders, orderPage, 6);
  const salesPaged = paginateItems(filteredSales, salesPage, 8);

  if (loading) {
    return (
      <section className="section">
        <div className="container">
          <Loader message="Loading Farmer Dashboard from Oracle..." />
        </div>
      </section>
    );
  }

  const profile = dashboard?.profile;
  const stats = dashboard?.stats || {};

  return (
    <section className="section">
      <div className="container">
        <div className="section-header">
          <div>
            <span className="eyebrow">
              <Sprout size={14} /> Farmer Portal
            </span>
            <h1 className="section-title" style={{ marginBottom: '0.2rem' }}>
              {profile?.FARM_NAME || 'Farmer Dashboard'}
            </h1>
            <p className="section-subtitle">
              {profile?.FARM_LOCATION} • Verification:{' '}
              <span className={`badge ${statusBadgeClass(profile?.VERIFICATION_STATUS)}`}>
                {profile?.VERIFICATION_STATUS}
              </span>
            </p>
          </div>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => { setActiveTab('products'); openAddProduct(); }}>
            <Plus size={16} /> Add New Product
          </button>
        </div>

        <AlertBanner type="error" message={error} />
        <AlertBanner type="success" message={successMsg} />

        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1.75rem' }}>
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              className={`btn btn-sm ${activeTab === t.id ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => setActiveTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>

        {activeTab === 'overview' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div className="grid-4">
              <StatCard icon={DollarSign} label="Gross Revenue" value={formatPrice(stats.GROSS_REVENUE)} hint="Excluding cancelled orders" />
              <StatCard icon={Package} label="Total Products" value={stats.TOTAL_PRODUCTS || 0} hint={`${stats.APPROVED_PRODUCTS || 0} approved`} />
              <StatCard icon={CheckCircle2} label="Pending Approval" value={stats.PENDING_PRODUCTS || 0} hint={`${stats.REJECTED_PRODUCTS || 0} rejected`} />
              <StatCard icon={AlertTriangle} label="Low Stock Alerts" value={stats.LOW_STOCK_COUNT || 0} hint={`${stats.TOTAL_ORDERS || 0} orders received`} />
            </div>

            <div className="card card-body">
              <h2 style={{ fontSize: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <BarChart3 size={18} color="#2d6a4f" /> Recent Sales Snapshot
              </h2>
              {sales.length === 0 ? (
                <AlertBanner type="info" message="No product sales recorded yet." />
              ) : (
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
                    <thead>
                      <tr style={{ borderBottom: '2px solid var(--border)', textAlign: 'left' }}>
                        <th style={{ padding: '0.6rem' }}>Order #</th>
                        <th style={{ padding: '0.6rem' }}>Product</th>
                        <th style={{ padding: '0.6rem' }}>Qty</th>
                        <th style={{ padding: '0.6rem' }}>Revenue</th>
                        <th style={{ padding: '0.6rem' }}>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sales.slice(0, 5).map((s) => (
                        <tr key={s.ORDER_ITEM_ID} style={{ borderBottom: '1px solid var(--border)' }}>
                          <td style={{ padding: '0.6rem', fontWeight: 600 }}>{s.ORDER_NUMBER}</td>
                          <td style={{ padding: '0.6rem' }}>{s.PRODUCT_NAME}</td>
                          <td style={{ padding: '0.6rem' }}>{s.QUANTITY} {s.UNIT}</td>
                          <td style={{ padding: '0.6rem', fontWeight: 600 }}>{formatPrice(s.LINE_TOTAL)}</td>
                          <td style={{ padding: '0.6rem' }}>
                            <span className={`badge ${statusBadgeClass(s.ORDER_STATUS)}`}>{s.ORDER_STATUS}</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'products' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            {showProductForm && (
              <form className="card card-body" onSubmit={handleSaveProduct}>
                <h2 style={{ fontSize: '1.3rem', marginBottom: '1rem' }}>
                  {editingProductId ? 'Edit Product' : 'Submit New Organic Product'}
                </h2>

                <div className="grid-3" style={{ gap: '0 1rem' }}>
                  <div className="form-group">
                    <label className="form-label" htmlFor="fp-name">Product Name</label>
                    <input
                      id="fp-name"
                      className="input"
                      required
                      value={productForm.productName}
                      onChange={(e) => setProductForm((p) => ({ ...p, productName: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="fp-sku">SKU</label>
                    <input
                      id="fp-sku"
                      className="input"
                      required
                      disabled={Boolean(editingProductId)}
                      value={productForm.sku}
                      onChange={(e) => setProductForm((p) => ({ ...p, sku: e.target.value }))}
                      placeholder="TZV-VEG-101"
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="fp-cat">Category</label>
                    <select
                      id="fp-cat"
                      className="select"
                      required
                      value={productForm.categoryId}
                      onChange={(e) => setProductForm((p) => ({ ...p, categoryId: e.target.value }))}
                    >
                      {categories.map((c) => (
                        <option key={c.CATEGORY_ID} value={c.CATEGORY_ID}>
                          {c.CATEGORY_NAME}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid-4" style={{ gap: '0 1rem' }}>
                  <div className="form-group">
                    <label className="form-label" htmlFor="fp-price">Price (৳)</label>
                    <input
                      id="fp-price"
                      type="number"
                      step="0.01"
                      min="0.01"
                      className="input"
                      required
                      value={productForm.price}
                      onChange={(e) => setProductForm((p) => ({ ...p, price: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="fp-unit">Unit</label>
                    <input
                      id="fp-unit"
                      className="input"
                      required
                      value={productForm.unit}
                      onChange={(e) => setProductForm((p) => ({ ...p, unit: e.target.value }))}
                      placeholder="1kg, 500g, bunch"
                    />
                  </div>
                  {!editingProductId && (
                    <>
                      <div className="form-group">
                        <label className="form-label" htmlFor="fp-stock">Initial Stock</label>
                        <input
                          id="fp-stock"
                          type="number"
                          min="0"
                          className="input"
                          value={productForm.initialStock}
                          onChange={(e) => setProductForm((p) => ({ ...p, initialStock: e.target.value }))}
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label" htmlFor="fp-harvest">Harvest Date</label>
                        <input
                          id="fp-harvest"
                          type="date"
                          className="input"
                          value={productForm.harvestDate}
                          onChange={(e) => setProductForm((p) => ({ ...p, harvestDate: e.target.value }))}
                        />
                      </div>
                    </>
                  )}
                </div>

                <div className="grid-2" style={{ gap: '0 1rem' }}>
                  <div className="form-group">
                    <label className="form-label" htmlFor="fp-desc">Description</label>
                    <textarea
                      id="fp-desc"
                      className="textarea"
                      rows={2}
                      value={productForm.description}
                      onChange={(e) => setProductForm((p) => ({ ...p, description: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="fp-notes">Organic Certification Notes</label>
                    <textarea
                      id="fp-notes"
                      className="textarea"
                      rows={2}
                      value={productForm.organicNotes}
                      onChange={(e) => setProductForm((p) => ({ ...p, organicNotes: e.target.value }))}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="fp-img-upload">Product Image Upload (JPEG, PNG, WebP)</label>
                  <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
                    <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>
                      <Upload size={15} />
                      <span>{uploadingImage ? 'Uploading...' : 'Choose Image File'}</span>
                      <input
                        id="fp-img-upload"
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        hidden
                        onChange={handleImageSelect}
                      />
                    </label>
                    <input
                      className="input"
                      style={{ flex: 1, minWidth: 200 }}
                      value={productForm.imageUrl}
                      onChange={(e) => setProductForm((p) => ({ ...p, imageUrl: e.target.value }))}
                      placeholder="/uploads/products/... or https://..."
                    />
                    {productForm.imageUrl && (
                      <div style={{ width: 64, height: 48, borderRadius: 8, overflow: 'hidden', border: '1px solid var(--border)' }}>
                        <ProductVisual imageUrl={productForm.imageUrl} altText="Preview" height={48} />
                      </div>
                    )}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '0.75rem' }}>
                  <button type="submit" className="btn btn-primary btn-sm" disabled={savingProduct || uploadingImage}>
                    {savingProduct ? 'Saving...' : editingProductId ? 'Update Product' : 'Submit Product'}
                  </button>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowProductForm(false)}>
                    Cancel
                  </button>
                </div>
              </form>
            )}

            <div className="card card-body">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
                <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', flex: 1 }}>
                  <input
                    className="input"
                    style={{ maxWidth: 260 }}
                    placeholder="Search product or SKU..."
                    value={prodSearch}
                    onChange={(e) => { setProdSearch(e.target.value); setProdPage(1); }}
                  />
                  <select
                    className="select"
                    style={{ maxWidth: 190 }}
                    value={prodStatusFilter}
                    onChange={(e) => { setProdStatusFilter(e.target.value); setProdPage(1); }}
                  >
                    <option value="ALL">All Approval Statuses</option>
                    <option value="APPROVED">APPROVED</option>
                    <option value="PENDING">PENDING</option>
                    <option value="REJECTED">REJECTED</option>
                  </select>
                </div>
                <button type="button" className="btn btn-primary btn-sm" onClick={openAddProduct}>
                  <Plus size={15} /> Add Product
                </button>
              </div>

              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '2px solid var(--border)', textAlign: 'left' }}>
                      <th style={{ padding: '0.6rem' }}>Product</th>
                      <th style={{ padding: '0.6rem' }}>Price</th>
                      <th style={{ padding: '0.6rem' }}>Stock</th>
                      <th style={{ padding: '0.6rem' }}>Approval</th>
                      <th style={{ padding: '0.6rem' }}>Active</th>
                      <th style={{ padding: '0.6rem' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {prodPaged.pagedItems.map((p) => (
                      <tr key={p.PRODUCT_ID} style={{ borderBottom: '1px solid var(--border)' }}>
                        <td style={{ padding: '0.6rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                            <div style={{ width: 46, borderRadius: 8, overflow: 'hidden', flexShrink: 0 }}>
                              <ProductVisual imageUrl={p.IMAGE_URL} altText={p.PRODUCT_NAME} height={42} />
                            </div>
                            <div>
                              <strong>{p.PRODUCT_NAME}</strong>
                              <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                                {p.SKU} • {p.CATEGORY_NAME}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td style={{ padding: '0.6rem' }}>{formatPrice(p.PRICE)} / {p.UNIT}</td>
                        <td style={{ padding: '0.6rem' }}>{p.QUANTITY_AVAILABLE}</td>
                        <td style={{ padding: '0.6rem' }}>
                          <span className={`badge ${statusBadgeClass(p.APPROVAL_STATUS)}`}>{p.APPROVAL_STATUS}</span>
                          {p.REJECTION_REASON && (
                            <div style={{ fontSize: '0.76rem', color: 'var(--red-600)' }}>{p.REJECTION_REASON}</div>
                          )}
                        </td>
                        <td style={{ padding: '0.6rem' }}>{p.IS_ACTIVE === 1 ? 'Yes' : 'Inactive'}</td>
                        <td style={{ padding: '0.6rem' }}>
                          <div style={{ display: 'flex', gap: '0.4rem' }}>
                            <button type="button" className="btn btn-outline btn-sm" onClick={() => openEditProduct(p)}>
                              <Edit3 size={14} /> Edit
                            </button>
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              style={{ color: 'var(--red-600)' }}
                              onClick={() => requestDeleteProduct(p)}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <PaginationBar
                currentPage={prodPaged.page}
                totalItems={filteredProducts.length}
                pageSize={6}
                onPageChange={setProdPage}
              />
            </div>
          </div>
        )}

        {activeTab === 'stock' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div className="card card-body">
              <h2 style={{ fontSize: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Boxes size={18} color="#2d6a4f" /> Live Product Stock & Restock
              </h2>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '2px solid var(--border)', textAlign: 'left' }}>
                      <th style={{ padding: '0.6rem' }}>SKU</th>
                      <th style={{ padding: '0.6rem' }}>Product</th>
                      <th style={{ padding: '0.6rem' }}>Available</th>
                      <th style={{ padding: '0.6rem' }}>Reorder Level</th>
                      <th style={{ padding: '0.6rem' }}>Status</th>
                      <th style={{ padding: '0.6rem' }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {inventory.map((inv) => (
                      <tr key={inv.PRODUCT_ID} style={{ borderBottom: '1px solid var(--border)' }}>
                        <td style={{ padding: '0.6rem' }}>{inv.SKU}</td>
                        <td style={{ padding: '0.6rem', fontWeight: 600 }}>{inv.PRODUCT_NAME}</td>
                        <td style={{ padding: '0.6rem' }}>{inv.QUANTITY_AVAILABLE}</td>
                        <td style={{ padding: '0.6rem' }}>{inv.REORDER_LEVEL}</td>
                        <td style={{ padding: '0.6rem' }}>
                          <span className={`badge ${statusBadgeClass(inv.STOCK_STATUS)}`}>{inv.STOCK_STATUS}</span>
                        </td>
                        <td style={{ padding: '0.6rem' }}>
                          <button type="button" className="btn btn-primary btn-sm" onClick={() => requestRestock(inv)}>
                            + Restock
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="card card-body">
              <h3 style={{ fontSize: '1.15rem' }}>Recent Stock Audit Logs</h3>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.86rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '2px solid var(--border)', textAlign: 'left' }}>
                      <th style={{ padding: '0.55rem' }}>Date</th>
                      <th style={{ padding: '0.55rem' }}>Product</th>
                      <th style={{ padding: '0.55rem' }}>Type</th>
                      <th style={{ padding: '0.55rem' }}>Delta</th>
                      <th style={{ padding: '0.55rem' }}>New Qty</th>
                      <th style={{ padding: '0.55rem' }}>Notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stockLogs.map((log) => (
                      <tr key={log.LOG_ID} style={{ borderBottom: '1px solid var(--border)' }}>
                        <td style={{ padding: '0.55rem' }}>{formatDate(log.CREATED_AT)}</td>
                        <td style={{ padding: '0.55rem' }}>{log.PRODUCT_NAME}</td>
                        <td style={{ padding: '0.55rem' }}>{log.CHANGE_TYPE}</td>
                        <td style={{ padding: '0.55rem', fontWeight: 600 }}>{log.QUANTITY_DELTA}</td>
                        <td style={{ padding: '0.55rem' }}>{log.NEW_QTY}</td>
                        <td style={{ padding: '0.55rem' }}>{log.NOTES}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'orders' && (
          <div className="card card-body">
            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
              <input
                className="input"
                style={{ maxWidth: 260 }}
                placeholder="Search order # or customer..."
                value={orderSearch}
                onChange={(e) => { setOrderSearch(e.target.value); setOrderPage(1); }}
              />
              <select
                className="select"
                style={{ maxWidth: 190 }}
                value={orderStatusFilter}
                onChange={(e) => { setOrderStatusFilter(e.target.value); setOrderPage(1); }}
              >
                <option value="ALL">All Statuses</option>
                {['PLACED', 'CONFIRMED', 'PACKED', 'SHIPPED', 'DELIVERED', 'CANCELLED'].map((st) => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid var(--border)', textAlign: 'left' }}>
                    <th style={{ padding: '0.6rem' }}>Order #</th>
                    <th style={{ padding: '0.6rem' }}>Customer</th>
                    <th style={{ padding: '0.6rem' }}>Date</th>
                    <th style={{ padding: '0.6rem' }}>Total</th>
                    <th style={{ padding: '0.6rem' }}>Status</th>
                    <th style={{ padding: '0.6rem' }}>Preparation Action</th>
                  </tr>
                </thead>
                <tbody>
                  {orderPaged.pagedItems.map((ord) => (
                    <tr key={ord.ORDER_ID} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td style={{ padding: '0.6rem', fontWeight: 600 }}>{ord.ORDER_NUMBER}</td>
                      <td style={{ padding: '0.6rem' }}>{ord.CUSTOMER_NAME}</td>
                      <td style={{ padding: '0.6rem' }}>{formatDate(ord.CREATED_AT)}</td>
                      <td style={{ padding: '0.6rem' }}>{formatPrice(ord.TOTAL_AMOUNT)}</td>
                      <td style={{ padding: '0.6rem' }}>
                        <span className={`badge ${statusBadgeClass(ord.ORDER_STATUS)}`}>{ord.ORDER_STATUS}</span>
                      </td>
                      <td style={{ padding: '0.6rem' }}>
                        <div style={{ display: 'flex', gap: '0.4rem' }}>
                          {ord.ORDER_STATUS === 'PLACED' && (
                            <button type="button" className="btn btn-outline btn-sm" onClick={() => requestOrderAdvance(ord, 'CONFIRMED')}>
                              Confirm
                            </button>
                          )}
                          {(ord.ORDER_STATUS === 'PLACED' || ord.ORDER_STATUS === 'CONFIRMED') && (
                            <button type="button" className="btn btn-primary btn-sm" onClick={() => requestOrderAdvance(ord, 'PACKED')}>
                              Mark Packed
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <PaginationBar
              currentPage={orderPaged.page}
              totalItems={filteredOrders.length}
              pageSize={6}
              onPageChange={setOrderPage}
            />
          </div>
        )}

        {activeTab === 'sales' && (
          <div className="card card-body">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
              <h2 style={{ fontSize: '1.25rem', margin: 0 }}>Itemized Sales History</h2>
              <input
                className="input"
                style={{ maxWidth: 260 }}
                placeholder="Search order # or product..."
                value={salesSearch}
                onChange={(e) => { setSalesSearch(e.target.value); setSalesPage(1); }}
              />
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid var(--border)', textAlign: 'left' }}>
                    <th style={{ padding: '0.6rem' }}>Date</th>
                    <th style={{ padding: '0.6rem' }}>Order #</th>
                    <th style={{ padding: '0.6rem' }}>Product</th>
                    <th style={{ padding: '0.6rem' }}>Qty</th>
                    <th style={{ padding: '0.6rem' }}>Unit Price</th>
                    <th style={{ padding: '0.6rem' }}>Line Revenue</th>
                    <th style={{ padding: '0.6rem' }}>Order Status</th>
                  </tr>
                </thead>
                <tbody>
                  {salesPaged.pagedItems.map((s) => (
                    <tr key={s.ORDER_ITEM_ID} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td style={{ padding: '0.6rem' }}>{formatDate(s.ORDER_DATE)}</td>
                      <td style={{ padding: '0.6rem', fontWeight: 600 }}>{s.ORDER_NUMBER}</td>
                      <td style={{ padding: '0.6rem' }}>{s.PRODUCT_NAME}</td>
                      <td style={{ padding: '0.6rem' }}>{s.QUANTITY} {s.UNIT}</td>
                      <td style={{ padding: '0.6rem' }}>{formatPrice(s.UNIT_PRICE)}</td>
                      <td style={{ padding: '0.6rem', fontWeight: 600 }}>{formatPrice(s.LINE_TOTAL)}</td>
                      <td style={{ padding: '0.6rem' }}>
                        <span className={`badge ${statusBadgeClass(s.ORDER_STATUS)}`}>{s.ORDER_STATUS}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <PaginationBar
              currentPage={salesPaged.page}
              totalItems={filteredSales.length}
              pageSize={8}
              onPageChange={setSalesPage}
            />
          </div>
        )}

        {activeTab === 'profile' && (
          <form className="card card-body" style={{ maxWidth: 680 }} onSubmit={handleProfileSave}>
            <h2 style={{ fontSize: '1.3rem', marginBottom: '1rem' }}>Farm Profile Settings</h2>
            <div className="grid-2" style={{ gap: '0 1rem' }}>
              <div className="form-group">
                <label className="form-label" htmlFor="fp-farm-name">Farm Name</label>
                <input
                  id="fp-farm-name"
                  className="input"
                  required
                  value={profileForm.farmName}
                  onChange={(e) => setProfileForm((p) => ({ ...p, farmName: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="fp-farm-loc">Farm Location</label>
                <input
                  id="fp-farm-loc"
                  className="input"
                  required
                  value={profileForm.farmLocation}
                  onChange={(e) => setProfileForm((p) => ({ ...p, farmLocation: e.target.value }))}
                />
              </div>
            </div>

            <div className="grid-2" style={{ gap: '0 1rem' }}>
              <div className="form-group">
                <label className="form-label" htmlFor="fp-cert-no">Certification Number</label>
                <input
                  id="fp-cert-no"
                  className="input"
                  value={profileForm.certificationNo}
                  onChange={(e) => setProfileForm((p) => ({ ...p, certificationNo: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="fp-cert-body">Certification Body</label>
                <input
                  id="fp-cert-body"
                  className="input"
                  value={profileForm.certificationBody}
                  onChange={(e) => setProfileForm((p) => ({ ...p, certificationBody: e.target.value }))}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="fp-bio">Farm Bio</label>
              <textarea
                id="fp-bio"
                className="textarea"
                rows={3}
                value={profileForm.bio}
                onChange={(e) => setProfileForm((p) => ({ ...p, bio: e.target.value }))}
              />
            </div>

            <button type="submit" className="btn btn-primary btn-sm" disabled={savingProfile}>
              {savingProfile ? 'Saving...' : 'Save Farm Profile'}
            </button>
          </form>
        )}

        <ConfirmDialog
          {...confirmState}
          loading={actionBusy}
          onCancel={() => setConfirmState({ open: false })}
        />
      </div>
    </section>
  );
}
