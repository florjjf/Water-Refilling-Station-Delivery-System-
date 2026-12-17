import { useEffect } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { authService } from '../../api/authService';
import { BrandLogo } from '../common/BrandLogo';
import { Icon } from '../common/Icon';
import { NotificationBell } from '../common/NotificationBell';
import { ThemeToggle } from '../common/ThemeToggle';

export function RiderLayout({ portalPrefix = '/rider' }) {
  const { user, logout, updateSession } = useAuth();

  useEffect(() => {
    if (portalPrefix === '/store-rider' && user && user.role !== 'rider') {
      authService
        .switchRole('rider')
        .then((res) => {
          if (res?.user || res?.token) {
            updateSession({ user: res.user, token: res.token });
          }
        })
        .catch(() => {});
    }
  }, [portalPrefix, user?.role]);

  return (
    <div className="app portal-layout rider-layout">
      <header className="topbar portal-topbar">
        <div className="topbar-left">
          <BrandLogo size={34} subtitle="Rider Portal" theme="light" />
        </div>

        <nav className="portal-nav" aria-label="Rider navigation">
          <NavLink to={`${portalPrefix}/dashboard`} className={({ isActive }) => (isActive ? 'active' : '')}>
            <Icon name="layout-grid" size={16} />
            <span>Dashboard</span>
          </NavLink>
          <NavLink to={`${portalPrefix}/deliveries`} className={({ isActive }) => (isActive ? 'active' : '')}>
            <Icon name="truck" size={16} />
            <span>Assigned Orders</span>
          </NavLink>
          <NavLink to={`${portalPrefix}/scan`} className={({ isActive }) => (isActive ? 'active' : '')}>
            <Icon name="qr-code" size={16} />
            <span>Scan QR</span>
          </NavLink>
          <NavLink to={`${portalPrefix}/profile`} className={({ isActive }) => (isActive ? 'active' : '')}>
            <Icon name="user" size={16} />
            <span>Profile</span>
          </NavLink>
        </nav>

        <div className="topbar-actions">
          <ThemeToggle />
          <NotificationBell />
          <div className="portal-user-chip">
            <div className="avatar avatar-sm">{user?.full_name?.charAt(0)?.toUpperCase() || 'R'}</div>
            <span>{user?.full_name || 'Delivery Rider'}</span>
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
