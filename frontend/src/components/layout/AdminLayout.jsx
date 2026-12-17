import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { BrandLogo } from '../common/BrandLogo';
import { Icon } from '../common/Icon';
import { NotificationBell } from '../common/NotificationBell';
import { ThemeToggle } from '../common/ThemeToggle';

const ADMIN_ITEMS = [
  { path: '/admin/dashboard', label: 'Overview', icon: 'layout-grid', end: true },
  { path: '/admin/stores', label: 'Manage Stores', icon: 'droplet' },
  { path: '/admin/staff', label: 'Staff & Sellers', icon: 'shield' },
  { path: '/admin/customers', label: 'All Customers', icon: 'users' },
  { path: '/admin/payroll', label: 'Payroll & Shifts', icon: 'credit-card' },
  { path: '/admin/settings', label: 'System Settings', icon: 'settings' },
];

export function AdminLayout() {
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const activeItem = ADMIN_ITEMS.find((item) =>
    item.end ? location.pathname === item.path : location.pathname.startsWith(item.path)
  );

  return (
    <div className="app shell-layout admin-layout">
      {sidebarOpen && (
        <div
          className="sidebar-backdrop"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-head">
          <BrandLogo size={36} subtitle="Admin Console" theme="dark" />
          <button
            type="button"
            className="sidebar-close"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation menu"
          >
            <Icon name="x" size={18} />
          </button>
        </div>

        <nav aria-label="Admin navigation">
          {ADMIN_ITEMS.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.end}
              className={({ isActive }) => (isActive ? 'active' : '')}
              onClick={() => setSidebarOpen(false)}
            >
              <span className="nav-icon">
                <Icon name={item.icon} size={18} />
              </span>
              <span>{item.label}</span>
            </NavLink>
          ))}

          <div className="sidebar-divider">
            <Link
              to="/staff/dashboard"
              className="portal-switch-link"
              onClick={() => setSidebarOpen(false)}
            >
              <span className="nav-icon">
                <Icon name="truck" size={18} />
              </span>
              <span>Operations Portal</span>
            </Link>
          </div>
        </nav>

        <div className="sidebar-bottom">
          <div className="user-info">
            <div className="avatar">{user?.full_name?.charAt(0)?.toUpperCase() || 'A'}</div>
            <div className="user-meta">
              <strong>{user?.full_name || 'Owner'}</strong>
              <small>{user?.role || 'owner'}</small>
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
              <span className="topbar-station">AguaVita Admin</span>
              {activeItem && (
                <>
                  <span className="topbar-sep">/</span>
                  <strong className="topbar-current">{activeItem.label}</strong>
                </>
              )}
            </div>
          </div>
          <div className="topbar-actions">
            <Link to="/staff/dashboard" className="btn-outline btn-sm">
              <Icon name="layout-grid" size={15} />
              <span>Operations</span>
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
    </div>
  );
}
