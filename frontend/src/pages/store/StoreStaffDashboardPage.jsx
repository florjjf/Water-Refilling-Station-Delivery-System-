import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { storeService } from '../../api/storeService';
import { reportService } from '../../api/reportService';
import { formatPeso } from '../../config/constants';

export function StoreStaffDashboardPage() {
  const [store] = useState(() => storeService.getActiveStore());
  const [stats, setStats] = useState(null);

  useEffect(() => {
    reportService.getDashboardStats().then(setStats).catch(() => null);
  }, []);

  return (
    <div className="store-staff-dashboard">
      <div className="page-head">
        <div>
          <h1>Store Staff — {store?.name || 'AguaVita Store'}</h1>
          <p className="sub">
            {store?.barangay ? `${store.barangay}, Malaybalay City` : 'Store Operations'} · Manage riders, products, orders, and E-wallet QR.
          </p>
        </div>
        <div className="actions">
          <Link to="/store-staff/orders/new" className="btn">+ New Order</Link>
        </div>
      </div>

      <section className="stats">
        <article className="card stat"><div><span>Total Orders</span><b>{stats?.total_orders ?? 0}</b></div></article>
        <article className="card stat"><div><span>Pending Deliveries</span><b>{stats?.pending_deliveries ?? 0}</b></div></article>
        <article className="card stat"><div><span>Collected</span><b>{formatPeso(stats?.total_collected ?? 0)}</b></div></article>
        <article className="card stat"><div><span>Balance Due</span><b>{formatPeso(stats?.outstanding_balance ?? 0)}</b></div></article>
      </section>
    </div>
  );
}
