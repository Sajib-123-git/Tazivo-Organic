import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Star, Truck, XCircle } from 'lucide-react';
import { cancelOrder, fetchOrderById, submitProductReview } from '../../services/customerService';
import { getApiErrorMessage } from '../../services/apiClient';
import { formatDate, formatPrice } from '../../utils/formatters';
import AlertBanner from '../../components/common/AlertBanner';
import Loader from '../../components/common/Loader';

const TRACKING_STEPS = ['PLACED', 'CONFIRMED', 'PACKED', 'SHIPPED', 'DELIVERED'];

export default function OrderTrackingPage() {
  const { id } = useParams();
  const location = useLocation();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState(
    location.state?.justPlaced ? 'Your order has been placed and stock reserved!' : ''
  );

  const [cancelReason, setCancelReason] = useState('');
  const [cancelling, setCancelling] = useState(false);

  const [reviewForm, setReviewForm] = useState({ productId: null, rating: 5, commentText: '' });
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadOrder = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchOrderById(id);
      setOrder(data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load order details.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  const handleCancelOrder = async () => {
    setCancelling(true);
    setError('');
    setSuccessMsg('');
    try {
      const updated = await cancelOrder(order.ORDER_ID, cancelReason || 'Cancelled by customer');
      setOrder(updated);
      setSuccessMsg('Order cancelled and inventory stock restored.');
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setCancelling(false);
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!reviewForm.productId) return;
    setSubmittingReview(true);
    setError('');
    setSuccessMsg('');
    try {
      await submitProductReview({
        productId: reviewForm.productId,
        orderId: order.ORDER_ID,
        rating: Number(reviewForm.rating),
        commentText: reviewForm.commentText,
      });
      setSuccessMsg('Thank you! Your verified review has been published.');
      setReviewForm({ productId: null, rating: 5, commentText: '' });
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) {
    return (
      <section className="section">
        <div className="container">
          <Loader message="Loading order tracking details..." />
        </div>
      </section>
    );
  }

  if (!order) {
    return (
      <section className="section">
        <div className="container">
          <AlertBanner type="error" message={error || 'Order not found.'} />
          <Link to="/orders" className="btn btn-outline">
            <ArrowLeft size={16} /> Back to My Orders
          </Link>
        </div>
      </section>
    );
  }

  const currentStepIndex = TRACKING_STEPS.indexOf(order.DELIVERY_STATUS || order.ORDER_STATUS);
  const canCancel = ['PLACED', 'CONFIRMED'].includes(order.ORDER_STATUS);

  return (
    <section className="section">
      <div className="container">
        <Link to="/orders" className="btn btn-ghost btn-sm" style={{ marginBottom: '1rem' }}>
          <ArrowLeft size={16} /> Back to My Orders
        </Link>

        <AlertBanner type="error" message={error} />
        <AlertBanner type="success" message={successMsg} />

        <div className="card card-body" style={{ marginBottom: '1.75rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem' }}>
            <div>
              <h1 style={{ fontSize: '1.75rem', marginBottom: '0.25rem', color: 'var(--green-900)' }}>
                Order {order.ORDER_NUMBER}
              </h1>
              <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                Placed on {formatDate(order.CREATED_AT)} • Tracking Code:{' '}
                <strong>{order.TRACKING_CODE}</strong> ({order.COURIER_NAME})
              </div>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <span className={`badge ${order.ORDER_STATUS === 'CANCELLED' ? 'badge-red' : 'badge-green'}`}>
                Status: {order.ORDER_STATUS}
              </span>
              <span className="badge badge-amber">
                {order.PAYMENT_METHOD} ({order.PAYMENT_STATUS})
              </span>
            </div>
          </div>

          {order.ORDER_STATUS === 'CANCELLED' ? (
            <AlertBanner
              type="error"
              message="This order was cancelled. Any reserved inventory has been restored."
            />
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: '0.5rem', marginBottom: '1rem' }}>
              {TRACKING_STEPS.map((step, idx) => {
                const completed = idx <= currentStepIndex;
                return (
                  <div
                    key={step}
                    style={{
                      padding: '0.75rem 0.5rem',
                      borderRadius: '10px',
                      textAlign: 'center',
                      border: completed ? '1px solid var(--green-700)' : '1px solid var(--border)',
                      background: completed ? 'var(--green-100)' : 'var(--cream-50)',
                      color: completed ? 'var(--green-900)' : 'var(--text-secondary)',
                      fontSize: '0.82rem',
                      fontWeight: completed ? 700 : 500,
                    }}
                  >
                    <CheckCircle2
                      size={18}
                      style={{ display: 'block', margin: '0 auto 0.3rem', opacity: completed ? 1 : 0.35 }}
                    />
                    {step}
                  </div>
                );
              })}
            </div>
          )}

          <div className="grid-2" style={{ marginTop: '1rem', fontSize: '0.92rem' }}>
            <div style={{ background: 'var(--cream-50)', padding: '1rem', borderRadius: '10px' }}>
              <strong>Delivery Address Snapshot</strong>
              <p style={{ margin: '0.35rem 0 0', color: 'var(--text-secondary)' }}>
                {order.SHIPPING_SNAPSHOT}
              </p>
              {order.ESTIMATED_DELIVERY_DATE && (
                <div style={{ marginTop: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--green-800)' }}>
                  <Truck size={15} />
                  <span>Estimated Delivery: {formatDate(order.ESTIMATED_DELIVERY_DATE)}</span>
                </div>
              )}
            </div>

            <div style={{ background: 'var(--cream-50)', padding: '1rem', borderRadius: '10px' }}>
              <strong>Payment Summary</strong>
              <div style={{ marginTop: '0.45rem', display: 'flex', justifyContent: 'space-between' }}>
                <span>Subtotal:</span>
                <span>{formatPrice(order.SUBTOTAL_AMOUNT)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Delivery Fee:</span>
                <span>{formatPrice(order.DELIVERY_FEE)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, marginTop: '0.35rem', color: 'var(--green-900)' }}>
                <span>Total:</span>
                <span>{formatPrice(order.TOTAL_AMOUNT)}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="card card-body" style={{ marginBottom: '1.75rem' }}>
          <h2 style={{ fontSize: '1.3rem', marginBottom: '1rem' }}>Ordered Items</h2>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.92rem' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid var(--border)', textAlign: 'left' }}>
                  <th style={{ padding: '0.65rem' }}>Product</th>
                  <th style={{ padding: '0.65rem' }}>Farm</th>
                  <th style={{ padding: '0.65rem' }}>Unit Price</th>
                  <th style={{ padding: '0.65rem' }}>Qty</th>
                  <th style={{ padding: '0.65rem' }}>Line Total</th>
                  {order.ORDER_STATUS === 'DELIVERED' && <th style={{ padding: '0.65rem' }}>Review</th>}
                </tr>
              </thead>
              <tbody>
                {order.items.map((item) => (
                  <tr key={item.ORDER_ITEM_ID} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: '0.65rem', fontWeight: 600 }}>
                      <Link to={`/products/${item.PRODUCT_ID}`}>{item.PRODUCT_NAME}</Link>
                    </td>
                    <td style={{ padding: '0.65rem' }}>{item.FARM_NAME}</td>
                    <td style={{ padding: '0.65rem' }}>
                      {formatPrice(item.UNIT_PRICE)} / {item.UNIT}
                    </td>
                    <td style={{ padding: '0.65rem' }}>{item.QUANTITY}</td>
                    <td style={{ padding: '0.65rem', fontWeight: 600 }}>{formatPrice(item.LINE_TOTAL)}</td>
                    {order.ORDER_STATUS === 'DELIVERED' && (
                      <td style={{ padding: '0.65rem' }}>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() =>
                            setReviewForm({ productId: item.PRODUCT_ID, rating: 5, commentText: '' })
                          }
                        >
                          <Star size={14} /> Write Review
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {reviewForm.productId && (
          <form className="card card-body" style={{ marginBottom: '1.75rem' }} onSubmit={handleSubmitReview}>
            <h3 style={{ marginBottom: '0.75rem' }}>Submit Verified Product Review</h3>
            <div className="grid-2" style={{ gap: '0 1rem' }}>
              <div className="form-group">
                <label className="form-label" htmlFor="rev-rating">Rating (1-5)</label>
                <select
                  id="rev-rating"
                  className="select"
                  value={reviewForm.rating}
                  onChange={(e) => setReviewForm((p) => ({ ...p, rating: e.target.value }))}
                >
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>{n} Stars</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="rev-comment">Comment</label>
                <input
                  id="rev-comment"
                  className="input"
                  required
                  value={reviewForm.commentText}
                  onChange={(e) => setReviewForm((p) => ({ ...p, commentText: e.target.value }))}
                  placeholder="Share freshness and quality feedback..."
                />
              </div>
            </div>
            <div style={{ display: 'flex', gap: '0.6rem' }}>
              <button type="submit" className="btn btn-primary btn-sm" disabled={submittingReview}>
                {submittingReview ? 'Submitting...' : 'Publish Review'}
              </button>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setReviewForm({ productId: null, rating: 5, commentText: '' })}
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {canCancel && (
          <div className="card card-body" style={{ borderColor: '#fecaca' }}>
            <h3 style={{ color: 'var(--red-600)', marginBottom: '0.5rem' }}>Cancel Eligible Order</h3>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginTop: 0 }}>
              Orders can be cancelled while in PLACED or CONFIRMED status. Inventory will be restored automatically.
            </p>
            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              <input
                className="input"
                style={{ flex: 1, minWidth: 220 }}
                placeholder="Optional cancellation reason..."
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
              />
              <button
                type="button"
                className="btn btn-outline"
                style={{ color: 'var(--red-600)', borderColor: '#fecaca' }}
                disabled={cancelling}
                onClick={handleCancelOrder}
              >
                <XCircle size={16} />
                <span>{cancelling ? 'Cancelling...' : 'Cancel Order'}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
