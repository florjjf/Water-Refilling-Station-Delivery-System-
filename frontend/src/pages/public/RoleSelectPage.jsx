import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { authService } from '../../api/authService';
import { storeService } from '../../api/storeService';
import { useToast } from '../../hooks/useToast';
import { BrandLogo } from '../../components/common/BrandLogo';
import { ThemeToggle } from '../../components/common/ThemeToggle';
import { Modal } from '../../components/common/UI';
import { Icon } from '../../components/common/Icon';

export function RoleSelectPage() {
  const { user, logout, updateSession } = useAuth();
  const { show } = useToast();
  const navigate = useNavigate();

  const [myStore, setMyStore] = useState(null);
  const [stores, setStores] = useState([]);
  const [checkingStore, setCheckingStore] = useState(true);

  const [storeGateRole, setStoreGateRole] = useState(null); // 'store_owner' | 'store_staff' | 'store_rider'
  const [selectedStoreId, setSelectedStoreId] = useState('');
  const [masterCode, setMasterCode] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [gateError, setGateError] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([
      storeService.getMyStore().catch(() => null),
      storeService.listStores().catch(() => []),
    ])
      .then(([own, all]) => {
        if (!active) return;
        setMyStore(own || null);
        const list = Array.isArray(all) ? all : [];
        setStores(list);
        if (own?.store_id) setSelectedStoreId(own.store_id);
        else if (list.length > 0) setSelectedStoreId(list[0].store_id);
      })
      .finally(() => {
        if (active) setCheckingStore(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const openStoreGate = (roleKey) => {
    setStoreGateRole(roleKey);
    setMasterCode('');
    setGateError('');
    if (roleKey === 'store_owner' && myStore?.store_id) {
      setSelectedStoreId(myStore.store_id);
    }
  };

  const handleEnterStore = async (e) => {
    e.preventDefault();
    const chosen = stores.find((s) => String(s.store_id) === String(selectedStoreId));
    if (!chosen) {
      setGateError('Please select a store.');
      return;
    }

    // Store Owner who owns this store can enter directly (after ensuring owner role); otherwise verify 6-digit master code
    const ownsSelected = myStore && String(myStore.store_id) === String(chosen.store_id);
    if (storeGateRole === 'store_owner' && ownsSelected) {
      await enterDirectRole('owner', '/store-owner/dashboard', chosen);
      return;
    }

    setVerifying(true);
    setGateError('');
    try {
      const res = await storeService.verifyStoreCode(chosen.store_id, masterCode, storeGateRole);
      if (res?.user || res?.token) {
        updateSession({ user: res.user, token: res.token });
      }
      storeService.setActiveStore(res?.store || chosen);
      show(`Signed in to ${chosen.name}`, 'success');
      if (storeGateRole === 'store_owner') navigate('/store-owner/dashboard');
      else if (storeGateRole === 'store_staff') navigate('/store-staff/dashboard');
      else navigate('/store-rider/dashboard');
    } catch (err) {
      setGateError(err?.message || 'Invalid 6-digit master store code.');
    } finally {
      setVerifying(false);
    }
  };

  const enterDirectRole = async (targetRole, path, activeStoreObj = null) => {
    try {
      const res = await authService.switchRole(targetRole);
      if (res?.user || res?.token) {
        updateSession({ user: res.user, token: res.token });
      }
    } catch {
      // Fallback if already on that role
    }
    if (activeStoreObj) storeService.setActiveStore(activeStoreObj);
    navigate(path);
  };

  const roles = [
    {
      key: 'customer',
      title: 'Customer',
      desc: 'Browse nearest water refilling stores in Malaybalay City, add to cart, checkout & track orders.',
      icon: 'shopping-bag',
      onClick: () => enterDirectRole('customer', '/marketplace'),
    },
    {
      key: 'open_or_view',
      title: myStore ? `Seller — View Store (${myStore.name})` : 'Seller — Open a Store',
      desc: myStore
        ? 'Go straight to your Store Owner Dashboard.'
        : 'Open your own online water refilling store with BIR ID & 6-digit master code.',
      icon: 'droplet',
      onClick: () => {
        if (myStore) {
          enterDirectRole('owner', '/store-owner/dashboard', myStore);
        } else {
          navigate('/open-store');
        }
      },
    },
    {
      key: 'store_owner',
      title: 'Store Owner',
      desc: 'Select your store, manage everything, and set the 6-digit master code for your staff & riders.',
      icon: 'shield',
      onClick: () => openStoreGate('store_owner'),
    },
    {
      key: 'store_staff',
      title: 'Store Staff',
      desc: 'Sign in to a store (with 6-digit code) to manage riders, products, orders & E-wallet QR.',
      icon: 'users',
      onClick: () => openStoreGate('store_staff'),
    },
    {
      key: 'store_rider',
      title: 'Store Rider',
      desc: 'Sign in to a store (with 6-digit code) to view assigned orders, GPS map & POS payments.',
      icon: 'truck',
      onClick: () => openStoreGate('store_rider'),
    },
    {
      key: 'staff',
      title: 'System Staff (Platform)',
      desc: 'Platform-wide moderation: manage all stores, sellers, customers, riders & remove scam stores.',
      icon: 'users',
      onClick: () => enterDirectRole('staff', '/admin/stores'),
    },
    {
      key: 'admin',
      title: 'System Owner (Platform)',
      desc: 'Overview all stores, sellers, customers, riders, payroll & platform settings.',
      icon: 'shield',
      onClick: () => enterDirectRole('owner', '/admin/dashboard'),
    },
  ];

  return (
    <div style={{ minHeight: '100vh', padding: '2rem 1.25rem', maxWidth: '1080px', margin: '0 auto' }}>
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
          Choose your role below{user?.barangay ? ` · Your location: ${user.barangay}, Malaybalay City` : ''}.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1rem' }}>
        {roles.map((r) => (
          <button
            key={r.key}
            type="button"
            className="card"
            onClick={r.onClick}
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
                {r.key === 'open_or_view' && checkingStore ? 'Checking Store...' : r.title}
              </strong>
            </div>
            <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.92rem', lineHeight: 1.45 }}>
              {r.desc}
            </p>
          </button>
        ))}
      </div>

      <Modal
        open={Boolean(storeGateRole)}
        onClose={() => setStoreGateRole(null)}
        title={
          storeGateRole === 'store_owner'
            ? 'Enter Store Owner Portal'
            : storeGateRole === 'store_staff'
            ? 'Enter Store Staff Portal'
            : 'Enter Store Rider Portal'
        }
        subtitle="Select the store you are signed into and enter its 6-digit master code."
      >
        <form onSubmit={handleEnterStore} style={{ display: 'grid', gap: '0.9rem' }}>
          {gateError && <p className="form-error" role="alert">{gateError}</p>}

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="select-store">Choose Store</label>
            <select
              id="select-store"
              value={selectedStoreId}
              onChange={(e) => setSelectedStoreId(e.target.value)}
              required
            >
              {stores.map((s) => (
                <option key={s.store_id} value={s.store_id}>
                  {s.name} ({s.barangay})
                </option>
              ))}
            </select>
          </div>

          {!(storeGateRole === 'store_owner' && myStore && String(myStore.store_id) === String(selectedStoreId)) && (
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label htmlFor="master-code">6-Digit Master Store Code</label>
              <input
                id="master-code"
                type="password"
                maxLength={6}
                required
                placeholder="Enter 6-digit code (e.g. 123456)"
                value={masterCode}
                onChange={(e) => setMasterCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                style={{ fontSize: '1.1rem', letterSpacing: '3px' }}
              />
              <small style={{ color: 'var(--text-muted)' }}>
                Ask the Store Owner for the 6-digit master code (demo stores use 123456).
              </small>
            </div>
          )}

          <button type="submit" className="btn" disabled={verifying}>
            {verifying ? 'Verifying...' : 'Enter Store Dashboard'}
          </button>
        </form>
      </Modal>
    </div>
  );
}
