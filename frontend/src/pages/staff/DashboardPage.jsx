import { useState, useEffect } from 'react';
import { reportService } from '../../api/reportService';
import { useToast } from '../../hooks/useToast';
import { formatPeso } from '../../config/constants';

export function DashboardPage() {
  const [stats, setStats] = useState(null);
  const [recentOrders, setRecentOrders] = useState([]);
  const [recentDeliveries, setRecentDeliveries] = useState([]);
  const [loading, setLoading] = useState(true);
  const { show } = useToast();

  useEffect(() => {
    Promise.all([
      reportService.getDashboardStats(),
      reportService.getRecentOrders(5),
      reportService.getRecentDeliveries(5),
    ])
      .then(([s, o, d]) => {
        setStats(s);
        setRecentOrders(o || []);
        setRecentDeliveries(d || []);
      })
      .catch((error) => show(error.message || 'Failed to load dashboard data.', 'error'))
      .finally(() => setLoading(false));
  }, [show]);

  if (loading) return <div className="loading">Loading...</div>;

  return (
    <div className="dashboard-page">
      <div className="page-head">
        <div>
          <h1>Station overview</h1>
          <p className="sub">A clear view of orders, deliveries, and collections.</p>
        </div>
        <div className="actions">
          <a href="/staff/orders/new" className="btn">
            <span>+</span> New order
          </a>
        </div>
      </div>

      <section className="stats">
        <article className="card stat">
          <div>
            <span>Total orders</span>
            <b>{stats?.total_orders ?? '–'}</b>
            <small>All time</small>
          </div>
        </article>
        <article className="card stat">
          <div>
            <span>Delivered deliveries</span>
            <b>{stats?.delivered_deliveries ?? '–'}</b>
            <small>All time</small>
          </div>
        </article>
        <article className="card stat">
          <div>
            <span>Total collected</span>
            <b>{formatPeso(stats?.total_collected)}</b>
            <small>All recorded payments</small>
          </div>
        </article>
        <article className="card stat">
          <div>
            <span>Outstanding balance</span>
            <b>{formatPeso(stats?.outstanding_balance)}</b>
            <small>customers with unpaid balances</small>
          </div>
        </article>
      </section>

      <div className="grid-2">
        <section className="card">
          <div className="card-head">
            <div>
              <h3>Recent orders</h3>
              <small>Latest orders in the system</small>
            </div>
            <a href="/staff/orders" className="link">View all orders &rarr;</a>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>Customer</th>
                  <th>Gallons</th>
                  <th>Amount</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recentOrders.map((o) => (
                  <tr key={o._id}>
                    <td>#{o.order_number}</td>
                    <td>{o.customer_id?.name || '–'}</td>
                    <td>{o.totalGallons}</td>
                    <td>{formatPeso(o.total)}</td>
                    <td>{o.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="card">
          <div className="card-head">
            <div>
              <h3>Recent deliveries</h3>
              <small>Latest delivery assignments</small>
            </div>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Delivery ID</th>
                  <th>Customer</th>
                  <th>Rider</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recentDeliveries.map((d) => (
                  <tr key={d._id}>
                    <td>#{d.delivery_number}</td>
                    <td>{d.customer_id?.name || '–'}</td>
                    <td>{d.rider_id?.full_name || 'Unassigned'}</td>
                    <td>{d.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
