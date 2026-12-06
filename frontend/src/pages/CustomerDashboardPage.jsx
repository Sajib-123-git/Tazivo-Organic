import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, MessageSquareWarning, Package, ShoppingBag, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { updateMyProfile } from '../services/authService';
import { addUserAddress, fetchOrders, fetchUserAddresses } from '../services/customerService';
import { createComplaint, fetchComplaints } from '../services/dashboardService';
import { getApiErrorMessage } from '../services/apiClient';
import { formatDate, formatPrice } from '../utils/formatters';
import AlertBanner from '../components/common/AlertBanner';
import Loader from '../components/common/Loader';

export default function CustomerDashboardPage() {
  const { user, farmer, refreshProfile } = useAuth();
  const { cart, itemCount, openDrawer } = useCart();

  const [addresses, setAddresses] = useState([]);
  const [orders, setOrders] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [complaintForm, setComplaintForm] = useState({ subject: '', description: '', priority: 'MEDIUM', orderId: '' });
  const [savingComplaint, setSavingComplaint] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [fullName, setFullName] = useState(user?.FULL_NAME || '');
  const [phone, setPhone] = useState(user?.PHONE || '');
  const [savingProfile, setSavingProfile] = useState(false);

  const [addrForm, setAddrForm] = useState({
    label: 'Home',
    recipientName: user?.FULL_NAME || '',
    phone: user?.PHONE || '',
    streetLine: '',
    city: '',
    postalCode: '',
  });
  const [savingAddr, setSavingAddr] = useState(false);

  useEffect(() => {
    setFullName(user?.FULL_NAME || '');
    setPhone(user?.PHONE || '');
  }, [user]);

  useEffect(() => {
    let active = true;
    async function loadDashboardData() {
      if (!user?.USER_ID) return;
      setLoading(true);
      setError('');
      try {
        const [addrList, orderList, compList] = await Promise.all([
          fetchUserAddresses(user.USER_ID),
          fetchOrders(),
          fetchComplaints(),
        ]);
        if (active) {
          setAddresses(addrList);
          setOrders(orderList);
          setComplaints(compList);
        }
      } catch (err) {
        if (active) setError(getApiErrorMessage(err, 'Failed to load dashboard data.'));
      } finally {
        if (active) setLoading(false);
      }
    }
    loadDashboardData();
    return () => {
      active = false;
    };
  }, [user?.USER_ID]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    setError('');
    setSuccessMsg('');
    try {
      await updateMyProfile({ fullName, phone });
      await refreshProfile();
      setSuccessMsg('Profile updated in Oracle Database.');
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAddAddress = async (e) => {
    e.preventDefault();
    setSavingAddr(true);
    setError('');
    setSuccessMsg('');
    try {
      const created = await addUserAddress(user.USER_ID, addrForm);
      setAddresses((prev) => [created, ...prev]);
      setAddrForm({
        label: 'Home',
        recipientName: user?.FULL_NAME || '',
        phone: user?.PHONE || '',
        streetLine: '',
        city: '',
        postalCode: '',
      });
      setSuccessMsg('Shipping address saved.');
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setSavingAddr(false);
    }
  };

  const handleSubmitComplaint = async (e) => {
    e.preventDefault();
    setSavingComplaint(true);
    setError('');
    setSuccessMsg('');
    try {
      const created = await createComplaint({
        subject: complaintForm.subject,
        description: complaintForm.description,
        priority: complaintForm.priority,
        orderId: complaintForm.orderId ? Number(complaintForm.orderId) : undefined,
      });
      setComplaints((prev) => [created, ...prev]);
      setComplaintForm({ subject: '', description: '', priority: 'MEDIUM', orderId: '' });
      setSuccessMsg('Complaint submitted to Tazivo Support.');
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setSavingComplaint(false);
    }
  };

  return (
    <section className="section">
      <div className="container">
        <div className="section-header">
          <div>
            <h1 className="section-title">Account Dashboard</h1>
            <p className="section-subtitle">
              Signed in as <strong>{user?.FULL_NAME}</strong> ({user?.ROLE_NAME})
            </p>
          </div>
          {user?.ROLE_NAME === 'CUSTOMER' && (
            <button type="button" className="btn btn-primary btn-sm" onClick={openDrawer}>
              <ShoppingBag size={16} /> Open Cart ({itemCount})
            </button>
          )}
        </div>

        <AlertBanner type="error" message={error} />
        <AlertBanner type="success" message={successMsg} />

        {farmer && (
          <AlertBanner
            type="info"
            message={`Farmer Profile: ${farmer.FARM_NAME} (${farmer.FARM_LOCATION}) — Verification Status: ${farmer.VERIFICATION_STATUS}. Full Farmer/Admin management dashboards will be added in Phase 7.`}
          />
        )}

        {loading ? (
          <Loader message="Loading your profile, addresses, and orders..." />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
            <div className="grid-3">
              <div className="card card-body">
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--green-800)', marginBottom: '0.5rem' }}>
                  <Package size={20} />
                  <strong>Total Orders</strong>
                </div>
                <div style={{ fontSize: '1.8rem', fontWeight: 700 }}>{orders.length}</div>
              </div>

              <div className="card card-body">
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--green-800)', marginBottom: '0.5rem' }}>
                  <MapPin size={20} />
                  <strong>Saved Addresses</strong>
                </div>
                <div style={{ fontSize: '1.8rem', fontWeight: 700 }}>{addresses.length}</div>
              </div>

              <div className="card card-body">
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--green-800)', marginBottom: '0.5rem' }}>
                  <ShoppingBag size={20} />
                  <strong>Current Cart Subtotal</strong>
                </div>
                <div style={{ fontSize: '1.8rem', fontWeight: 700 }}>{formatPrice(cart.subtotal)}</div>
              </div>
            </div>

            <div className="grid-2" style={{ alignItems: 'start' }}>
              <form className="card card-body" onSubmit={handleSaveProfile}>
                <h2 style={{ fontSize: '1.3rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <User size={18} /> Profile Information
                </h2>
                <div className="form-group">
                  <label className="form-label" htmlFor="prof-email">Email</label>
                  <input id="prof-email" className="input" value={user?.EMAIL || ''} disabled />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="prof-name">Full Name</label>
                  <input
                    id="prof-name"
                    className="input"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="prof-phone">Phone</label>
                  <input
                    id="prof-phone"
                    className="input"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </div>
                <button type="submit" className="btn btn-primary btn-sm" disabled={savingProfile}>
                  {savingProfile ? 'Saving...' : 'Update Profile'}
                </button>
              </form>

              <div className="card card-body">
                <h2 style={{ fontSize: '1.3rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <MapPin size={18} /> Delivery Addresses
                </h2>

                {addresses.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', marginBottom: '1.25rem' }}>
                    {addresses.map((addr) => (
                      <div key={addr.ADDRESS_ID} style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border)', fontSize: '0.88rem' }}>
                        <strong>{addr.LABEL}</strong> — {addr.RECIPIENT_NAME} ({addr.PHONE})
                        <div style={{ color: 'var(--text-secondary)' }}>
                          {addr.STREET_LINE}, {addr.CITY} - {addr.POSTAL_CODE}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <form onSubmit={handleAddAddress}>
                  <div className="grid-2" style={{ gap: '0 0.75rem' }}>
                    <div className="form-group">
                      <label className="form-label" htmlFor="addr-rec">Recipient Name</label>
                      <input
                        id="addr-rec"
                        className="input"
                        required
                        value={addrForm.recipientName}
                        onChange={(e) => setAddrForm((p) => ({ ...p, recipientName: e.target.value }))}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label" htmlFor="addr-phone">Phone</label>
                      <input
                        id="addr-phone"
                        className="input"
                        required
                        value={addrForm.phone}
                        onChange={(e) => setAddrForm((p) => ({ ...p, phone: e.target.value }))}
                      />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="addr-street">Street Address</label>
                    <input
                      id="addr-street"
                      className="input"
                      required
                      value={addrForm.streetLine}
                      onChange={(e) => setAddrForm((p) => ({ ...p, streetLine: e.target.value }))}
                      placeholder="House 14, Road 6, Dhanmondi"
                    />
                  </div>
                  <div className="grid-2" style={{ gap: '0 0.75rem' }}>
                    <div className="form-group">
                      <label className="form-label" htmlFor="addr-city">City</label>
                      <input
                        id="addr-city"
                        className="input"
                        required
                        value={addrForm.city}
                        onChange={(e) => setAddrForm((p) => ({ ...p, city: e.target.value }))}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label" htmlFor="addr-postal">Postal Code</label>
                      <input
                        id="addr-postal"
                        className="input"
                        required
                        value={addrForm.postalCode}
                        onChange={(e) => setAddrForm((p) => ({ ...p, postalCode: e.target.value }))}
                      />
                    </div>
                  </div>
                  <button type="submit" className="btn btn-outline btn-sm" disabled={savingAddr}>
                    {savingAddr ? 'Saving...' : 'Add New Address'}
                  </button>
                </form>
              </div>
            </div>

            <div className="card card-body">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                <h2 style={{ fontSize: '1.35rem', margin: 0 }}>Recent Orders</h2>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <Link to="/orders" className="btn btn-outline btn-sm">View All Orders</Link>
                  <Link to="/shop" className="btn btn-primary btn-sm">Continue Shopping</Link>
                </div>
              </div>

              {orders.length === 0 ? (
                <AlertBanner type="info" message="You have not placed any orders yet." />
              ) : (
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
                    <thead>
                      <tr style={{ borderBottom: '2px solid var(--border)', textAlign: 'left' }}>
                        <th style={{ padding: '0.65rem' }}>Order #</th>
                        <th style={{ padding: '0.65rem' }}>Date</th>
                        <th style={{ padding: '0.65rem' }}>Items</th>
                        <th style={{ padding: '0.65rem' }}>Total</th>
                        <th style={{ padding: '0.65rem' }}>Payment</th>
                        <th style={{ padding: '0.65rem' }}>Delivery Status</th>
                        <th style={{ padding: '0.65rem' }}>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orders.map((ord) => (
                        <tr key={ord.ORDER_ID} style={{ borderBottom: '1px solid var(--border)' }}>
                          <td style={{ padding: '0.65rem', fontWeight: 600 }}>{ord.ORDER_NUMBER}</td>
                          <td style={{ padding: '0.65rem' }}>{formatDate(ord.CREATED_AT)}</td>
                          <td style={{ padding: '0.65rem' }}>{ord.ITEM_COUNT}</td>
                          <td style={{ padding: '0.65rem', fontWeight: 600 }}>{formatPrice(ord.TOTAL_AMOUNT)}</td>
                          <td style={{ padding: '0.65rem' }}>
                            <span className="badge badge-amber">
                              {ord.PAYMENT_METHOD} ({ord.PAYMENT_STATUS})
                            </span>
                          </td>
                          <td style={{ padding: '0.65rem' }}>
                            <span className="badge badge-green">{ord.DELIVERY_STATUS || ord.ORDER_STATUS}</span>
                          </td>
                          <td style={{ padding: '0.65rem' }}>
                            <Link to={`/orders/${ord.ORDER_ID}`} className="btn btn-outline btn-sm">
                              Track
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="grid-2" style={{ alignItems: 'start' }}>
              <form className="card card-body" onSubmit={handleSubmitComplaint}>
                <h2 style={{ fontSize: '1.3rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <MessageSquareWarning size={18} color="#2d6a4f" /> Submit a Complaint or Support Request
                </h2>
                <div className="grid-2" style={{ gap: '0 0.75rem' }}>
                  <div className="form-group">
                    <label className="form-label" htmlFor="comp-order">Related Order (Optional)</label>
                    <select
                      id="comp-order"
                      className="select"
                      value={complaintForm.orderId}
                      onChange={(e) => setComplaintForm((p) => ({ ...p, orderId: e.target.value }))}
                    >
                      <option value="">General Inquiry</option>
                      {orders.map((o) => (
                        <option key={o.ORDER_ID} value={o.ORDER_ID}>
                          {o.ORDER_NUMBER}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="comp-prio">Priority</label>
                    <select
                      id="comp-prio"
                      className="select"
                      value={complaintForm.priority}
                      onChange={(e) => setComplaintForm((p) => ({ ...p, priority: e.target.value }))}
                    >
                      <option value="LOW">LOW</option>
                      <option value="MEDIUM">MEDIUM</option>
                      <option value="HIGH">HIGH</option>
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="comp-subj">Subject</label>
                  <input
                    id="comp-subj"
                    className="input"
                    required
                    minLength={4}
                    value={complaintForm.subject}
                    onChange={(e) => setComplaintForm((p) => ({ ...p, subject: e.target.value }))}
                    placeholder="Issue summary..."
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="comp-desc">Details</label>
                  <textarea
                    id="comp-desc"
                    className="textarea"
                    rows={3}
                    required
                    minLength={8}
                    value={complaintForm.description}
                    onChange={(e) => setComplaintForm((p) => ({ ...p, description: e.target.value }))}
                    placeholder="Describe the issue..."
                  />
                </div>
                <button type="submit" className="btn btn-primary btn-sm" disabled={savingComplaint}>
                  {savingComplaint ? 'Submitting...' : 'Submit Complaint'}
                </button>
              </form>

              <div className="card card-body">
                <h2 style={{ fontSize: '1.3rem', marginBottom: '1rem' }}>My Support Tickets</h2>
                {complaints.length === 0 ? (
                  <AlertBanner type="info" message="No support complaints submitted." />
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    {complaints.map((c) => (
                      <div key={c.COMPLAINT_ID} style={{ padding: '0.8rem', border: '1px solid var(--border)', borderRadius: '10px', fontSize: '0.88rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.3rem' }}>
                          <strong>{c.SUBJECT}</strong>
                          <span className="badge badge-amber">{c.STATUS}</span>
                        </div>
                        <div style={{ color: 'var(--text-secondary)' }}>{c.DESCRIPTION}</div>
                        {c.ADMIN_RESPONSE && (
                          <div style={{ marginTop: '0.4rem', color: 'var(--green-800)', fontWeight: 500 }}>
                            Admin Response: {c.ADMIN_RESPONSE}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
