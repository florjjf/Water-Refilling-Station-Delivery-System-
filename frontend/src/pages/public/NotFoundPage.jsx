import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { getRoleHomePath } from '../../config/constants';

export function NotFoundPage() {
  const { user } = useAuth();
  return (
    <div className="not-found-page">
      <div className="not-found-content">
        <h1>404</h1>
        <p>Page not found.</p>
        <Link to={getRoleHomePath(user?.role)} className="btn">
          Go to Dashboard
        </Link>
      </div>
    </div>
  );
}
