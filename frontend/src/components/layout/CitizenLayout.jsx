import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { BrandLogo } from '../common/BrandLogo';
import { Icon } from '../common/Icon';
import { NotificationBell } from '../common/NotificationBell';
import { ThemeToggle } from '../common/ThemeToggle';

export function CitizenLayout() {
  const { user, logout } = useAuth();

  return (
    <div className="app portal-layout citizen-layout">
      <header className="topbar portal-topbar">
        <div className="topbar-left">
          <BrandLogo size={34} subtitle="Customer Portal" theme="light" />
        </div>

        <nav className="portal-nav" aria-label="Customer navigation">
          <NavLink to="/marketplace" className={({ isActive }) => (isActive ? 'active' : '')}>
            <Icon name="droplet" size={16} />
            <span>Browse Stores</span>
          </NavLink>
          <NavLink to="/citizen/dashboard" className={({ isActive }) => (isActive ? 'active' : '')}>
            <Icon name="layout-grid" size={16} />
            <span>Overview</span>
          </NavLink>
          <NavLink to="/citizen/orders" className={({ isActive }) => (isActive ? 'active' : '')}>
            <Icon name="shopping-bag" size={16} />
            <span>My Orders</span>
          </NavLink>
          <NavLink to="/citizen/profile" className={({ isActive }) => (isActive ? 'active' : '')}>
            <Icon name="user" size={16} />
            <span>Profile</span>
          </NavLink>
          <NavLink to="/role-select" className={({ isActive }) => (isActive ? 'active' : '')}>
            <Icon name="users" size={16} />
            <span>Switch Role</span>
          </NavLink>
        </nav>

        <div className="topbar-actions">
          <ThemeToggle />
          <NotificationBell />
          <div className="portal-user-chip">
            <div className="avatar avatar-sm">{user?.full_name?.charAt(0)?.toUpperCase() || 'C'}</div>
            <span>{user?.full_name || 'Customer'}</span>
          </div>
          <button type="button" className="btn-logout" onClick={logout}>
            <Icon name="log-out" size={15} />
            <span>Sign Out</span>
          </button>
        </div>
      </header>

      <main className="content portal-content">
        <Outlet />
      </main>
    </div>
  );
}
