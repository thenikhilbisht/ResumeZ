import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api, getStoredToken, setStoredToken, clearStoredToken } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setTokenState] = useState(() => getStoredToken());
  const [user, setUser] = useState(null);
  // If there is no stored token, we are definitively unauthenticated immediately
  const [loading, setLoading] = useState(() => Boolean(getStoredToken()));

  // Restore authenticated session on mount or token change
  useEffect(() => {
    let isMounted = true;

    async function restoreSession() {
      const stored = getStoredToken();
      if (!stored) {
        if (isMounted) {
          setUser(null);
          setTokenState(null);
          setLoading(false);
        }
        return;
      }

      try {
        const profile = await api.auth.getMe();
        if (isMounted) {
          setUser(profile);
          setTokenState(stored);
        }
      } catch (err) {
        console.warn('Session restoration failed:', err?.message);
        // Only clear token if authentication was explicitly rejected (401/403)
        if (err.status === 401 || err.status === 403) {
          clearStoredToken();
          if (isMounted) {
            setUser(null);
            setTokenState(null);
          }
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    restoreSession();

    // Listen for 401 unauthorized signals from API client
    const handleUnauthorized = () => {
      if (isMounted) {
        setUser(null);
        setTokenState(null);
        setLoading(false);
      }
    };

    window.addEventListener('resumez:unauthorized', handleUnauthorized);
    return () => {
      isMounted = false;
      window.removeEventListener('resumez:unauthorized', handleUnauthorized);
    };
  }, []);

  const login = useCallback(async (email, password) => {
    const data = await api.auth.login(email, password);
    const accessToken = data.access_token;
    setStoredToken(accessToken);
    setTokenState(accessToken);

    // Fetch verified profile using new token
    const profile = await api.auth.getMe();
    setUser(profile);
    setLoading(false);
    return profile;
  }, []);

  const register = useCallback(async (email, password) => {
    await api.auth.register(email, password);
    // Auto-login upon successful registration
    const data = await api.auth.login(email, password);
    const accessToken = data.access_token;
    setStoredToken(accessToken);
    setTokenState(accessToken);

    const profile = await api.auth.getMe();
    setUser(profile);
    setLoading(false);
    return profile;
  }, []);

  const logout = useCallback(() => {
    clearStoredToken();
    setTokenState(null);
    setUser(null);
    setLoading(false);
  }, []);

  const value = {
    user,
    token,
    loading,
    isAuthenticated: Boolean(user && token),
    login,
    register,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
