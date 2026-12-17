import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { storeService } from '../../api/storeService';
import { reportService } from '../../api/reportService';
import { formatPeso } from '../../config/constants';
import { useToast } from '../../hooks/useToast';
import { StatusTag } from '../../components/common/UI';

export function StoreOwnerDashboardPage() {
  const { show } = useToast();
  const [store, setStore] = useState(() => storeService.getActiveStore());
  const [stats, setStats] = useState(null);
  const [masterCode, setMasterCode] = useState(store?.access_code || '123456');
  const [savingCode, setSavingCode] = useState(false);

  useEffect(() => {
    Promise.all([
      storeService.getMyStore().catch(() => null),
      reportService.getDashboardStats().catch(() => null),
    ]).then(([myStore, dashStats]) => {
      if (myStore) {
        setStore(myStore);
        storeService.setActiveStore(myStore);
        if (myStore.access_code) setMasterCode(myStore.access_code);
      }
      if (dashStats) setStats(dashStats);
    });
  }, []);

  const handleSaveMasterCode = async (e) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(masterCode.trim())) {
      show('Master code must be exactly 6 digits.', 'error');
      return;
    }
    if (!store?.store_id) {
      show('No database store linked yet.', 'error');
      return;
    }
    setSavingCode(true);
    try {
      const updated = await storeService.updateStore(store.store_id, { access_code: masterCode.trim() });
      setStore(updated);
      storeService.setActiveStore(updated);
      show('Master 6-digit store code updated!', 'success');
    } catch (err) {
      show(err?.message || 'Unable to update master code.', 'error');
    } finally {
      setSavingCode(false);
    }
  };

  return (
    <div className="store-owner-dashboard">
      <div className="page-head">
        <div>
          <h1>{store?.name || 'Store Owner Dashboard'}</h1>
          <p className="sub">
            {store?.barangay ? `${store.barangay}, Malaybalay City` : 'Your Store Management Console'}
            {store?.bir_id ? ` · BIR ID: ${store.bir_id}` : ''}
          </p>
        </div>
        <div className="actions" style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <Link to="/store-owner/orders/new" className="btn">+ New Order</Link>
          <Link to="/store-owner/settings" className="btn-outline">Store &amp; QR Settings</Link>
        </div>
      </div>

      <section className="stats">
        <article className="card stat"><div><span>Store Status</span><b><StatusTag status={store?.is_active === false ? 'Inactive' : 'Active'} /></b></div></article>
        <article className="card stat"><div><span>Total Orders</span><b>{stats?.total_orders ?? 0}</b></div></article>
        <article className="card stat"><div><span>Deliveries</span><b>{stats?.total_deliveries ?? 0}</b></div></article>
        <article className="card stat"><div><span>Collected</span><b>{formatPeso(stats?.total_collected ?? 0)}</b></div></article>
      </section>

      <section className="card" style={{ padding: '1.1rem', marginBottom: '1rem' }}>
        <h3 style={{ marginTop: 0 }}>Master 6-Digit Store Access Code</h3>
        <p className="sub" style={{ marginTop: 0 }}>
          Share this 6-digit code with your <strong>Store Staff</strong> and <strong>Store Riders</strong> so they can sign in to your store.
        </p>
        <form onSubmit={handleSaveMasterCode} style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <input
            type="text"
            maxLength={6}
            value={masterCode}
            onChange={(e) => setMasterCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            placeholder="6-digit code"
            style={{ width: 150, fontSize: '1.15rem', fontWeight: 700, letterSpacing: '3px', textAlign: 'center' }}
          />
          <button type="submit" className="btn" disabled={savingCode}>
            {savingCode ? 'Saving...' : 'Save 6-Digit Code'}
          </button>
        </form>
      </section>
    </div>
  );
}
