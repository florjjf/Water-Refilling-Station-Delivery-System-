import { Navigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { getRoleHomePath, ROLES } from '../../config/constants';

export function RoleRoute({ allowedRoles, children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (!allowedRoles.includes(user.role)) return <Navigate to={getRoleHomePath(user.role)} replace />;
  return children;
}

export function OwnerRoute({ children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== ROLES.OWNER) return <Navigate to={getRoleHomePath(user.role)} replace />;
  return children;
}
