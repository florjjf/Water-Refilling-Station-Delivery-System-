import { Navigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { getRoleHomePath } from '../../config/constants';

export function PublicRoute({ children }) {
  const { isAuthenticated, user } = useAuth();
  return isAuthenticated ? <Navigate to={getRoleHomePath(user?.role)} replace /> : children;
}

export function PrivateRoute({ children }) {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? children : <Navigate to="/login" replace />;
}
