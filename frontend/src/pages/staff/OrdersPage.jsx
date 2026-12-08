import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { orderService } from '../../api/orderService';
import { useAuth } from '../../hooks/useAuth';
import { formatPeso } from '../../config/constants';
import { formatFullDateTime } from '../../utils/normalizers';
import { exportFormalPdf } from '../../utils/pdfExport';

export function OrdersPage() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const basePath = pathname.startsWith('/admin') ? '/admin' : '/staff';
  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState({});
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    orderService.listOrders({ page, limit: 6, status: filter === 'all' ? undefined : filter, search: query })
      .then((result) => {
        if (!active) return;
        setOrders(result.orders || []);
        setPagination(result.pagination || {});
      })
      .catch((requestError) => {
        if (active) setError(requestError.message || 'Unable to load orders.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [filter, query, page]);

  const filtered = orders.filter((o) =>
    (filter === 'all' || o.status === filter) &&
    (!query || (o.order_number || '').toLowerCase().includes(query.toLowerCase()) || (o.customer_id?.name || '').toLowerCase().includes(query.toLowerCase()))
  );

  const statusTagClass = { Pending: 'amber', 'Out for delivery': 'blue', Delivered: 'green', Cancelled: 'gray' };
  const totalPages = Math.max(1, Number(pagination.total_pages || 1));

  return (
    <div className="orders-page">
      <div className="page-head">
        <div>
          <h1>Orders</h1>
          <p className="sub">Record water orders and keep every delivery moving.</p>
        </div>
        <div className="actions">
          <button
            className="btn-outline"
            disabled={!filtered.length}
            onClick={() =>
              exportFormalPdf({
                filename: 'orders-report.pdf',
                title: 'Orders Summary Report',
                period: `Filter: ${filter === 'all' ? 'All Orders' : filter}`,
                preparedBy: user?.full_name || user?.email || 'Station Staff',
                columns: ['Order #', 'Customer', 'Gallons', 'Total', 'Status', 'Created'],
                rows: filtered.map((o) => [
                  `#${o.order_number}`,
                  o.customerName,
                  String(o.totalGallons),
                  formatPeso(o.total),
                  o.status,
                  formatFullDateTime(o.created_at),
                ]),
                totals: [
                  { label: 'Total Orders', value: String(filtered.length) },
                  {
                    label: 'Total Amount',
                    value: formatPeso(filtered.reduce((s, o) => s + Number(o.total || 0), 0)),
                  },
                ],
              })
            }
          >
            Export PDF
          </button>
          <Link to="/staff/orders/new" className="btn">+ New order</Link>
        </div>
      </div>

      <section className="stats">
        <article className="card stat"><div><span>Total orders</span><b>{pagination.total || 0}</b></div></article>
        <article className="card stat"><div><span>Awaiting dispatch</span><b>{filtered.filter((o) => o.status === 'Pending').length}</b></div></article>
        <article className="card stat"><div><span>Out for delivery</span><b>{filtered.filter((o) => o.status === 'Out for delivery').length}</b></div></article>
        <article className="card stat"><div><span>Delivered today</span><b>{filtered.filter((o) => o.status === 'Delivered').length}</b></div></article>
      </section>

      <div className="toolbar">
        <div className="chips">
          <button className={`chip ${filter === 'all' ? 'on' : ''}`} onClick={() => { setPage(1); setFilter('all'); }}>All orders</button>
          <button className={`chip ${filter === 'Pending' ? 'on' : ''}`} onClick={() => { setPage(1); setFilter('Pending'); }}>Pending</button>
          <button className={`chip ${filter === 'Out for delivery' ? 'on' : ''}`} onClick={() => { setPage(1); setFilter('Out for delivery'); }}>Out for delivery</button>
          <button className={`chip ${filter === 'Delivered' ? 'on' : ''}`} onClick={() => { setPage(1); setFilter('Delivered'); }}>Delivered</button>
        </div>
        <div className="toolbar-right">
          <input className="plain" type="search" placeholder="Search order number" value={query} onChange={(e) => { setPage(1); setQuery(e.target.value); }} />
        </div>
      </div>

      <section className="card flush">
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="table-wrap">
          <table className="roomy">
            <thead>
              <tr>
                <th>Order / time</th>
                <th>Customer</th>
                <th>Gallons</th>
                <th>Total</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {!loading && filtered.map((o) => (
                <tr key={o._id}>
                  <td>
                    <strong>#{o.order_number}</strong>
                    <br />
                    <small>{formatFullDateTime(o.created_at)}</small>
                  </td>
                  <td>{o.customerName || '–'}</td>
                  <td>{o.totalGallons}</td>
                  <td>{formatPeso(o.total)}</td>
                  <td><span className={`tag ${statusTagClass[o.status] || ''}`}>{o.status}</span></td>
                  <td><Link to={`${basePath}/orders/${o._id}`} className="action-link">View order</Link></td>
                </tr>
              ))}
              {loading && <tr><td colSpan="6">Loading orders…</td></tr>}
              {!loading && !error && !filtered.length && <tr><td colSpan="6">No orders found.</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="pager">
          <small>{pagination.total || 0} records</small>
          <div>
            <button className="btn-outline" disabled={page <= 1 || loading} onClick={() => setPage((current) => current - 1)}>Previous</button>
            <span className="pg">{page} / {totalPages}</span>
            <button className="btn-outline" disabled={page >= totalPages || loading} onClick={() => setPage((current) => current + 1)}>Next</button>
          </div>
        </div>
      </section>
    </div>
  );
}
