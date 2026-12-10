import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import PasswordInput from '../components/PasswordInput';
import ThemeToggle from '../components/ThemeToggle';
import { useAuth } from '../context/useAuth';
import { generateStrongPassword } from '../utils/format';

export default function AdminAddEmployeePage() {
  const { auth, logout } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: '',
    phone: '',
    email: '',
    password: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [registeredInfo, setRegisteredInfo] = useState(null);
  const [copied, setCopied] = useState(false);

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleGeneratePassword = () => {
    setForm((prev) => ({ ...prev, password: generateStrongPassword(12) }));
  };

  const handleCopyCredentials = async () => {
    if (!registeredInfo) return;
    const text = `Employee Portal Credentials\nName: ${registeredInfo.fullName}\nEmail: ${registeredInfo.email}\nPassword: ${registeredInfo.initialPassword}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setRegisteredInfo(null);
    setCopied(false);
    setSubmitting(true);

    const initialPassword = form.password;
    try {
      const created = await api.registerEmployee(form);
      setRegisteredInfo({ ...created, initialPassword });
      setForm({ fullName: '', phone: '', email: '', password: '' });
    } catch (err) {
      if (err.status === 401 || err.status === 403) {
        logout();
        navigate('/login', { replace: true });
        return;
      }
      setError(err.message || 'Failed to register employee.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <span className="brand-badge">EP</span>
            <span className="brand-title">Admin Portal</span>
          </div>

          <div className="topbar-user">
            <ThemeToggle />
            <span className="role-pill">Admin</span>
            <span className="topbar-username">{auth?.fullName || auth?.identifier}</span>
            <button type="button" className="btn btn-outline btn-sm" onClick={handleLogout}>
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="main-content narrow">
        <section className="card">
          <div className="card-header">
            <h1>Add Employee</h1>
            <p className="muted">
              Register a new employee with their name, phone number, email, and initial password.
            </p>
          </div>

          {error && <div className="alert alert-error">{error}</div>}

          {registeredInfo && (
            <div className="alert alert-success">
              <div className="registered-header">
                <strong>Employee registered successfully!</strong>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={handleCopyCredentials}
                >
                  {copied ? 'Copied!' : 'Copy Credentials'}
                </button>
              </div>
              <div className="registered-summary">
                <span>Name: {registeredInfo.fullName}</span>
                <span>Phone: {registeredInfo.phone}</span>
                <span>Email: {registeredInfo.email}</span>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="form-stack">
            <div className="form-field">
              <label htmlFor="fullName">Employee Name</label>
              <input
                id="fullName"
                type="text"
                placeholder="e.g. Priya Sharma"
                value={form.fullName}
                onChange={handleChange('fullName')}
                required
                maxLength={150}
              />
            </div>

            <div className="form-field">
              <label htmlFor="phone">Phone / Mobile Number</label>
              <input
                id="phone"
                type="tel"
                placeholder="e.g. +91 98765 43210"
                value={form.phone}
                onChange={handleChange('phone')}
                required
                maxLength={30}
              />
            </div>

            <div className="form-field">
              <label htmlFor="email">Email Address</label>
              <input
                id="email"
                type="email"
                placeholder="e.g. priya.sharma@company.com"
                value={form.email}
                onChange={handleChange('email')}
                required
                maxLength={200}
              />
            </div>

            <div className="form-field">
              <div className="label-row">
                <label htmlFor="empPassword">Initial Password</label>
                <button
                  type="button"
                  className="link-btn"
                  onClick={handleGeneratePassword}
                >
                  Generate Strong Password
                </button>
              </div>
              <PasswordInput
                id="empPassword"
                placeholder="Minimum 6 characters"
                value={form.password}
                onChange={handleChange('password')}
                required
                minLength={6}
              />
            </div>

            <button type="submit" className="btn btn-primary btn-full" disabled={submitting}>
              {submitting ? 'Registering Employee...' : 'Add Employee'}
            </button>
          </form>
        </section>
      </main>
    </div>
  );
}
