import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  adminApi,
  getStoredAdminToken,
  setStoredAdminToken,
  clearStoredAdminToken,
} from './adminApi';

const AdminAuthContext = createContext(null);

export function AdminAuthProvider({ children }) {
  const [adminToken, setAdminTokenState] = useState(() => getStoredAdminToken());
  const [adminUser, setAdminUser] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(getStoredAdminToken()));

  // Restore authenticated admin session on mount or token change
  useEffect(() => {
    let isMounted = true;

    async function restoreSession() {
      const stored = getStoredAdminToken();
      if (!stored) {
        if (isMounted) {
          setAdminUser(null);
          setAdminTokenState(null);
          setLoading(false);
        }
        return;
      }

      try {
        const profile = await adminApi.auth.getMe();
        if (isMounted) {
          setAdminUser(profile);
          setAdminTokenState(stored);
        }
      } catch (err) {
        console.warn('Admin session restoration failed:', err?.message);
        if (err?.status === 401 || err?.status === 403) {
          clearStoredAdminToken();
          if (isMounted) {
            setAdminUser(null);
            setAdminTokenState(null);
          }
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    restoreSession();

    const handleUnauthorized = () => {
      if (isMounted) {
        setAdminUser(null);
        setAdminTokenState(null);
        setLoading(false);
      }
    };

    window.addEventListener('resumez:admin_unauthorized', handleUnauthorized);
    return () => {
      isMounted = false;
      window.removeEventListener('resumez:admin_unauthorized', handleUnauthorized);
    };
  }, []);

  const login = useCallback(async (email, password) => {
    const data = await adminApi.auth.login(email, password);
    const token = data.access_token;
    setStoredAdminToken(token);
    setAdminTokenState(token);

    const profile = await adminApi.auth.getMe();
    setAdminUser(profile);
    setLoading(false);
    return profile;
  }, []);

  const logout = useCallback(async () => {
    try {
      await adminApi.auth.logout();
    } catch {
      // Best-effort logout; continue to clear client state
    }
    clearStoredAdminToken();
    setAdminTokenState(null);
    setAdminUser(null);
    setLoading(false);
  }, []);

  const value = {
    adminUser,
    adminToken,
    loading,
    isAuthenticated: Boolean(adminUser && adminToken),
    login,
    logout,
  };

  return (
    <AdminAuthContext.Provider value={value}>
      {children}
    </AdminAuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAdminAuth() {
  const context = useContext(AdminAuthContext);
  if (!context) {
    throw new Error('useAdminAuth must be used within an AdminAuthProvider');
  }
  return context;
}
