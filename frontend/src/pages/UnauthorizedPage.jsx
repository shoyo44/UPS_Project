import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';

export default function UnauthorizedPage({ requiredRole }) {
  const { auth, logout } = useAuth();
  const navigate = useNavigate();

  const homePath = auth?.role === 'Admin' ? '/admin/add-employee' : '/employee/home';

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="auth-page">
      <div className="auth-card unauthorized-card">
        <div className="status-code-badge">403</div>
        <h1>Access Denied</h1>
        <p className="muted">
          You are signed in as <strong>{auth?.role || 'Unknown'}</strong>, which does not have
          permission to access this {requiredRole ? `${requiredRole} ` : ''}page.
        </p>

        <div className="unauthorized-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => navigate(homePath, { replace: true })}
          >
            Go to My Portal
          </button>
          <button type="button" className="btn btn-outline" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </div>
    </div>
  );
}
