import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  BarChart3,
  Boxes,
  CheckCircle2,
  CreditCard,
  DollarSign,
  FolderTree,
  MessageSquareWarning,
  Package,
  ShieldCheck,
  Sprout,
  Truck,
  Users,
} from 'lucide-react';
import { cancelOrder, fetchOrders } from '../../services/customerService';
import {
  createCategory,
  decideFarmerApproval,
  decideProductApproval,
  fetchAdminDashboard,
  fetchAdminDeliveries,
  fetchAllCategories,
  fetchAllFarmers,
  fetchAllPayments,
  fetchAllUsers,
  fetchComplaints,
  fetchInventoryHealth,
  fetchManagedProducts,
  restockInventory,
  updateAdminDelivery,
  updateCategory,
  updateComplaintStatus,
  updateOrderStatus,
  updatePaymentStatus,
  updateUserStatus,
} from '../../services/dashboardService';
import { getApiErrorMessage } from '../../services/apiClient';
import { formatDate, formatPrice } from '../../utils/formatters';
import { paginateItems, statusBadgeClass } from '../../utils/tableUtils';
import AlertBanner from '../../components/common/AlertBanner';
import Loader from '../../components/common/Loader';
import ConfirmDialog from '../../components/dashboard/ConfirmDialog';
import PaginationBar from '../../components/dashboard/PaginationBar';
import StatCard from '../../components/dashboard/StatCard';

const ADMIN_TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'customers', label: 'Customers & Users' },
  { id: 'farmers', label: 'Farmer Approvals' },
  { id: 'products', label: 'Product Approvals' },
  { id: 'categories', label: 'Categories' },
  { id: 'orders', label: 'Orders' },
  { id: 'inventory', label: 'Inventory' },
  { id: 'payments', label: 'Payments' },
  { id: 'deliveries', label: 'Deliveries' },
  { id: 'complaints', label: 'Complaints' },
];

export default function AdminDashboardPage() {
  const [activeTab, setActiveTab] = useState('overview');

  const [stats, setStats] = useState({});
  const [users, setUsers] = useState([]);
  const [farmers, setFarmers] = useState([]);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [orders, setOrders] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [payments, setPayments] = useState([]);
  const [deliveries, setDeliveries] = useState([]);
  const [complaints, setComplaints] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Shared search/filter/page state
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);

  // Category Form State
  const [catForm, setCatForm] = useState({ categoryName: '', slug: '', description: '' });
  const [editingCatId, setEditingCatId] = useState(null);
  const [savingCat, setSavingCat] = useState(false);

  // Confirmation Dialog
  const [confirmState, setConfirmState] = useState({ open: false });
  const [actionBusy, setActionBusy] = useState(false);

  const switchTab = (tabId) => {
    setActiveTab(tabId);
    setSearch('');
    setStatusFilter('ALL');
    setPage(1);
  };

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [
        dashStats,
        userList,
        farmerList,
        productList,
        catList,
        orderList,
        invList,
        payList,
        delList,
        compList,
      ] = await Promise.all([
        fetchAdminDashboard(),
        fetchAllUsers(),
        fetchAllFarmers(),
        fetchManagedProducts(),
        fetchAllCategories(),
        fetchOrders(),
        fetchInventoryHealth(),
        fetchAllPayments(),
        fetchAdminDeliveries(),
        fetchComplaints(),
      ]);

      setStats(dashStats || {});
      setUsers(userList);
      setFarmers(farmerList);
      setProducts(productList);
      setCategories(catList);
      setOrders(orderList);
      setInventory(invList);
      setPayments(payList);
      setDeliveries(delList);
      setComplaints(compList);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load Admin Dashboard data.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const runConfirmedAction = (config) => {
    setConfirmState({ open: true, ...config });
  };

  const handleUserStatus = (u, nextStatus) => {
    runConfirmedAction({
      title: `${nextStatus === 'SUSPENDED' ? 'Suspend' : 'Activate'} User`,
      message: `Confirm setting ${u.FULL_NAME} (${u.EMAIL}) to ${nextStatus}?`,
      confirmLabel: `Set ${nextStatus}`,
      confirmVariant: nextStatus === 'SUSPENDED' ? 'danger' : 'primary',
      onConfirm: async () => {
        setActionBusy(true);
        try {
          await updateUserStatus(u.USER_ID, nextStatus);
          setSuccessMsg(`User ${u.FULL_NAME} updated to ${nextStatus}.`);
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

  const handleFarmerDecision = (f, decision) => {
    runConfirmedAction({
      title: `${decision === 'APPROVED' ? 'Approve' : 'Reject'} Farmer`,
      message: `Confirm marking farm "${f.FARM_NAME}" as ${decision}?`,
      confirmLabel: decision,
      confirmVariant: decision === 'REJECTED' ? 'danger' : 'primary',
      onConfirm: async () => {
        setActionBusy(true);
        try {
          await decideFarmerApproval(f.FARMER_ID, decision);
          setSuccessMsg(`Farmer "${f.FARM_NAME}" marked ${decision}.`);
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

  const handleProductDecision = (p, decision) => {
    runConfirmedAction({
      title: `${decision === 'APPROVED' ? 'Approve' : 'Reject'} Product`,
      message: `Confirm marking "${p.PRODUCT_NAME}" as ${decision}?`,
      confirmLabel: decision,
      confirmVariant: decision === 'REJECTED' ? 'danger' : 'primary',
      inputLabel: decision === 'REJECTED' ? 'Rejection Reason' : '',
      inputPlaceholder: 'Reason for rejection...',
      inputRequired: decision === 'REJECTED',
      onConfirm: async (reason) => {
        setActionBusy(true);
        try {
          await decideProductApproval(p.PRODUCT_ID, {
            status: decision,
            rejectionReason: reason || undefined,
          });
          setSuccessMsg(`Product "${p.PRODUCT_NAME}" marked ${decision}.`);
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

  const handleSaveCategory = async (e) => {
    e.preventDefault();
    setSavingCat(true);
    setError('');
    setSuccessMsg('');
    try {
      if (editingCatId) {
        await updateCategory(editingCatId, catForm);
        setSuccessMsg('Category updated.');
      } else {
        await createCategory(catForm);
        setSuccessMsg('Category created.');
      }
      setCatForm({ categoryName: '', slug: '', description: '' });
      setEditingCatId(null);
      await loadAll();
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setSavingCat(false);
    }
  };

  const handleToggleCategory = (cat) => {
    const nextActive = cat.IS_ACTIVE === 1 ? 0 : 1;
    runConfirmedAction({
      title: `${nextActive ? 'Activate' : 'Deactivate'} Category`,
      message: `Confirm ${nextActive ? 'activating' : 'deactivating'} "${cat.CATEGORY_NAME}"?`,
      confirmLabel: nextActive ? 'Activate' : 'Deactivate',
      confirmVariant: nextActive ? 'primary' : 'danger',
      onConfirm: async () => {
        setActionBusy(true);
        try {
          await updateCategory(cat.CATEGORY_ID, { isActive: nextActive });
          setSuccessMsg(`Category "${cat.CATEGORY_NAME}" updated.`);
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

  const handleOrderTransition = (ord, nextStatus) => {
    runConfirmedAction({
      title: `Update Order ${ord.ORDER_NUMBER}`,
      message: `Move order ${ord.ORDER_NUMBER} to ${nextStatus}?`,
      confirmLabel: `Set ${nextStatus}`,
      onConfirm: async () => {
        setActionBusy(true);
        try {
          if (nextStatus === 'CANCELLED') {
            await cancelOrder(ord.ORDER_ID, 'Cancelled by Admin');
          } else {
            await updateOrderStatus(ord.ORDER_ID, {
              status: nextStatus,
              notes: `Updated to ${nextStatus} by Admin`,
            });
          }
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

  const handleAdminRestock = (inv) => {
    runConfirmedAction({
      title: `Restock ${inv.PRODUCT_NAME}`,
      message: `Current quantity: ${inv.QUANTITY_AVAILABLE}. Enter quantity to add:`,
      confirmLabel: 'Restock',
      inputLabel: 'Add Quantity',
      inputPlaceholder: 'e.g. 20',
      inputRequired: true,
      onConfirm: async (val) => {
        const addQty = Number(val);
        if (!addQty || addQty <= 0) {
          setError('Enter a valid positive quantity.');
          return;
        }
        setActionBusy(true);
        try {
          await restockInventory(inv.PRODUCT_ID, { addQty, notes: 'Restocked by Admin' });
          setSuccessMsg(`Restocked ${inv.PRODUCT_NAME} by ${addQty}.`);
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

  const handlePaymentUpdate = (pay, nextStatus) => {
    runConfirmedAction({
      title: `Update Payment for ${pay.ORDER_NUMBER}`,
      message: `Change payment status from ${pay.PAYMENT_STATUS} to ${nextStatus}?`,
      confirmLabel: `Mark ${nextStatus}`,
      confirmVariant: nextStatus === 'FAILED' || nextStatus === 'REFUNDED' ? 'danger' : 'primary',
      onConfirm: async () => {
        setActionBusy(true);
        try {
          await updatePaymentStatus(pay.ORDER_ID, { paymentStatus: nextStatus });
          setSuccessMsg(`Payment for ${pay.ORDER_NUMBER} marked ${nextStatus}.`);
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

  const handleCourierUpdate = (del) => {
    runConfirmedAction({
      title: `Update Courier for ${del.ORDER_NUMBER}`,
      message: `Current courier: ${del.COURIER_NAME}. Enter updated courier or dispatch note:`,
      confirmLabel: 'Save Courier',
      inputLabel: 'Courier Name',
      inputPlaceholder: del.COURIER_NAME || 'Tazivo Green Express',
      inputRequired: true,
      onConfirm: async (courierName) => {
        setActionBusy(true);
        try {
          await updateAdminDelivery(del.ORDER_ID, { courierName });
          setSuccessMsg(`Courier updated for ${del.ORDER_NUMBER}.`);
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

  const handleComplaintUpdate = (comp, nextStatus) => {
    runConfirmedAction({
      title: `Update Complaint #${comp.COMPLAINT_ID}`,
      message: `Subject: "${comp.SUBJECT}". Mark status as ${nextStatus}?`,
      confirmLabel: `Set ${nextStatus}`,
      inputLabel: 'Admin Response',
      inputPlaceholder: 'Enter resolution message for customer...',
      inputRequired: nextStatus === 'RESOLVED' || nextStatus === 'CLOSED',
      onConfirm: async (adminResponse) => {
        setActionBusy(true);
        try {
          await updateComplaintStatus(comp.COMPLAINT_ID, {
            status: nextStatus,
            adminResponse: adminResponse || undefined,
          });
          setSuccessMsg(`Complaint #${comp.COMPLAINT_ID} updated to ${nextStatus}.`);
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

  const q = search.trim().toLowerCase();

  const filteredUsers = useMemo(
    () =>
      users.filter((u) => {
        const matchQ =
          !q || u.FULL_NAME.toLowerCase().includes(q) || u.EMAIL.toLowerCase().includes(q);
        const matchF =
          statusFilter === 'ALL' || u.ROLE_NAME === statusFilter || u.STATUS === statusFilter;
        return matchQ && matchF;
      }),
    [users, q, statusFilter]
  );

  const filteredFarmers = useMemo(
    () =>
      farmers.filter((f) => {
        const matchQ =
          !q ||
          f.FARM_NAME.toLowerCase().includes(q) ||
          f.OWNER_NAME.toLowerCase().includes(q);
        const matchF = statusFilter === 'ALL' || f.VERIFICATION_STATUS === statusFilter;
        return matchQ && matchF;
      }),
    [farmers, q, statusFilter]
  );

  const filteredProducts = useMemo(
    () =>
      products.filter((p) => {
        const matchQ =
          !q ||
          p.PRODUCT_NAME.toLowerCase().includes(q) ||
          p.FARM_NAME.toLowerCase().includes(q) ||
          p.SKU.toLowerCase().includes(q);
        const matchF = statusFilter === 'ALL' || p.APPROVAL_STATUS === statusFilter;
        return matchQ && matchF;
      }),
    [products, q, statusFilter]
  );

  const filteredOrders = useMemo(
    () =>
      orders.filter((o) => {
        const matchQ =
          !q ||
          o.ORDER_NUMBER.toLowerCase().includes(q) ||
          o.CUSTOMER_NAME.toLowerCase().includes(q);
        const matchF = statusFilter === 'ALL' || o.ORDER_STATUS === statusFilter;
        return matchQ && matchF;
      }),
    [orders, q, statusFilter]
  );

  const filteredInventory = useMemo(
    () =>
      inventory.filter((i) => {
        const matchQ =
          !q ||
          i.PRODUCT_NAME.toLowerCase().includes(q) ||
          i.SKU.toLowerCase().includes(q);
        const matchF = statusFilter === 'ALL' || i.STOCK_STATUS === statusFilter;
        return matchQ && matchF;
      }),
    [inventory, q, statusFilter]
  );

  const filteredPayments = useMemo(
    () =>
      payments.filter((p) => {
        const matchQ =
          !q ||
          p.ORDER_NUMBER.toLowerCase().includes(q) ||
          p.CUSTOMER_NAME.toLowerCase().includes(q);
        const matchF = statusFilter === 'ALL' || p.PAYMENT_STATUS === statusFilter;
        return matchQ && matchF;
      }),
    [payments, q, statusFilter]
  );

  const filteredDeliveries = useMemo(
    () =>
      deliveries.filter((d) => {
        const matchQ =
          !q ||
          d.ORDER_NUMBER.toLowerCase().includes(q) ||
          d.TRACKING_CODE.toLowerCase().includes(q) ||
          d.CUSTOMER_NAME.toLowerCase().includes(q);
        const matchF = statusFilter === 'ALL' || d.DELIVERY_STATUS === statusFilter;
        return matchQ && matchF;
      }),
    [deliveries, q, statusFilter]
  );

  const filteredComplaints = useMemo(
    () =>
      complaints.filter((c) => {
        const matchQ =
          !q ||
          c.SUBJECT.toLowerCase().includes(q) ||
          c.REPORTER_NAME.toLowerCase().includes(q);
        const matchF = statusFilter === 'ALL' || c.STATUS === statusFilter;
        return matchQ && matchF;
      }),
    [complaints, q, statusFilter]
  );

  if (loading) {
    return (
      <section className="section">
        <div className="container">
          <Loader message="Loading Admin Console from Oracle..." />
        </div>
      </section>
    );
  }

  return (
    <section className="section">
      <div className="container">
        <div className="section-header">
          <div>
            <span className="eyebrow">
              <ShieldCheck size={14} /> Platform Administration
            </span>
            <h1 className="section-title" style={{ marginBottom: '0.2rem' }}>
              Tazivo Organic Admin Console
            </h1>
            <p className="section-subtitle">
              Real-time governance over users, farms, catalog approvals, orders, inventory, payments, deliveries, and complaints
            </p>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <Link to="/admin/analytics" className="btn btn-primary btn-sm">
              <BarChart3 size={15} /> Oracle Analytics
            </Link>
            <button type="button" className="btn btn-outline btn-sm" onClick={loadAll}>
              Refresh Data
            </button>
          </div>
        </div>

        <AlertBanner type="error" message={error} />
        <AlertBanner type="success" message={successMsg} />

        <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', marginBottom: '1.75rem' }}>
          {ADMIN_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`btn btn-sm ${activeTab === tab.id ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => switchTab(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {activeTab === 'overview' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div className="grid-4">
              <StatCard icon={DollarSign} label="Gross Revenue" value={formatPrice(stats.GROSS_REVENUE)} hint={`${stats.TOTAL_ORDERS || 0} total orders`} />
              <StatCard icon={Users} label="Users & Customers" value={stats.TOTAL_USERS || 0} hint={`${stats.TOTAL_CUSTOMERS || 0} registered customers`} />
              <StatCard icon={Sprout} label="Pending Farmers" value={stats.PENDING_FARMERS || 0} hint="Awaiting verification" />
              <StatCard icon={Package} label="Pending Products" value={stats.PENDING_PRODUCTS || 0} hint="Awaiting quality approval" />
            </div>
            <div className="grid-4">
              <StatCard icon={AlertTriangle} label="Low Stock Alerts" value={stats.LOW_STOCK_ALERTS || 0} hint="From VW_INVENTORY_HEALTH" />
              <StatCard icon={MessageSquareWarning} label="Open Complaints" value={stats.OPEN_COMPLAINTS || 0} hint="OPEN or IN_REVIEW" />
              <StatCard icon={FolderTree} label="Categories" value={categories.length} hint="Master organic categories" />
              <StatCard icon={Truck} label="Active Deliveries" value={deliveries.filter((d) => d.DELIVERY_STATUS !== 'DELIVERED' && d.DELIVERY_STATUS !== 'CANCELLED').length} hint="In progress" />
            </div>
          </div>
        )}

        {activeTab === 'customers' && (() => {
          const paged = paginateItems(filteredUsers, page, 8);
          return (
            <div className="card card-body">
              <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
                <input
                  className="input"
                  style={{ maxWidth: 280 }}
                  placeholder="Search name or email..."
                  value={search}
                  onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                />
                <select
                  className="select"
                  style={{ maxWidth: 190 }}
                  value={statusFilter}
                  onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
                >
                  <option value="ALL">All Roles & Statuses</option>
                  <option value="CUSTOMER">Role: CUSTOMER</option>
                  <option value="FARMER">Role: FARMER</option>
                  <option value="ADMIN">Role: ADMIN</option>
                  <option value="ACTIVE">Status: ACTIVE</option>
                  <option value="SUSPENDED">Status: SUSPENDED</option>
                </select>
              </div>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '2px solid var(--border)', textAlign: 'left' }}>
                      <th style={{ padding: '0.6rem' }}>Name</th>
                      <th style={{ padding: '0.6rem' }}>Email</th>
                      <th style={{ padding: '0.6rem' }}>Role</th>
                      <th style={{ padding: '0.6rem' }}>Status</th>
                      <th style={{ padding: '0.6rem' }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paged.pagedItems.map((u) => (
                      <tr key={u.USER_ID} style={{ borderBottom: '1px solid var(--border)' }}>
                        <td style={{ padding: '0.6rem', fontWeight: 600 }}>{u.FULL_NAME}</td>
                        <td style={{ padding: '0.6rem' }}>{u.EMAIL}</td>
                        <td style={{ padding: '0.6rem' }}>{u.ROLE_NAME}</td>
                        <td style={{ padding: '0.6rem' }}>
                          <span className={`badge ${statusBadgeClass(u.STATUS)}`}>{u.STATUS}</span>
                        </td>
                        <td style={{ padding: '0.6rem' }}>
                          {u.ROLE_NAME !== 'ADMIN' && (
                            u.STATUS === 'SUSPENDED' ? (
                              <button type="button" className="btn btn-primary btn-sm" onClick={() => handleUserStatus(u, 'ACTIVE')}>
                                Activate
                              </button>
                            ) : (
                              <button type="button" className="btn btn-outline btn-sm" style={{ color: 'var(--red-600)' }} onClick={() => handleUserStatus(u, 'SUSPENDED')}>
                                Suspend
                              </button>
                            )
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <PaginationBar currentPage={paged.page} totalItems={filteredUsers.length} pageSize={8} onPageChange={setPage} />
            </div>
          );
        })()}

        {activeTab === 'farmers' && (() => {
          const paged = paginateItems(filteredFarmers, page, 8);
          return (
            <div className="card card-body">
              <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
                <input className="input" style={{ maxWidth: 280 }} placeholder="Search farm or owner..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
                <select className="select" style={{ maxWidth: 190 }} value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
                  <option value="ALL">All Statuses</option>
                  <option value="PENDING">PENDING</option>
                  <option value="APPROVED">APPROVED</option>
                  <option value="REJECTED">REJECTED</option>
                </select>
              </div>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '2px solid var(--border)', textAlign: 'left' }}>
                      <th style={{ padding: '0.6rem' }}>Farm</th>
                      <th style={{ padding: '0.6rem' }}>Owner</th>
                      <th style={{ padding: '0.6rem' }}>Location</th>
                      <th style={{ padding: '0.6rem' }}>Certification</th>
                      <th style={{ padding: '0.6rem' }}>Status</th>
                      <th style={{ padding: '0.6rem' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paged.pagedItems.map((f) => (
                      <tr key={f.FARMER_ID} style={{ borderBottom: '1px solid var(--border)' }}>
                        <td style={{ padding: '0.6rem', fontWeight: 600 }}>{f.FARM_NAME}</td>
                        <td style={{ padding: '0.6rem' }}>{f.OWNER_NAME}</td>
                        <td style={{ padding: '0.6rem' }}>{f.FARM_LOCATION}</td>
                        <td style={{ padding: '0.6rem' }}>{f.CERTIFICATION_NO || '—'}</td>
                        <td style={{ padding: '0.6rem' }}>
                          <span className={`badge ${statusBadgeClass(f.VERIFICATION_STATUS)}`}>{f.VERIFICATION_STATUS}</span>
                        </td>
                        <td style={{ padding: '0.6rem' }}>
                          <div style={{ display: 'flex', gap: '0.4rem' }}>
                            {f.VERIFICATION_STATUS !== 'APPROVED' && (
                              <button type="button" className="btn btn-primary btn-sm" onClick={() => handleFarmerDecision(f, 'APPROVED')}>Approve</button>
                            )}
                            {f.VERIFICATION_STATUS !== 'REJECTED' && (
                              <button type="button" className="btn btn-outline btn-sm" style={{ color: 'var(--red-600)' }} onClick={() => handleFarmerDecision(f, 'REJECTED')}>Reject</button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <PaginationBar currentPage={paged.page} totalItems={filteredFarmers.length} pageSize={8} onPageChange={setPage} />
            </div>
          );
        })()}

        {activeTab === 'products' && (() => {
          const paged = paginateItems(filteredProducts, page, 8);
          return (
            <div className="card card-body">
              <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
                <input className="input" style={{ maxWidth: 280 }} placeholder="Search product, SKU, or farm..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
                <select className="select" style={{ maxWidth: 190 }} value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
                  <option value="ALL">All Statuses</option>
                  <option value="PENDING">PENDING</option>
                  <option value="APPROVED">APPROVED</option>
                  <option value="REJECTED">REJECTED</option>
                </select>
              </div>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '2px solid var(--border)', textAlign: 'left' }}>
                      <th style={{ padding: '0.6rem' }}>Product</th>
                      <th style={{ padding: '0.6rem' }}>Farm</th>
                      <th style={{ padding: '0.6rem' }}>Price</th>
                      <th style={{ padding: '0.6rem' }}>Approval</th>
                      <th style={{ padding: '0.6rem' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paged.pagedItems.map((p) => (
                      <tr key={p.PRODUCT_ID} style={{ borderBottom: '1px solid var(--border)' }}>
                        <td style={{ padding: '0.6rem' }}>
                          <strong>{p.PRODUCT_NAME}</strong>
                          <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>{p.SKU} • {p.CATEGORY_NAME}</div>
                        </td>
                        <td style={{ padding: '0.6rem' }}>{p.FARM_NAME}</td>
                        <td style={{ padding: '0.6rem' }}>{formatPrice(p.PRICE)} / {p.UNIT}</td>
                        <td style={{ padding: '0.6rem' }}>
                          <span className={`badge ${statusBadgeClass(p.APPROVAL_STATUS)}`}>{p.APPROVAL_STATUS}</span>
                        </td>
                        <td style={{ padding: '0.6rem' }}>
                          <div style={{ display: 'flex', gap: '0.4rem' }}>
                            {p.APPROVAL_STATUS !== 'APPROVED' && (
                              <button type="button" className="btn btn-primary btn-sm" onClick={() => handleProductDecision(p, 'APPROVED')}>Approve</button>
                            )}
                            {p.APPROVAL_STATUS !== 'REJECTED' && (
                              <button type="button" className="btn btn-outline btn-sm" style={{ color: 'var(--red-600)' }} onClick={() => handleProductDecision(p, 'REJECTED')}>Reject</button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <PaginationBar currentPage={paged.page} totalItems={filteredProducts.length} pageSize={8} onPageChange={setPage} />
            </div>
          );
        })()}

        {activeTab === 'categories' && (
          <div className="grid-2" style={{ alignItems: 'start' }}>
            <form className="card card-body" onSubmit={handleSaveCategory}>
              <h2 style={{ fontSize: '1.25rem', marginBottom: '1rem' }}>
                {editingCatId ? 'Edit Category' : 'Add New Category'}
              </h2>
              <div className="form-group">
                <label className="form-label" htmlFor="cat-name">Category Name</label>
                <input id="cat-name" className="input" required value={catForm.categoryName} onChange={(e) => setCatForm((p) => ({ ...p, categoryName: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="cat-slug">Slug (Optional)</label>
                <input id="cat-slug" className="input" value={catForm.slug} onChange={(e) => setCatForm((p) => ({ ...p, slug: e.target.value }))} placeholder="auto-generated-from-name" />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="cat-desc">Description</label>
                <textarea id="cat-desc" className="textarea" rows={2} value={catForm.description} onChange={(e) => setCatForm((p) => ({ ...p, description: e.target.value }))} />
              </div>
              <div style={{ display: 'flex', gap: '0.6rem' }}>
                <button type="submit" className="btn btn-primary btn-sm" disabled={savingCat}>
                  {savingCat ? 'Saving...' : editingCatId ? 'Update Category' : 'Create Category'}
                </button>
                {editingCatId && (
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => { setEditingCatId(null); setCatForm({ categoryName: '', slug: '', description: '' }); }}>
                    Cancel
                  </button>
                )}
              </div>
            </form>

            <div className="card card-body">
              <h2 style={{ fontSize: '1.25rem', marginBottom: '1rem' }}>Existing Categories</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {categories.map((cat) => (
                  <div key={cat.CATEGORY_ID} style={{ padding: '0.85rem', border: '1px solid var(--border)', borderRadius: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem' }}>
                    <div>
                      <strong>{cat.CATEGORY_NAME}</strong>{' '}
                      <span className={`badge ${cat.IS_ACTIVE === 1 ? 'badge-green' : 'badge-red'}`}>
                        {cat.IS_ACTIVE === 1 ? 'ACTIVE' : 'INACTIVE'}
                      </span>
                      <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>{cat.DESCRIPTION}</div>
                    </div>
                    <div style={{ display: 'flex', gap: '0.4rem' }}>
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => { setEditingCatId(cat.CATEGORY_ID); setCatForm({ categoryName: cat.CATEGORY_NAME, slug: cat.SLUG, description: cat.DESCRIPTION || '' }); }}>
                        Edit
                      </button>
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => handleToggleCategory(cat)}>
                        {cat.IS_ACTIVE === 1 ? 'Disable' : 'Enable'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'orders' && (() => {
          const paged = paginateItems(filteredOrders, page, 8);
          return (
            <div className="card card-body">
              <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
                <input className="input" style={{ maxWidth: 280 }} placeholder="Search order # or customer..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
                <select className="select" style={{ maxWidth: 190 }} value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
                  <option value="ALL">All Statuses</option>
                  {['PLACED', 'CONFIRMED', 'PACKED', 'SHIPPED', 'DELIVERED', 'CANCELLED'].map((st) => <option key={st} value={st}>{st}</option>)}
                </select>
              </div>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '2px solid var(--border)', textAlign: 'left' }}>
                      <th style={{ padding: '0.6rem' }}>Order #</th>
                      <th style={{ padding: '0.6rem' }}>Customer</th>
                      <th style={{ padding: '0.6rem' }}>Total</th>
                      <th style={{ padding: '0.6rem' }}>Status</th>
                      <th style={{ padding: '0.6rem' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paged.pagedItems.map((ord) => (
                      <tr key={ord.ORDER_ID} style={{ borderBottom: '1px solid var(--border)' }}>
                        <td style={{ padding: '0.6rem', fontWeight: 600 }}>{ord.ORDER_NUMBER}</td>
                        <td style={{ padding: '0.6rem' }}>{ord.CUSTOMER_NAME}</td>
                        <td style={{ padding: '0.6rem' }}>{formatPrice(ord.TOTAL_AMOUNT)}</td>
                        <td style={{ padding: '0.6rem' }}><span className={`badge ${statusBadgeClass(ord.ORDER_STATUS)}`}>{ord.ORDER_STATUS}</span></td>
                        <td style={{ padding: '0.6rem' }}>
                          <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                            {ord.ORDER_STATUS === 'PLACED' && <button type="button" className="btn btn-outline btn-sm" onClick={() => handleOrderTransition(ord, 'CONFIRMED')}>Confirm</button>}
                            {ord.ORDER_STATUS === 'CONFIRMED' && <button type="button" className="btn btn-outline btn-sm" onClick={() => handleOrderTransition(ord, 'PACKED')}>Pack</button>}
                            {(ord.ORDER_STATUS === 'PACKED' || ord.ORDER_STATUS === 'CONFIRMED') && <button type="button" className="btn btn-outline btn-sm" onClick={() => handleOrderTransition(ord, 'SHIPPED')}>Ship</button>}
                            {ord.ORDER_STATUS === 'SHIPPED' && <button type="button" className="btn btn-primary btn-sm" onClick={() => handleOrderTransition(ord, 'DELIVERED')}>Mark Delivered</button>}
                            {(ord.ORDER_STATUS === 'PLACED' || ord.ORDER_STATUS === 'CONFIRMED') && <button type="button" className="btn btn-outline btn-sm" style={{ color: 'var(--red-600)' }} onClick={() => handleOrderTransition(ord, 'CANCELLED')}>Cancel</button>}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <PaginationBar currentPage={paged.page} totalItems={filteredOrders.length} pageSize={8} onPageChange={setPage} />
            </div>
          );
        })()}

        {activeTab === 'inventory' && (() => {
          const paged = paginateItems(filteredInventory, page, 8);
          return (
            <div className="card card-body">
              <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
                <input className="input" style={{ maxWidth: 280 }} placeholder="Search SKU or product..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
                <select className="select" style={{ maxWidth: 190 }} value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
                  <option value="ALL">All Stock States</option>
                  <option value="IN_STOCK">IN_STOCK</option>
                  <option value="LOW_STOCK">LOW_STOCK</option>
                  <option value="OUT_OF_STOCK">OUT_OF_STOCK</option>
                </select>
              </div>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '2px solid var(--border)', textAlign: 'left' }}>
                      <th style={{ padding: '0.6rem' }}>SKU</th>
                      <th style={{ padding: '0.6rem' }}>Product</th>
                      <th style={{ padding: '0.6rem' }}>Farm</th>
                      <th style={{ padding: '0.6rem' }}>Available</th>
                      <th style={{ padding: '0.6rem' }}>Status</th>
                      <th style={{ padding: '0.6rem' }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paged.pagedItems.map((inv) => (
                      <tr key={inv.PRODUCT_ID} style={{ borderBottom: '1px solid var(--border)' }}>
                        <td style={{ padding: '0.6rem' }}>{inv.SKU}</td>
                        <td style={{ padding: '0.6rem', fontWeight: 600 }}>{inv.PRODUCT_NAME}</td>
                        <td style={{ padding: '0.6rem' }}>{inv.FARM_NAME}</td>
                        <td style={{ padding: '0.6rem' }}>{inv.QUANTITY_AVAILABLE} (Min {inv.REORDER_LEVEL})</td>
                        <td style={{ padding: '0.6rem' }}><span className={`badge ${statusBadgeClass(inv.STOCK_STATUS)}`}>{inv.STOCK_STATUS}</span></td>
                        <td style={{ padding: '0.6rem' }}>
                          <button type="button" className="btn btn-primary btn-sm" onClick={() => handleAdminRestock(inv)}>
                            <Boxes size={14} /> Restock
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <PaginationBar currentPage={paged.page} totalItems={filteredInventory.length} pageSize={8} onPageChange={setPage} />
            </div>
          );
        })()}

        {activeTab === 'payments' && (() => {
          const paged = paginateItems(filteredPayments, page, 8);
          return (
            <div className="card card-body">
              <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
                <input className="input" style={{ maxWidth: 280 }} placeholder="Search order # or customer..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
                <select className="select" style={{ maxWidth: 190 }} value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
                  <option value="ALL">All Payment Statuses</option>
                  {['PENDING', 'PAID', 'FAILED', 'REFUNDED'].map((st) => <option key={st} value={st}>{st}</option>)}
                </select>
              </div>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '2px solid var(--border)', textAlign: 'left' }}>
                      <th style={{ padding: '0.6rem' }}>Order #</th>
                      <th style={{ padding: '0.6rem' }}>Customer</th>
                      <th style={{ padding: '0.6rem' }}>Method</th>
                      <th style={{ padding: '0.6rem' }}>Amount</th>
                      <th style={{ padding: '0.6rem' }}>Status</th>
                      <th style={{ padding: '0.6rem' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paged.pagedItems.map((pay) => (
                      <tr key={pay.PAYMENT_ID} style={{ borderBottom: '1px solid var(--border)' }}>
                        <td style={{ padding: '0.6rem', fontWeight: 600 }}>{pay.ORDER_NUMBER}</td>
                        <td style={{ padding: '0.6rem' }}>{pay.CUSTOMER_NAME}</td>
                        <td style={{ padding: '0.6rem' }}>{pay.PAYMENT_METHOD}</td>
                        <td style={{ padding: '0.6rem', fontWeight: 600 }}>{formatPrice(pay.AMOUNT)}</td>
                        <td style={{ padding: '0.6rem' }}><span className={`badge ${statusBadgeClass(pay.PAYMENT_STATUS)}`}>{pay.PAYMENT_STATUS}</span></td>
                        <td style={{ padding: '0.6rem' }}>
                          <div style={{ display: 'flex', gap: '0.4rem' }}>
                            {pay.PAYMENT_STATUS === 'PENDING' && <button type="button" className="btn btn-primary btn-sm" onClick={() => handlePaymentUpdate(pay, 'PAID')}><CreditCard size={14} /> Mark Paid</button>}
                            {pay.PAYMENT_STATUS === 'PAID' && <button type="button" className="btn btn-outline btn-sm" style={{ color: 'var(--red-600)' }} onClick={() => handlePaymentUpdate(pay, 'REFUNDED')}>Refund</button>}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <PaginationBar currentPage={paged.page} totalItems={filteredPayments.length} pageSize={8} onPageChange={setPage} />
            </div>
          );
        })()}

        {activeTab === 'deliveries' && (() => {
          const paged = paginateItems(filteredDeliveries, page, 8);
          return (
            <div className="card card-body">
              <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
                <input className="input" style={{ maxWidth: 280 }} placeholder="Search tracking code, order #, customer..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
                <select className="select" style={{ maxWidth: 190 }} value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
                  <option value="ALL">All Delivery Statuses</option>
                  {['PLACED', 'CONFIRMED', 'PACKED', 'SHIPPED', 'DELIVERED', 'CANCELLED'].map((st) => <option key={st} value={st}>{st}</option>)}
                </select>
              </div>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '2px solid var(--border)', textAlign: 'left' }}>
                      <th style={{ padding: '0.6rem' }}>Tracking</th>
                      <th style={{ padding: '0.6rem' }}>Order #</th>
                      <th style={{ padding: '0.6rem' }}>Customer</th>
                      <th style={{ padding: '0.6rem' }}>Courier</th>
                      <th style={{ padding: '0.6rem' }}>Status</th>
                      <th style={{ padding: '0.6rem' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paged.pagedItems.map((d) => (
                      <tr key={d.DELIVERY_ID} style={{ borderBottom: '1px solid var(--border)' }}>
                        <td style={{ padding: '0.6rem', fontWeight: 600 }}>{d.TRACKING_CODE}</td>
                        <td style={{ padding: '0.6rem' }}>{d.ORDER_NUMBER}</td>
                        <td style={{ padding: '0.6rem' }}>{d.CUSTOMER_NAME}</td>
                        <td style={{ padding: '0.6rem' }}>{d.COURIER_NAME}</td>
                        <td style={{ padding: '0.6rem' }}><span className={`badge ${statusBadgeClass(d.DELIVERY_STATUS)}`}>{d.DELIVERY_STATUS}</span></td>
                        <td style={{ padding: '0.6rem' }}>
                          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                            <button type="button" className="btn btn-outline btn-sm" onClick={() => handleCourierUpdate(d)}>Courier</button>
                            {d.DELIVERY_STATUS !== 'DELIVERED' && d.DELIVERY_STATUS !== 'CANCELLED' && (
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                onClick={() =>
                                  handleOrderTransition(
                                    { ORDER_ID: d.ORDER_ID, ORDER_NUMBER: d.ORDER_NUMBER },
                                    d.DELIVERY_STATUS === 'SHIPPED' ? 'DELIVERED' : 'SHIPPED'
                                  )
                                }
                              >
                                {d.DELIVERY_STATUS === 'SHIPPED' ? 'Mark Delivered' : 'Mark Shipped'}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <PaginationBar currentPage={paged.page} totalItems={filteredDeliveries.length} pageSize={8} onPageChange={setPage} />
            </div>
          );
        })()}

        {activeTab === 'complaints' && (() => {
          const paged = paginateItems(filteredComplaints, page, 8);
          return (
            <div className="card card-body">
              <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
                <input className="input" style={{ maxWidth: 280 }} placeholder="Search subject or reporter..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
                <select className="select" style={{ maxWidth: 190 }} value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
                  <option value="ALL">All Complaint Statuses</option>
                  {['OPEN', 'IN_REVIEW', 'RESOLVED', 'CLOSED'].map((st) => <option key={st} value={st}>{st}</option>)}
                </select>
              </div>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '2px solid var(--border)', textAlign: 'left' }}>
                      <th style={{ padding: '0.6rem' }}>Reporter</th>
                      <th style={{ padding: '0.6rem' }}>Subject & Details</th>
                      <th style={{ padding: '0.6rem' }}>Priority</th>
                      <th style={{ padding: '0.6rem' }}>Status</th>
                      <th style={{ padding: '0.6rem' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paged.pagedItems.map((c) => (
                      <tr key={c.COMPLAINT_ID} style={{ borderBottom: '1px solid var(--border)' }}>
                        <td style={{ padding: '0.6rem' }}>
                          <strong>{c.REPORTER_NAME}</strong>
                          <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>{c.ORDER_NUMBER || 'General'} • {formatDate(c.CREATED_AT)}</div>
                        </td>
                        <td style={{ padding: '0.6rem', maxWidth: 320 }}>
                          <strong>{c.SUBJECT}</strong>
                          <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>{c.DESCRIPTION}</div>
                          {c.ADMIN_RESPONSE && (
                            <div style={{ fontSize: '0.8rem', color: 'var(--green-800)', marginTop: '0.25rem' }}>
                              Response: {c.ADMIN_RESPONSE}
                            </div>
                          )}
                        </td>
                        <td style={{ padding: '0.6rem' }}><span className={`badge ${statusBadgeClass(c.PRIORITY)}`}>{c.PRIORITY}</span></td>
                        <td style={{ padding: '0.6rem' }}><span className={`badge ${statusBadgeClass(c.STATUS)}`}>{c.STATUS}</span></td>
                        <td style={{ padding: '0.6rem' }}>
                          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                            {c.STATUS === 'OPEN' && <button type="button" className="btn btn-outline btn-sm" onClick={() => handleComplaintUpdate(c, 'IN_REVIEW')}>Review</button>}
                            {c.STATUS !== 'RESOLVED' && c.STATUS !== 'CLOSED' && (
                              <button type="button" className="btn btn-primary btn-sm" onClick={() => handleComplaintUpdate(c, 'RESOLVED')}>
                                <CheckCircle2 size={14} /> Resolve
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <PaginationBar currentPage={paged.page} totalItems={filteredComplaints.length} pageSize={8} onPageChange={setPage} />
            </div>
          );
        })()}

        <ConfirmDialog
          {...confirmState}
          loading={actionBusy}
          onCancel={() => setConfirmState({ open: false })}
        />
      </div>
    </section>
  );
}
