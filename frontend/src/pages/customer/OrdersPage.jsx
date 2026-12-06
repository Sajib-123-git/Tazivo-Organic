import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, Package, XCircle } from 'lucide-react';
import { cancelOrder, fetchOrders } from '../../services/customerService';
import { getApiErrorMessage } from '../../services/apiClient';
import { formatDate, formatPrice } from '../../utils/formatters';
import AlertBanner from '../../components/common/AlertBanner';
import Loader from '../../components/common/Loader';

const STATUS_FILTERS = ['ALL', 'PLACED', 'CONFIRMED', 'PACKED', 'SHIPPED', 'DELIVERED', 'CANCELLED'];

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState(null);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const list = await fetchOrders();
      setOrders(list);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load orders.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const handleQuickCancel = async (orderId) => {
    setCancellingId(orderId);
    setError('');
    setSuccessMsg('');
    try {
      await cancelOrder(orderId, 'Cancelled by customer from order history');
      setSuccessMsg('Order cancelled and stock restored.');
      await loadOrders();
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setCancellingId(null);
    }
  };

  const filteredOrders =
    statusFilter === 'ALL'
      ? orders
      : orders.filter((o) => o.ORDER_STATUS === statusFilter);

  return (
    <section className="section">
      <div className="container">
        <div className="section-header">
          <div>
            <h1 className="section-title">My Order History</h1>
            <p className="section-subtitle">Track deliveries, inspect receipts, or cancel eligible orders</p>
          </div>
          <Link to="/shop" className="btn btn-primary btn-sm">
            Shop More Produce
          </Link>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1.5rem' }}>
          {STATUS_FILTERS.map((st) => (
            <button
              key={st}
              type="button"
              className={`btn btn-sm ${statusFilter === st ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => setStatusFilter(st)}
            >
              {st}
            </button>
          ))}
        </div>

        <AlertBanner type="error" message={error} />
        <AlertBanner type="success" message={successMsg} />

        {loading ? (
          <Loader message="Loading your order history..." />
        ) : filteredOrders.length === 0 ? (
          <div className="card card-body" style={{ textAlign: 'center', padding: '2.5rem' }}>
            <Package size={36} color="#2d6a4f" style={{ marginBottom: '0.5rem' }} />
            <h2 style={{ fontSize: '1.35rem' }}>No orders found</h2>
            <p style={{ color: 'var(--text-secondary)' }}>
              {statusFilter === 'ALL'
                ? 'You have not placed any orders yet.'
                : `No orders in status ${statusFilter}.`}
            </p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {filteredOrders.map((ord) => {
              const canCancel = ['PLACED', 'CONFIRMED'].includes(ord.ORDER_STATUS);
              return (
                <div key={ord.ORDER_ID} className="card card-body">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
                        <strong style={{ fontSize: '1.1rem', color: 'var(--green-900)' }}>
                          {ord.ORDER_NUMBER}
                        </strong>
                        <span className={`badge ${ord.ORDER_STATUS === 'CANCELLED' ? 'badge-red' : 'badge-green'}`}>
                          {ord.ORDER_STATUS}
                        </span>
                        <span className="badge badge-amber">
                          {ord.PAYMENT_METHOD} • {ord.PAYMENT_STATUS}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginTop: '0.35rem' }}>
                        Placed {formatDate(ord.CREATED_AT)} • {ord.ITEM_COUNT} item(s) • Tracking:{' '}
                        <strong>{ord.TRACKING_CODE}</strong>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                      <strong style={{ fontSize: '1.15rem', color: 'var(--green-800)' }}>
                        {formatPrice(ord.TOTAL_AMOUNT)}
                      </strong>
                      <Link to={`/orders/${ord.ORDER_ID}`} className="btn btn-outline btn-sm">
                        <Eye size={15} /> Track Order
                      </Link>
                      {canCancel && (
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          style={{ color: 'var(--red-600)', borderColor: '#fecaca' }}
                          disabled={cancellingId === ord.ORDER_ID}
                          onClick={() => handleQuickCancel(ord.ORDER_ID)}
                        >
                          <XCircle size={15} />
                          <span>{cancellingId === ord.ORDER_ID ? 'Cancelling...' : 'Cancel'}</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
