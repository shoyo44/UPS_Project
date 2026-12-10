import { useCallback, useEffect, useState } from 'react';
import { api, getStoredAuth, isTokenExpired, setStoredAuth } from '../api/client';
import { AuthContext } from './useAuth';

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(() => getStoredAuth());
  const [verifying, setVerifying] = useState(() => Boolean(getStoredAuth()?.token));

  const saveAuth = useCallback((next) => {
    setStoredAuth(next);
    setAuth(next);
  }, []);

  const logout = useCallback(() => {
    saveAuth(null);
  }, [saveAuth]);

  useEffect(() => {
    const handleUnauthorized = () => {
      saveAuth(null);
    };
    window.addEventListener('auth:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('auth:unauthorized', handleUnauthorized);
  }, [saveAuth]);

  useEffect(() => {
    const stored = getStoredAuth();
    if (!stored?.token) {
      return;
    }

    let active = true;
    api
      .getMe()
      .then((me) => {
        if (!active) return;
        saveAuth({
          ...stored,
          role: me.role,
          userId: me.userId,
          fullName: me.fullName,
          identifier: me.identifier,
          permissions: me.permissions || [],
        });
      })
      .catch(() => {
        if (active) {
          saveAuth(null);
        }
      })
      .finally(() => {
        if (active) {
          setVerifying(false);
        }
      });

    return () => {
      active = false;
    };
  }, [saveAuth]);

  const loginAdmin = async (username, password) => {
    const data = await api.adminLogin(username, password);
    saveAuth({ ...data, permissions: ['employee:register'] });
    return data;
  };

  const loginEmployee = async (email, password) => {
    const data = await api.employeeLogin(email, password);
    saveAuth({
      ...data,
      permissions: ['home:crud', 'profile:read', 'profile:update', 'profile:picture'],
    });
    return data;
  };

  const updateFullName = useCallback((fullName) => {
    setAuth((prev) => {
      if (!prev) return prev;
      const next = { ...prev, fullName };
      setStoredAuth(next);
      return next;
    });
  }, []);

  const isAuthenticated = Boolean(auth?.token) && !isTokenExpired(auth?.token);

  const hasRole = useCallback(
    (role) => isAuthenticated && auth?.role === role,
    [isAuthenticated, auth]
  );

  const hasPermission = useCallback(
    (permission) =>
      isAuthenticated && Array.isArray(auth?.permissions) && auth.permissions.includes(permission),
    [isAuthenticated, auth]
  );

  return (
    <AuthContext.Provider
      value={{
        auth,
        verifying,
        isAuthenticated,
        hasRole,
        hasPermission,
        loginAdmin,
        loginEmployee,
        updateFullName,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
