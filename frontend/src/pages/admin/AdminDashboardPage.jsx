import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { reportService } from '../../api/reportService';
import { storeService } from '../../api/storeService';
import { authService } from '../../api/authService';
import { customerService } from '../../api/customerService';
import { riderService } from '../../api/riderService';
import { formatPeso } from '../../config/constants';
import { StatusTag } from '../../components/common/UI';

export function AdminDashboardPage() {
  const [stats, setStats] = useState(null);
  const [stores, setStores] = useState([]);
  const [counts, setCounts] = useState({ sellers: 0, customers: 0, riders: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([
      reportService.getDashboardStats().catch(() => null),
      storeService.listStores().catch(() => []),
      authService.listUsers().catch(() => []),
      customerService.listCustomers({ limit: 1 }).catch(() => ({ pagination: { total: 0 } })),
      riderService.listRiders({ limit: 1 }).catch(() => ({ pagination: { total: 0 } })),
    ])
      .then(([dashboardStats, storeList, usersList, custRes, riderRes]) => {
        if (!active) return;
        setStats(dashboardStats);
        setStores(Array.isArray(storeList) ? storeList : []);
        const sellers = (usersList || []).filter((u) => ['owner', 'staff'].includes(u.role)).length;
        setCounts({
          sellers,
          customers: custRes?.pagination?.total ?? (custRes?.customers?.length || 0),
          riders: riderRes?.pagination?.total ?? (riderRes?.riders?.length || 0),
        });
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
          <h1>System Overview</h1>
          <p className="sub">Platform-wide visibility across all stores, sellers, customers, riders, and revenue.</p>
        </div>
        <div className="actions">
          <Link to="/admin/stores" className="btn">Manage All Stores</Link>
        </div>
      </div>

      {error && <p className="form-error" role="alert">{error}</p>}

      <section className="stats">
        <article className="card stat"><div><span>Total Stores</span><b>{loading ? '…' : stores.length}</b></div></article>
        <article className="card stat"><div><span>Sellers &amp; Staff</span><b>{loading ? '…' : counts.sellers}</b></div></article>
        <article className="card stat"><div><span>All Customers</span><b>{loading ? '…' : counts.customers}</b></div></article>
        <article className="card stat"><div><span>All Riders</span><b>{loading ? '…' : counts.riders}</b></div></article>
        <article className="card stat"><div><span>Platform Collected</span><b>{loading ? '…' : formatPeso(stats?.total_collected ?? 0)}</b></div></article>
      </section>

      <section className="card flush">
        <div className="card-head">
          <h3>Registered Water Refilling Stores</h3>
          <Link to="/admin/stores" className="link">Moderate / Edit Stores &rarr;</Link>
        </div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Store Name</th><th>BIR (Store) ID</th><th>Barangay</th><th>Status</th></tr></thead>
            <tbody>
              {!loading && stores.slice(0, 6).map((s) => (
                <tr key={s.store_id}>
                  <td><strong>{s.name}</strong></td>
                  <td>{s.bir_id || '—'}</td>
                  <td>{s.barangay}</td>
                  <td><StatusTag status={s.is_active === false ? 'Inactive' : 'Active'} /></td>
                </tr>
              ))}
              {loading && <tr><td colSpan="4">Loading stores…</td></tr>}
              {!loading && !stores.length && <tr><td colSpan="4">No stores found.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
