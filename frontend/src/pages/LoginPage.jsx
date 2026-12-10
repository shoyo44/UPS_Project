import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PasswordInput from '../components/PasswordInput';
import ThemeToggle from '../components/ThemeToggle';
import { useAuth } from '../context/useAuth';

export default function LoginPage() {
  const { isAuthenticated, auth, loginAdmin, loginEmployee } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState('employee');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      navigate(auth?.role === 'Admin' ? '/admin/add-employee' : '/employee/home', { replace: true });
    }
  }, [isAuthenticated, auth, navigate]);

  const handleModeChange = (nextMode) => {
    setMode(nextMode);
    setIdentifier('');
    setPassword('');
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      if (mode === 'admin') {
        await loginAdmin(identifier, password);
        navigate('/admin/add-employee', { replace: true });
      } else {
        await loginEmployee(identifier, password);
        navigate('/employee/home', { replace: true });
      }
    } catch (err) {
      setError(err.message || 'Login failed. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-theme-corner">
        <ThemeToggle />
      </div>
      <div className="auth-card">
        <div className="auth-header">
          <div className="brand-badge brand-badge-lg">EP</div>
          <h1>Employee Portal</h1>
          <p className="muted">Sign in as an Admin or Employee</p>
        </div>

        <div className="tab-group" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'employee'}
            className={`tab-btn ${mode === 'employee' ? 'active' : ''}`}
            onClick={() => handleModeChange('employee')}
          >
            Employee Login
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'admin'}
            className={`tab-btn ${mode === 'admin' ? 'active' : ''}`}
            onClick={() => handleModeChange('admin')}
          >
            Admin Login
          </button>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit} className="form-stack">
          <div className="form-field">
            <label htmlFor="identifier">
              {mode === 'admin' ? 'Admin Username' : 'Employee Email'}
            </label>
            <input
              id="identifier"
              type={mode === 'admin' ? 'text' : 'email'}
              placeholder={mode === 'admin' ? 'Enter admin username' : 'name@company.com'}
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              required
              autoFocus
            />
          </div>

          <div className="form-field">
            <label htmlFor="password">Password</label>
            <PasswordInput
              id="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="btn btn-primary btn-full" disabled={submitting}>
            {submitting
              ? 'Signing in...'
              : mode === 'admin'
              ? 'Sign in as Admin'
              : 'Sign in as Employee'}
          </button>
        </form>

        {mode === 'admin' ? (
          <div className="hint-box">
            Default Admin: <code>admin</code> / <code>Admin@123</code>
          </div>
        ) : (
          <div className="hint-box">
            Use the email and password registered for you by the Admin.
          </div>
        )}
      </div>
    </div>
  );
}
