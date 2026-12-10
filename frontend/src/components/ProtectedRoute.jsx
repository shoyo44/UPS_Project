import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import UnauthorizedPage from '../pages/UnauthorizedPage';

export default function ProtectedRoute({ allowedRole, requiredPermission, children }) {
  const { isAuthenticated, verifying, hasRole, hasPermission } = useAuth();

  if (verifying) {
    return (
      <div className="auth-page">
        <div className="auth-card unauthorized-card">
          <p className="muted">Verifying session &amp; permissions...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRole && !hasRole(allowedRole)) {
    return <UnauthorizedPage requiredRole={allowedRole} />;
  }

  if (requiredPermission && !hasPermission(requiredPermission)) {
    return <UnauthorizedPage requiredRole={allowedRole} />;
  }

  return children;
}
