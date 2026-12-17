import { useState, useEffect } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { authService } from '../../api/authService';
import { ROLES } from '../../config/constants';
import { BrandLogo } from '../common/BrandLogo';
import { Icon } from '../common/Icon';
import { NotificationBell } from '../common/NotificationBell';
import { MultiDeviceFunnelModal } from '../common/MultiDeviceFunnelModal';
import { ThemeToggle } from '../common/ThemeToggle';

function buildSidebarItems(portalPrefix) {
  const base = portalPrefix || '/staff';
  const items = [
    { path: `${base}/dashboard`, label: 'Overview', icon: 'layout-grid' },
    { path: `${base}/orders`, label: 'Orders', icon: 'shopping-bag' },
    { path: `${base}/deliveries`, label: 'Deliveries', icon: 'truck' },
    { path: `${base}/customers`, label: 'Customers', icon: 'users' },
    { path: `${base}/payments`, label: 'Payments', icon: 'credit-card' },
    { path: `${base}/gallons`, label: 'Gallons & Stock', icon: 'droplet' },
    { path: `${base}/deposits`, label: 'Deposits', icon: 'package' },
    { path: `${base}/riders`, label: 'Riders', icon: 'bike' },
    { path: `${base}/routes`, label: 'Routes', icon: 'route' },
    { path: `${base}/reports`, label: 'Reports', icon: 'bar-chart-3' },
    { path: `${base}/payroll`, label: 'Payroll & Shifts', icon: 'credit-card' },
    { path: `${base}/settings`, label: 'Store & QR Settings', icon: 'settings' },
  ];
  if (base === '/store-staff') {
    items.push({ path: '/marketplace', label: 'Browse Stores', icon: 'shopping-bag' });
  }
  return items;
}

export function StaffLayout({ portalPrefix = '/staff' }) {
  const { user, logout, updateSession } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [funnelOpen, setFunnelOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const expectedRole =
      portalPrefix === '/store-owner' ? 'owner' : portalPrefix === '/store-staff' ? 'staff' : null;
    if (expectedRole && user && user.role !== expectedRole) {
      authService
        .switchRole(expectedRole)
        .then((res) => {
          if (res?.user || res?.token) {
            updateSession({ user: res.user, token: res.token });
          }
        })
        .catch(() => {});
    }
  }, [portalPrefix, user?.role]);

  const items = buildSidebarItems(portalPrefix);
  const activeItem = items.find((item) => location.pathname.startsWith(item.path));

  return (
    <div className="app shell-layout staff-layout">
      {sidebarOpen && (
        <div
          className="sidebar-backdrop"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-head">
          <BrandLogo size={36} subtitle="Operations Portal" theme="dark" />
          <button
            type="button"
            className="sidebar-close"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation menu"
          >
            <Icon name="x" size={18} />
          </button>
        </div>

        <nav aria-label="Operations navigation">
          {items.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) => (isActive ? 'active' : '')}
              onClick={() => setSidebarOpen(false)}
            >
              <span className="nav-icon">
                <Icon name={item.icon} size={18} />
              </span>
              <span>{item.label}</span>
            </NavLink>
          ))}

          {user?.role === ROLES.OWNER && (
            <div className="sidebar-divider">
              <Link
                to="/admin/dashboard"
                className="portal-switch-link"
                onClick={() => setSidebarOpen(false)}
              >
                <span className="nav-icon">
                  <Icon name="shield" size={18} />
                </span>
                <span>Admin Console</span>
              </Link>
            </div>
          )}
        </nav>

        <div className="sidebar-bottom">
          <div className="user-info">
            <div className="avatar">{user?.full_name?.charAt(0)?.toUpperCase() || '?'}</div>
            <div className="user-meta">
              <strong>{user?.full_name || 'Staff User'}</strong>
              <small>{user?.role || 'staff'}</small>
            </div>
          </div>
          <button type="button" className="btn-logout btn-logout-block" onClick={logout}>
            <Icon name="log-out" size={16} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="menu-toggle"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
            >
              <Icon name="menu" size={20} />
            </button>
            <div className="topbar-breadcrumb">
              <span className="topbar-station">AguaVita Water Station</span>
              {activeItem && (
                <>
                  <span className="topbar-sep">/</span>
                  <strong className="topbar-current">{activeItem.label}</strong>
                </>
              )}
            </div>
          </div>
          <div className="topbar-actions">
            <button
              type="button"
              className="btn-outline btn-sm"
              onClick={() => setFunnelOpen(true)}
              title="Test multiple users across devices or tabs"
            >
              <Icon name="qr-code" size={15} />
              <span>Multi-Device</span>
            </button>
            <Link to={`${portalPrefix}/orders/new`} className="btn btn-sm topbar-cta">
              <Icon name="plus" size={15} />
              <span>New Order</span>
            </Link>
            <ThemeToggle />
            <NotificationBell />
            <span className="role-pill">{user?.role}</span>
            <button type="button" className="btn-logout" onClick={logout}>
              <Icon name="log-out" size={15} />
              <span>Sign Out</span>
            </button>
          </div>
        </header>

        <main className="content">
          <Outlet />
        </main>
      </div>
      <MultiDeviceFunnelModal open={funnelOpen} onClose={() => setFunnelOpen(false)} />
    </div>
  );
}
