import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { reportService } from '../../api/reportService';
import { formatPeso } from '../../config/constants';

export function AdminDashboardPage() {
  const [stats, setStats] = useState(null);
  const [recentOrders, setRecentOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([reportService.getDashboardStats(), reportService.getRecentOrders(5)])
      .then(([dashboardStats, orders]) => {
        if (!active) return;
        setStats(dashboardStats);
        setRecentOrders(orders || []);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message || 'Unable to load the admin dashboard.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  return (
    <div className="admin-dashboard-page">
      <div className="page-head">
        <div>
          <h1>Admin dashboard</h1>
          <p className="sub">System administration overview.</p>
        </div>
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <section className="stats">
        <article className="card stat"><div><span>Total orders</span><b>{loading ? '…' : stats?.total_orders ?? 0}</b></div></article>
        <article className="card stat"><div><span>Total deliveries</span><b>{loading ? '…' : stats?.total_deliveries ?? 0}</b></div></article>
        <article className="card stat"><div><span>Collected</span><b>{loading ? '…' : formatPeso(stats?.total_collected)}</b></div></article>
        <article className="card stat"><div><span>Outstanding balance</span><b>{loading ? '…' : formatPeso(stats?.outstanding_balance)}</b></div></article>
      </section>
      <section className="card flush">
        <div className="card-head">
          <h3>Recent orders</h3>
          <Link to="/admin/orders" className="link">View all orders &rarr;</Link>
        </div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Order</th><th>Customer</th><th>Gallons</th><th>Total</th><th>Status</th></tr></thead>
            <tbody>
              {!loading && recentOrders.map((order) => (
                <tr key={order.id}>
                  <td>#{order.order_number}</td>
                  <td>{order.customerName}</td>
                  <td>{order.totalGallons}</td>
                  <td>{formatPeso(order.total)}</td>
                  <td>{order.status}</td>
                </tr>
              ))}
              {loading && <tr><td colSpan="5">Loading orders…</td></tr>}
              {!loading && !error && !recentOrders.length && <tr><td colSpan="5">No orders found.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
