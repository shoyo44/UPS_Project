import { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import ThemeToggle from './ThemeToggle';
import { useAuth } from '../context/useAuth';
import { getInitials } from '../utils/format';

export default function EmployeeLayout() {
  const { auth, logout, updateFullName } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api
      .getProfile()
      .then((data) => {
        if (!active) return;
        setProfile(data);
        if (data?.fullName && data.fullName !== auth?.fullName) {
          updateFullName(data.fullName);
        }
      })
      .catch((err) => {
        if (!active) return;
        if (err.status === 401) {
          logout();
          navigate('/login', { replace: true });
        }
      })
      .finally(() => {
        if (active) setProfileLoading(false);
      });

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const displayName = profile?.fullName || auth?.fullName || 'Employee';

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <span className="brand-badge">EP</span>
            <span className="brand-title">Employee Portal</span>
          </div>

          <nav className="nav-links" aria-label="Employee navigation">
            <NavLink
              to="/employee/home"
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              Home
            </NavLink>
            <NavLink
              to="/employee/profile"
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              Profile
            </NavLink>
          </nav>

          <div className="topbar-user">
            <ThemeToggle />
            <div className="avatar avatar-sm">
              {profile?.profilePictureUrl ? (
                <img src={profile.profilePictureUrl} alt={displayName} />
              ) : (
                <span>{getInitials(displayName)}</span>
              )}
            </div>
            <span className="topbar-username">{displayName}</span>
            <button type="button" className="btn btn-outline btn-sm" onClick={handleLogout}>
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="main-content">
        <Outlet context={{ profile, setProfile, profileLoading }} />
      </main>
    </div>
  );
}
