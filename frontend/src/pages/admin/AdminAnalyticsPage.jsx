import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  BarChart3,
  Database,
  DollarSign,
  History,
  ShoppingBag,
  TrendingUp,
} from 'lucide-react';
import { fetchAdminAnalytics, fetchAdminAuditHistory } from '../../services/dashboardService';
import { getApiErrorMessage } from '../../services/apiClient';
import { formatDate, formatPrice } from '../../utils/formatters';
import { paginateItems, statusBadgeClass } from '../../utils/tableUtils';
import AlertBanner from '../../components/common/AlertBanner';
import Loader from '../../components/common/Loader';
import PaginationBar from '../../components/dashboard/PaginationBar';
import StatCard from '../../components/dashboard/StatCard';

export default function AdminAnalyticsPage() {
  const [minFarmerRevenue, setMinFarmerRevenue] = useState('0');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [auditSource, setAuditSource] = useState('ALL');
  const [auditPage, setAuditPage] = useState(1);

  const [analytics, setAnalytics] = useState(null);
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [anData, auditData] = await Promise.all([
        fetchAdminAnalytics({ minFarmerRevenue, startDate, endDate }),
        fetchAdminAuditHistory({ source: auditSource, limit: 80 }),
      ]);
      setAnalytics(anData);
      setAuditLogs(auditData);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load Oracle analytics.'));
    } finally {
      setLoading(false);
    }
  }, [minFarmerRevenue, startDate, endDate, auditSource]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const kpis = analytics?.kpis || {};
  const monthlySales = analytics?.monthlySales || [];
  const maxMonthlyRev = Math.max(1, ...monthlySales.map((m) => Number(m.GROSS_ORDER_TOTAL || 0)));
  const pagedAudit = paginateItems(auditLogs, auditPage, 8);

  return (
    <section className="section">
      <div className="container">
        <div className="section-header">
          <div>
            <Link to="/admin/dashboard" className="btn btn-ghost btn-sm" style={{ marginBottom: '0.5rem', paddingLeft: 0 }}>
              <ArrowLeft size={16} /> Back to Admin Console
            </Link>
            <span className="eyebrow">
              <Database size={14} /> Oracle 26ai PL/SQL & Analytical Views
            </span>
            <h1 className="section-title" style={{ marginBottom: '0.2rem' }}>
              Oracle Sales & Inventory Analytics
            </h1>
            <p className="section-subtitle">
              Live aggregations computed directly inside Oracle using Stored Procedures, Functions, Views, Triggers, and GROUP BY / HAVING
            </p>
          </div>
          <button type="button" className="btn btn-primary btn-sm" onClick={loadAnalytics}>
            Refresh Reports
          </button>
        </div>

        <div className="card card-body" style={{ marginBottom: '1.75rem' }}>
          <div className="grid-4" style={{ alignItems: 'end' }}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" htmlFor="an-start">Daily Report Start</label>
              <input id="an-start" type="date" className="input" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" htmlFor="an-end">Daily Report End</label>
              <input id="an-end" type="date" className="input" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" htmlFor="an-minrev">Min Farmer Revenue (HAVING ৳)</label>
              <input
                id="an-minrev"
                type="number"
                min="0"
                className="input"
                value={minFarmerRevenue}
                onChange={(e) => setMinFarmerRevenue(e.target.value)}
              />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" htmlFor="an-audit">Audit Trail Source</label>
              <select
                id="an-audit"
                className="select"
                value={auditSource}
                onChange={(e) => { setAuditSource(e.target.value); setAuditPage(1); }}
              >
                <option value="ALL">All Audit Triggers</option>
                <option value="STOCK_AUDIT">STOCK_LOGS (TRG_INVENTORY_STOCK_AUDIT)</option>
                <option value="ENTITY_AUDIT">AUDIT_LOGS (Orders & Products)</option>
              </select>
            </div>
          </div>
        </div>

        <AlertBanner type="error" message={error} />

        {loading ? (
          <Loader message="Executing Oracle analytics queries and REF CURSORs..." />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
            <div className="grid-4">
              <StatCard icon={DollarSign} label="Current Month Revenue" value={formatPrice(kpis.CURRENT_MONTH_REVENUE)} hint="FN_GET_MONTHLY_REVENUE" />
              <StatCard icon={TrendingUp} label="Lifetime Gross Revenue" value={formatPrice(kpis.LIFETIME_REVENUE)} hint="Non-cancelled orders" />
              <StatCard icon={ShoppingBag} label="Active / Completed Orders" value={kpis.ACTIVE_ORDERS || 0} hint="Live Oracle count" />
              <StatCard icon={BarChart3} label="Avg Order Value" value={formatPrice(kpis.AVG_ORDER_VALUE)} hint="SQL AVG(TOTAL_AMOUNT)" />
            </div>

            <div className="grid-2" style={{ alignItems: 'start' }}>
              <div className="card card-body">
                <h2 style={{ fontSize: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <BarChart3 size={18} color="#2d6a4f" /> Monthly Sales Analytics (VW_MONTHLY_SALES_ANALYTICS)
                </h2>
                {monthlySales.length === 0 ? (
                  <AlertBanner type="info" message="No monthly sales recorded yet." />
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                    {monthlySales.map((m) => {
                      const pct = Math.max(8, Math.round((Number(m.GROSS_ORDER_TOTAL) / maxMonthlyRev) * 100));
                      return (
                        <div key={m.SALE_MONTH}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.88rem', marginBottom: '0.25rem' }}>
                            <strong>{m.SALE_MONTH}</strong>
                            <span>
                              {m.TOTAL_ORDERS} order(s) • {m.TOTAL_UNITS_SOLD} units •{' '}
                              <strong>{formatPrice(m.GROSS_ORDER_TOTAL)}</strong>
                            </span>
                          </div>
                          <div style={{ height: 10, background: 'var(--green-50)', borderRadius: 999, overflow: 'hidden' }}>
                            <div style={{ width: `${pct}%`, height: '100%', background: 'linear-gradient(90deg, var(--green-800), var(--green-600))' }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="card card-body">
                <h2 style={{ fontSize: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Award size={18} color="#2d6a4f" /> Category Revenue Breakdown (VW_CATEGORY_SALES_SUMMARY)
                </h2>
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem' }}>
                    <thead>
                      <tr style={{ borderBottom: '2px solid var(--border)', textAlign: 'left' }}>
                        <th style={{ padding: '0.5rem' }}>Category</th>
                        <th style={{ padding: '0.5rem' }}>Products</th>
                        <th style={{ padding: '0.5rem' }}>Units Sold</th>
                        <th style={{ padding: '0.5rem' }}>Revenue</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(analytics?.categorySales || []).map((c) => (
                        <tr key={c.CATEGORY_ID} style={{ borderBottom: '1px solid var(--border)' }}>
                          <td style={{ padding: '0.5rem', fontWeight: 600 }}>{c.CATEGORY_NAME}</td>
                          <td style={{ padding: '0.5rem' }}>{c.PRODUCT_COUNT}</td>
                          <td style={{ padding: '0.5rem' }}>{c.UNITS_SOLD}</td>
                          <td style={{ padding: '0.5rem', fontWeight: 600 }}>{formatPrice(c.CATEGORY_REVENUE)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <div className="grid-2" style={{ alignItems: 'start' }}>
              <div className="card card-body">
                <h2 style={{ fontSize: '1.25rem' }}>
                  Farmer-Wise Sales Report (SP_GET_FARMER_PERFORMANCE_HAVING)
                </h2>
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem' }}>
                    <thead>
                      <tr style={{ borderBottom: '2px solid var(--border)', textAlign: 'left' }}>
                        <th style={{ padding: '0.55rem' }}>Farm</th>
                        <th style={{ padding: '0.55rem' }}>Location</th>
                        <th style={{ padding: '0.55rem' }}>Orders</th>
                        <th style={{ padding: '0.55rem' }}>Units</th>
                        <th style={{ padding: '0.55rem' }}>Revenue</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(analytics?.farmerSales || []).map((f) => (
                        <tr key={f.FARMER_ID} style={{ borderBottom: '1px solid var(--border)' }}>
                          <td style={{ padding: '0.55rem', fontWeight: 600 }}>{f.FARM_NAME}</td>
                          <td style={{ padding: '0.55rem' }}>{f.FARM_LOCATION}</td>
                          <td style={{ padding: '0.55rem' }}>{f.ORDER_COUNT}</td>
                          <td style={{ padding: '0.55rem' }}>{f.TOTAL_UNITS_SOLD}</td>
                          <td style={{ padding: '0.55rem', fontWeight: 600 }}>{formatPrice(f.GROSS_REVENUE)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="card card-body">
                <h2 style={{ fontSize: '1.25rem' }}>
                  Top Selling Products (VW_TOP_SELLING_PRODUCTS)
                </h2>
                {(analytics?.topProducts || []).length === 0 ? (
                  <AlertBanner type="info" message="No product sales recorded yet." />
                ) : (
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem' }}>
                      <thead>
                        <tr style={{ borderBottom: '2px solid var(--border)', textAlign: 'left' }}>
                          <th style={{ padding: '0.55rem' }}>Rank</th>
                          <th style={{ padding: '0.55rem' }}>Product</th>
                          <th style={{ padding: '0.55rem' }}>Units Sold</th>
                          <th style={{ padding: '0.55rem' }}>Rating</th>
                          <th style={{ padding: '0.55rem' }}>Revenue</th>
                        </tr>
                      </thead>
                      <tbody>
                        {analytics.topProducts.map((p) => (
                          <tr key={p.PRODUCT_ID} style={{ borderBottom: '1px solid var(--border)' }}>
                            <td style={{ padding: '0.55rem', fontWeight: 700 }}>#{p.SALES_RANK}</td>
                            <td style={{ padding: '0.55rem' }}>
                              <strong>{p.PRODUCT_NAME}</strong>
                              <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>{p.FARM_NAME}</div>
                            </td>
                            <td style={{ padding: '0.55rem' }}>{p.TOTAL_UNITS_SOLD} {p.UNIT}</td>
                            <td style={{ padding: '0.55rem' }}>★ {Number(p.AVG_RATING || 0).toFixed(1)}</td>
                            <td style={{ padding: '0.55rem', fontWeight: 600 }}>{formatPrice(p.TOTAL_REVENUE)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>

            <div className="card card-body">
              <h2 style={{ fontSize: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <AlertTriangle size={18} color="#d97706" /> Low Stock & Reorder Report (VW_LOW_STOCK_REPORT)
              </h2>
              {(analytics?.lowStock || []).length === 0 ? (
                <AlertBanner type="success" message="All products are adequately stocked above reorder levels." />
              ) : (
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem' }}>
                    <thead>
                      <tr style={{ borderBottom: '2px solid var(--border)', textAlign: 'left' }}>
                        <th style={{ padding: '0.55rem' }}>SKU</th>
                        <th style={{ padding: '0.55rem' }}>Product</th>
                        <th style={{ padding: '0.55rem' }}>Farm</th>
                        <th style={{ padding: '0.55rem' }}>Available</th>
                        <th style={{ padding: '0.55rem' }}>Reorder Level</th>
                        <th style={{ padding: '0.55rem' }}>Shortage</th>
                        <th style={{ padding: '0.55rem' }}>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {analytics.lowStock.map((ls) => (
                        <tr key={ls.PRODUCT_ID} style={{ borderBottom: '1px solid var(--border)' }}>
                          <td style={{ padding: '0.55rem' }}>{ls.SKU}</td>
                          <td style={{ padding: '0.55rem', fontWeight: 600 }}>{ls.PRODUCT_NAME}</td>
                          <td style={{ padding: '0.55rem' }}>{ls.FARM_NAME} ({ls.FARMER_EMAIL})</td>
                          <td style={{ padding: '0.55rem' }}>{ls.QUANTITY_AVAILABLE}</td>
                          <td style={{ padding: '0.55rem' }}>{ls.REORDER_LEVEL}</td>
                          <td style={{ padding: '0.55rem', fontWeight: 600, color: 'var(--red-600)' }}>{ls.SHORTAGE_QTY}</td>
                          <td style={{ padding: '0.55rem' }}>
                            <span className={`badge ${statusBadgeClass(ls.STOCK_STATUS)}`}>{ls.STOCK_STATUS}</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="card card-body">
              <h2 style={{ fontSize: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <History size={18} color="#2d6a4f" /> Database Trigger Audit History (STOCK_LOGS & AUDIT_LOGS)
              </h2>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.86rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '2px solid var(--border)', textAlign: 'left' }}>
                      <th style={{ padding: '0.55rem' }}>Timestamp</th>
                      <th style={{ padding: '0.55rem' }}>Source</th>
                      <th style={{ padding: '0.55rem' }}>Target</th>
                      <th style={{ padding: '0.55rem' }}>Event</th>
                      <th style={{ padding: '0.55rem' }}>Old → New</th>
                      <th style={{ padding: '0.55rem' }}>Details</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pagedAudit.pagedItems.map((log, idx) => (
                      <tr key={`${log.AUDIT_SOURCE}-${log.TARGET_ID}-${idx}`} style={{ borderBottom: '1px solid var(--border)' }}>
                        <td style={{ padding: '0.55rem' }}>{formatDate(log.CREATED_AT)}</td>
                        <td style={{ padding: '0.55rem' }}>
                          <span className="badge badge-green">{log.AUDIT_SOURCE}</span>
                        </td>
                        <td style={{ padding: '0.55rem' }}>{log.TARGET_TYPE} #{log.TARGET_ID}</td>
                        <td style={{ padding: '0.55rem', fontWeight: 600 }}>{log.EVENT_NAME}</td>
                        <td style={{ padding: '0.55rem' }}>
                          {log.OLD_VALUE ?? '—'} → {log.NEW_VALUE ?? '—'}
                        </td>
                        <td style={{ padding: '0.55rem', color: 'var(--text-secondary)' }}>{log.DETAILS}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <PaginationBar
                currentPage={pagedAudit.page}
                totalItems={auditLogs.length}
                pageSize={8}
                onPageChange={setAuditPage}
              />
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
