import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { ROLES } from '../../config/constants';
import { BrandLogo } from '../common/BrandLogo';
import { Icon } from '../common/Icon';
import { NotificationBell } from '../common/NotificationBell';
import { MultiDeviceFunnelModal } from '../common/MultiDeviceFunnelModal';
import { ThemeToggle } from '../common/ThemeToggle';

const SIDEBAR_ITEMS = [
  { path: '/staff/dashboard', label: 'Overview', icon: 'layout-grid', roles: ['owner', 'staff'] },
  { path: '/staff/orders', label: 'Orders', icon: 'shopping-bag', roles: ['owner', 'staff'] },
  { path: '/staff/deliveries', label: 'Deliveries', icon: 'truck', roles: ['owner', 'staff'] },
  { path: '/staff/customers', label: 'Customers', icon: 'users', roles: ['owner', 'staff'] },
  { path: '/staff/payments', label: 'Payments', icon: 'credit-card', roles: ['owner', 'staff'] },
  { path: '/staff/gallons', label: 'Gallons & Stock', icon: 'droplet', roles: ['owner', 'staff'] },
  { path: '/staff/deposits', label: 'Deposits', icon: 'package', roles: ['owner', 'staff'] },
  { path: '/staff/riders', label: 'Riders', icon: 'bike', roles: ['owner', 'staff'] },
  { path: '/staff/routes', label: 'Routes', icon: 'route', roles: ['owner', 'staff'] },
  { path: '/staff/reports', label: 'Reports', icon: 'bar-chart-3', roles: ['owner', 'staff'] },
  { path: '/staff/payroll', label: 'Payroll & Shifts', icon: 'credit-card', roles: ['owner', 'staff'] },
  { path: '/staff/settings', label: 'Settings', icon: 'settings', roles: ['owner'] },
];

export function StaffLayout() {
  const { user, logout, hasRole } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [funnelOpen, setFunnelOpen] = useState(false);
  const location = useLocation();

  const canAccess = (item) => {
    if (!item.roles) return true;
    return item.roles.some((r) => hasRole(r));
  };

  const activeItem = SIDEBAR_ITEMS.find((item) => location.pathname.startsWith(item.path));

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
          {SIDEBAR_ITEMS.filter(canAccess).map((item) => (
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
            <Link to="/staff/orders/new" className="btn btn-sm topbar-cta">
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
