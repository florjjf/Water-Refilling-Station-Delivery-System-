import { Routes, Route, Navigate } from 'react-router-dom';
import { PublicRoute } from './guards/PublicRoute';
import { RoleRoute } from './guards/RoleRoute';
import { ROLES } from '../config/constants';

// Layouts
import { PublicLayout } from '../components/layout/PublicLayout';
import { StaffLayout } from '../components/layout/StaffLayout';
import { CitizenLayout } from '../components/layout/CitizenLayout';
import { AdminLayout } from '../components/layout/AdminLayout';
import { RiderLayout } from '../components/layout/RiderLayout';

// Public pages
import { LoginPage } from '../pages/public/LoginPage';
import { RegisterPage } from '../pages/public/RegisterPage';
import { ForgotPasswordPage } from '../pages/public/ForgotPasswordPage';
import { NotFoundPage } from '../pages/public/NotFoundPage';
import { RoleSelectPage } from '../pages/public/RoleSelectPage';
import { MarketplacePage } from '../pages/marketplace/MarketplacePage';
import { OpenStorePage } from '../pages/marketplace/OpenStorePage';

// Staff pages
import { DashboardPage } from '../pages/staff/DashboardPage';
import { OrdersPage } from '../pages/staff/OrdersPage';
import { OrderDetailsPage } from '../pages/staff/OrderDetailsPage';
import { NewOrderPage } from '../pages/staff/NewOrderPage';
import { DeliveriesPage } from '../pages/staff/DeliveriesPage';
import { CustomersPage } from '../pages/staff/CustomersPage';
import { PaymentsPage } from '../pages/staff/PaymentsPage';
import { GallonsPage } from '../pages/staff/GallonsPage';
import { DepositsPage } from '../pages/staff/DepositsPage';
import { RidersPage } from '../pages/staff/RidersPage';
import { RoutesPage } from '../pages/staff/RoutesPage';
import { ReportsPage } from '../pages/staff/ReportsPage';
import { SettingsPage } from '../pages/staff/SettingsPage';
import { PayrollPage } from '../pages/staff/PayrollPage';

// Citizen pages
import { CitizenDashboardPage } from '../pages/citizen/CitizenDashboardPage';
import { CitizenOrdersPage } from '../pages/citizen/CitizenOrdersPage';
import { CitizenProfilePage } from '../pages/citizen/CitizenProfilePage';

// Admin pages
import { AdminDashboardPage } from '../pages/admin/AdminDashboardPage';
import { AdminStaffPage } from '../pages/admin/AdminStaffPage';
import { AdminCustomersPage } from '../pages/admin/AdminCustomersPage';
import { AdminSettingsPage } from '../pages/admin/AdminSettingsPage';

// Rider pages
import { RiderDashboardPage } from '../pages/rider/RiderDashboardPage';
import { RiderDeliveriesPage } from '../pages/rider/RiderDeliveriesPage';
import { RiderScanPage } from '../pages/rider/RiderScanPage';

export default function AppRoutes() {
  return (
    <Routes>
      {/* Public */}
      <Route element={<PublicLayout />}>
        <Route path="/login" element={<PublicRoute><LoginPage /></PublicRoute>} />
        <Route path="/register" element={<PublicRoute><RegisterPage /></PublicRoute>} />
        <Route path="/forgot-password" element={<PublicRoute><ForgotPasswordPage /></PublicRoute>} />
      </Route>

      {/* Post-login Role Selector & Shopee-style Marketplace */}
      <Route
        path="/role-select"
        element={
          <RoleRoute allowedRoles={[ROLES.OWNER, ROLES.STAFF, ROLES.RIDER, ROLES.CUSTOMER]}>
            <RoleSelectPage />
          </RoleRoute>
        }
      />
      <Route
        path="/marketplace"
        element={
          <RoleRoute allowedRoles={[ROLES.OWNER, ROLES.STAFF, ROLES.RIDER, ROLES.CUSTOMER]}>
            <MarketplacePage />
          </RoleRoute>
        }
      />
      <Route
        path="/open-store"
        element={
          <RoleRoute allowedRoles={[ROLES.OWNER, ROLES.STAFF, ROLES.RIDER, ROLES.CUSTOMER]}>
            <OpenStorePage />
          </RoleRoute>
        }
      />

      {/* Staff portal */}
      <Route
        path="/staff"
        element={
          <RoleRoute allowedRoles={[ROLES.OWNER, ROLES.STAFF]}>
            <StaffLayout />
          </RoleRoute>
        }
      >
        <Route index element={<Navigate to="/staff/dashboard" replace />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="orders" element={<OrdersPage />} />
        <Route path="orders/new" element={<NewOrderPage />} />
        <Route path="orders/:id" element={<OrderDetailsPage />} />
        <Route path="deliveries" element={<DeliveriesPage />} />
        <Route path="customers" element={<CustomersPage />} />
        <Route path="payments" element={<PaymentsPage />} />
        <Route path="gallons" element={<GallonsPage />} />
        <Route path="deposits" element={<DepositsPage />} />
        <Route path="riders" element={<RidersPage />} />
        <Route path="routes" element={<RoutesPage />} />
        <Route path="reports" element={<ReportsPage />} />
        <Route path="payroll" element={<PayrollPage />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>

      {/* Citizen portal */}
      <Route
        path="/citizen"
        element={
          <RoleRoute allowedRoles={[ROLES.CUSTOMER, ROLES.OWNER, ROLES.STAFF, ROLES.RIDER]}>
            <CitizenLayout />
          </RoleRoute>
        }
      >
        <Route index element={<Navigate to="/citizen/dashboard" replace />} />
        <Route path="dashboard" element={<CitizenDashboardPage />} />
        <Route path="orders" element={<CitizenOrdersPage />} />
        <Route path="profile" element={<CitizenProfilePage />} />
      </Route>

      {/* Rider portal */}
      <Route
        path="/rider"
        element={
          <RoleRoute allowedRoles={[ROLES.RIDER]}>
            <RiderLayout />
          </RoleRoute>
        }
      >
        <Route index element={<Navigate to="/rider/dashboard" replace />} />
        <Route path="dashboard" element={<RiderDashboardPage />} />
        <Route path="deliveries" element={<RiderDeliveriesPage />} />
        <Route path="scan" element={<RiderScanPage />} />
        <Route path="scan/:token" element={<RiderScanPage />} />
      </Route>

      {/* Admin portal */}
      <Route
        path="/admin"
        element={
          <RoleRoute allowedRoles={[ROLES.OWNER]}>
            <AdminLayout />
          </RoleRoute>
        }
      >
        <Route index element={<Navigate to="/admin/dashboard" replace />} />
        <Route path="dashboard" element={<AdminDashboardPage />} />
        <Route path="staff" element={<AdminStaffPage />} />
        <Route path="customers" element={<AdminCustomersPage />} />
        <Route path="orders" element={<OrdersPage />} />
        <Route path="orders/:id" element={<OrderDetailsPage />} />
        <Route path="payroll" element={<PayrollPage />} />
        <Route path="settings" element={<AdminSettingsPage />} />
      </Route>

      {/* Catch-all redirect */}
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
