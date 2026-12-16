import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { storeService } from '../../api/storeService';
import { BrandLogo } from '../../components/common/BrandLogo';
import { ThemeToggle } from '../../components/common/ThemeToggle';
import { Icon } from '../../components/common/Icon';

export function RoleSelectPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [myStore, setMyStore] = useState(null);
  const [checkingStore, setCheckingStore] = useState(true);

  useEffect(() => {
    let active = true;
    storeService
      .getMyStore()
      .then((store) => {
        if (active) setMyStore(store || null);
      })
      .catch(() => {
        if (active) setMyStore(null);
      })
      .finally(() => {
        if (active) setCheckingStore(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const roles = [
    {
      key: 'customer',
      title: 'Customer',
      desc: 'Browse nearest water refilling stores in Malaybalay City, add gallons to cart, checkout & track GPS.',
      icon: 'shopping-bag',
      path: '/marketplace',
    },
    {
      key: 'seller',
      title: myStore ? `Seller — View Store (${myStore.name})` : 'Seller — Open a Store',
      desc: myStore
        ? 'Manage your water refilling store, orders, deliveries, inventory, and sales.'
        : 'Open your own online water refilling store on AguaVita Marketplace.',
      icon: 'droplet',
      path: myStore ? '/staff/dashboard' : '/open-store',
    },
    {
      key: 'staff',
      title: 'Staff',
      desc: 'Cashier, Dispatcher, or Auditor operations: process orders, payments, customers & reports.',
      icon: 'users',
      path: '/staff/dashboard',
    },
    {
      key: 'rider',
      title: 'Rider',
      desc: 'View assigned deliveries, share live GPS location, scan Order QR codes & track earnings.',
      icon: 'truck',
      path: '/rider/dashboard',
    },
    {
      key: 'admin',
      title: 'Admin / Owner',
      desc: 'Full platform & station administration, staff roles, payroll, and system settings.',
      icon: 'shield',
      path: '/admin/dashboard',
    },
  ];

  return (
    <div style={{ minHeight: '100vh', padding: '2rem 1.25rem', maxWidth: '1040px', margin: '0 auto' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
        <BrandLogo size={38} subtitle="Online Water Refilling Marketplace" />
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <span style={{ color: 'var(--text-muted)', fontSize: '0.92rem' }}>
            Signed in as <strong>{user?.full_name || user?.email}</strong>
          </span>
          <ThemeToggle />
          <button type="button" className="btn-outline" onClick={logout}>
            Sign Out
          </button>
        </div>
      </header>

      <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
        <h1 style={{ marginBottom: '0.4rem' }}>What are you?</h1>
        <p className="sub">
          Choose how you want to use AguaVita today{user?.barangay ? ` · Your location: ${user.barangay}, Malaybalay City` : ''}.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1rem' }}>
        {roles.map((r) => (
          <button
            key={r.key}
            type="button"
            className="card"
            onClick={() => navigate(r.path)}
            style={{
              textAlign: 'left',
              padding: '1.35rem',
              cursor: 'pointer',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.65rem',
              border: '1px solid var(--border-color)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
              <span
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 10,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: 'var(--primary-soft, rgba(2,132,199,0.12))',
                  color: 'var(--primary, #0284c7)',
                }}
              >
                <Icon name={r.icon} size={20} />
              </span>
              <strong style={{ fontSize: '1.08rem' }}>
                {r.key === 'seller' && checkingStore ? 'Seller — Checking Store...' : r.title}
              </strong>
            </div>
            <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.92rem', lineHeight: 1.45 }}>
              {r.desc}
            </p>
          </button>
        ))}
      </div>
    </div>
  );
}
