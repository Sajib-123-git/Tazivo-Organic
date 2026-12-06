import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, CreditCard, MapPin, Plus, Truck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { addUserAddress, fetchUserAddresses, placeOrder } from '../../services/customerService';
import { getApiErrorMessage } from '../../services/apiClient';
import { formatPrice } from '../../utils/formatters';
import AlertBanner from '../../components/common/AlertBanner';
import Loader from '../../components/common/Loader';

const STANDARD_DELIVERY_FEE = 60;

export default function CheckoutPage() {
  const { user } = useAuth();
  const { cart, cartLoading, loadCart } = useCart();
  const navigate = useNavigate();

  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('COD');
  const [notes, setNotes] = useState('');
  const [loadingAddresses, setLoadingAddresses] = useState(true);
  const [showAddrForm, setShowAddrForm] = useState(false);
  const [newAddr, setNewAddr] = useState({
    label: 'Home',
    recipientName: user?.FULL_NAME || '',
    phone: user?.PHONE || '',
    streetLine: '',
    city: '',
    postalCode: '',
  });
  const [savingAddr, setSavingAddr] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState('');

  // Stable key per checkout session prevents duplicate order submission on accidental double-click/retry
  const idempotencyKey = useMemo(() => crypto.randomUUID(), []);

  useEffect(() => {
    let active = true;
    async function loadAddresses() {
      if (!user?.USER_ID) return;
      setLoadingAddresses(true);
      try {
        const list = await fetchUserAddresses(user.USER_ID);
        if (active) {
          setAddresses(list);
          const def = list.find((a) => a.IS_DEFAULT === 1) || list[0];
          if (def) {
            setSelectedAddressId(String(def.ADDRESS_ID));
          } else {
            setShowAddrForm(true);
          }
        }
      } catch (err) {
        if (active) setError(getApiErrorMessage(err, 'Unable to load delivery addresses.'));
      } finally {
        if (active) setLoadingAddresses(false);
      }
    }
    loadAddresses();
    return () => {
      active = false;
    };
  }, [user?.USER_ID]);

  const handleSaveNewAddress = async (e) => {
    e.preventDefault();
    setSavingAddr(true);
    setError('');
    try {
      const created = await addUserAddress(user.USER_ID, { ...newAddr, isDefault: addresses.length === 0 });
      setAddresses((prev) => [created, ...prev]);
      setSelectedAddressId(String(created.ADDRESS_ID));
      setShowAddrForm(false);
      setNewAddr({
        label: 'Home',
        recipientName: user?.FULL_NAME || '',
        phone: user?.PHONE || '',
        streetLine: '',
        city: '',
        postalCode: '',
      });
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setSavingAddr(false);
    }
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    if (!selectedAddressId) {
      setError('Please select or add a delivery address.');
      return;
    }

    setPlacing(true);
    setError('');
    try {
      const order = await placeOrder(
        {
          addressId: Number(selectedAddressId),
          paymentMethod,
          deliveryFee: STANDARD_DELIVERY_FEE,
          notes: notes.trim() || undefined,
        },
        idempotencyKey
      );
      await loadCart();
      navigate(`/orders/${order.ORDER_ID}`, { state: { justPlaced: true }, replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to place order. Please review stock and try again.'));
    } finally {
      setPlacing(false);
    }
  };

  if (cartLoading || loadingAddresses) {
    return (
      <section className="section">
        <div className="container">
          <Loader message="Preparing checkout..." />
        </div>
      </section>
    );
  }

  if (cart.items.length === 0) {
    return (
      <section className="section">
        <div className="container" style={{ maxWidth: 620 }}>
          <div className="card card-body" style={{ textAlign: 'center', padding: '2.5rem' }}>
            <h1 className="section-title" style={{ fontSize: '1.6rem' }}>Your Cart is Empty</h1>
            <p style={{ color: 'var(--text-secondary)' }}>
              Add organic groceries to your cart before proceeding to checkout.
            </p>
            <Link to="/shop" className="btn btn-primary">
              Go to Shop
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const subtotal = Number(cart.subtotal || 0);
  const total = subtotal + STANDARD_DELIVERY_FEE;

  return (
    <section className="section">
      <div className="container">
        <div className="section-header">
          <div>
            <h1 className="section-title">Checkout</h1>
            <p className="section-subtitle">Select your delivery address and payment method</p>
          </div>
        </div>

        <AlertBanner type="error" message={error} />

        <div className="hero-grid" style={{ alignItems: 'start' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div className="card card-body">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <h2 style={{ fontSize: '1.25rem', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <MapPin size={18} color="#2d6a4f" /> 1. Delivery Address
                </h2>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => setShowAddrForm((p) => !p)}
                >
                  <Plus size={15} /> {showAddrForm ? 'Cancel' : 'Add Address'}
                </button>
              </div>

              {addresses.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: showAddrForm ? '1.25rem' : 0 }}>
                  {addresses.map((addr) => (
                    <label
                      key={addr.ADDRESS_ID}
                      style={{
                        display: 'flex',
                        gap: '0.75rem',
                        alignItems: 'flex-start',
                        padding: '0.9rem',
                        borderRadius: '10px',
                        border:
                          String(addr.ADDRESS_ID) === selectedAddressId
                            ? '2px solid var(--green-700)'
                            : '1px solid var(--border)',
                        background:
                          String(addr.ADDRESS_ID) === selectedAddressId ? 'var(--green-50)' : 'var(--white)',
                        cursor: 'pointer',
                      }}
                    >
                      <input
                        type="radio"
                        name="deliveryAddress"
                        checked={String(addr.ADDRESS_ID) === selectedAddressId}
                        onChange={() => setSelectedAddressId(String(addr.ADDRESS_ID))}
                        style={{ marginTop: 4 }}
                      />
                      <div>
                        <strong>{addr.LABEL}</strong> — {addr.RECIPIENT_NAME} ({addr.PHONE})
                        <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                          {addr.STREET_LINE}, {addr.CITY} - {addr.POSTAL_CODE}, {addr.COUNTRY}
                        </div>
                      </div>
                    </label>
                  ))}
                </div>
              )}

              {showAddrForm && (
                <form onSubmit={handleSaveNewAddress} style={{ background: 'var(--cream-50)', padding: '1rem', borderRadius: '10px', border: '1px solid var(--border)' }}>
                  <strong style={{ display: 'block', marginBottom: '0.75rem' }}>New Shipping Address</strong>
                  <div className="grid-2" style={{ gap: '0 0.75rem' }}>
                    <div className="form-group">
                      <label className="form-label" htmlFor="co-rec">Recipient Name</label>
                      <input
                        id="co-rec"
                        className="input"
                        required
                        value={newAddr.recipientName}
                        onChange={(e) => setNewAddr((p) => ({ ...p, recipientName: e.target.value }))}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label" htmlFor="co-phone">Phone</label>
                      <input
                        id="co-phone"
                        className="input"
                        required
                        value={newAddr.phone}
                        onChange={(e) => setNewAddr((p) => ({ ...p, phone: e.target.value }))}
                      />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="co-street">Street Address</label>
                    <input
                      id="co-street"
                      className="input"
                      required
                      value={newAddr.streetLine}
                      onChange={(e) => setNewAddr((p) => ({ ...p, streetLine: e.target.value }))}
                      placeholder="House, Road, Area"
                    />
                  </div>
                  <div className="grid-2" style={{ gap: '0 0.75rem' }}>
                    <div className="form-group">
                      <label className="form-label" htmlFor="co-city">City</label>
                      <input
                        id="co-city"
                        className="input"
                        required
                        value={newAddr.city}
                        onChange={(e) => setNewAddr((p) => ({ ...p, city: e.target.value }))}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label" htmlFor="co-postal">Postal Code</label>
                      <input
                        id="co-postal"
                        className="input"
                        required
                        value={newAddr.postalCode}
                        onChange={(e) => setNewAddr((p) => ({ ...p, postalCode: e.target.value }))}
                      />
                    </div>
                  </div>
                  <button type="submit" className="btn btn-primary btn-sm" disabled={savingAddr}>
                    {savingAddr ? 'Saving...' : 'Save Address'}
                  </button>
                </form>
              )}
            </div>

            <form id="checkout-form" onSubmit={handlePlaceOrder} className="card card-body">
              <h2 style={{ fontSize: '1.25rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <CreditCard size={18} color="#2d6a4f" /> 2. Payment Method
              </h2>

              <div className="grid-2" style={{ gap: '0.85rem', marginBottom: '1rem' }}>
                <label
                  style={{
                    padding: '1rem',
                    borderRadius: '10px',
                    border: paymentMethod === 'COD' ? '2px solid var(--green-700)' : '1px solid var(--border)',
                    background: paymentMethod === 'COD' ? 'var(--green-50)' : 'var(--white)',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="COD"
                      checked={paymentMethod === 'COD'}
                      onChange={() => setPaymentMethod('COD')}
                    />
                    <strong>Cash on Delivery (COD)</strong>
                  </div>
                  <small style={{ color: 'var(--text-secondary)' }}>
                    Pay in cash when your fresh organic produce arrives.
                  </small>
                </label>

                <label
                  style={{
                    padding: '1rem',
                    borderRadius: '10px',
                    border: paymentMethod === 'ONLINE_SANDBOX' ? '2px solid var(--green-700)' : '1px solid var(--border)',
                    background: paymentMethod === 'ONLINE_SANDBOX' ? 'var(--green-50)' : 'var(--white)',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="ONLINE_SANDBOX"
                      checked={paymentMethod === 'ONLINE_SANDBOX'}
                      onChange={() => setPaymentMethod('ONLINE_SANDBOX')}
                    />
                    <strong>Online Sandbox Payment</strong>
                  </div>
                  <small style={{ color: 'var(--text-secondary)' }}>
                    Simulated instant online payment verification for testing.
                  </small>
                </label>
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" htmlFor="co-notes">Delivery Instructions (Optional)</label>
                <textarea
                  id="co-notes"
                  className="textarea"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Call on arrival, leave with security, etc."
                />
              </div>
            </form>
          </div>

          <div className="card card-body">
            <h2 style={{ fontSize: '1.3rem', marginBottom: '1rem' }}>Order Summary</h2>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', marginBottom: '1rem' }}>
              {cart.items.map((item) => (
                <div key={item.PRODUCT_ID} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.92rem' }}>
                  <span>
                    {item.PRODUCT_NAME} × {item.QUANTITY}
                  </span>
                  <strong>{formatPrice(item.LINE_TOTAL)}</strong>
                </div>
              ))}
            </div>

            <div style={{ borderTop: '1px solid var(--border)', paddingTop: '0.85rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Subtotal</span>
                <strong>{formatPrice(subtotal)}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Delivery Fee</span>
                <strong>{formatPrice(STANDARD_DELIVERY_FEE)}</strong>
              </div>
              <div style={{ borderTop: '1px solid var(--border)', paddingTop: '0.75rem', display: 'flex', justifyContent: 'space-between', fontSize: '1.15rem' }}>
                <strong>Total</strong>
                <strong style={{ color: 'var(--green-800)' }}>{formatPrice(total)}</strong>
              </div>
            </div>

            <button
              type="submit"
              form="checkout-form"
              className="btn btn-primary"
              style={{ width: '100%', marginTop: '1.25rem' }}
              disabled={placing || !selectedAddressId}
            >
              <CheckCircle2 size={17} />
              <span>{placing ? 'Placing Order...' : 'Confirm & Place Order'}</span>
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', marginTop: '0.85rem', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
              <Truck size={15} color="#2d6a4f" />
              <span>Atomic Oracle stock validation & duplicate-submission protection enabled.</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
