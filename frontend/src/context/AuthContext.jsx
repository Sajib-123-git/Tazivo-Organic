import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { fetchMyProfile, loginUser, logoutUser, registerCustomer, registerFarmer } from '../services/authService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('tazivo_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [farmer, setFarmer] = useState(() => {
    const saved = localStorage.getItem('tazivo_farmer');
    return saved ? JSON.parse(saved) : null;
  });
  const [token, setToken] = useState(() => localStorage.getItem('tazivo_token'));
  const [authLoading, setAuthLoading] = useState(Boolean(localStorage.getItem('tazivo_token')));

  const persistSession = useCallback(({ user: nextUser, farmer: nextFarmer = null, token: nextToken }) => {
    setUser(nextUser);
    setFarmer(nextFarmer);
    setToken(nextToken);
    localStorage.setItem('tazivo_token', nextToken);
    localStorage.setItem('tazivo_user', JSON.stringify(nextUser));
    if (nextFarmer) {
      localStorage.setItem('tazivo_farmer', JSON.stringify(nextFarmer));
    } else {
      localStorage.removeItem('tazivo_farmer');
    }
  }, []);

  const clearSession = useCallback(() => {
    setUser(null);
    setFarmer(null);
    setToken(null);
    localStorage.removeItem('tazivo_token');
    localStorage.removeItem('tazivo_user');
    localStorage.removeItem('tazivo_farmer');
  }, []);

  useEffect(() => {
    let active = true;
    async function verifyStoredSession() {
      if (!token) {
        setAuthLoading(false);
        return;
      }
      try {
        const profile = await fetchMyProfile();
        if (active) {
          setUser(profile.user);
          setFarmer(profile.farmer || null);
          localStorage.setItem('tazivo_user', JSON.stringify(profile.user));
        }
      } catch {
        if (active) {
          clearSession();
        }
      } finally {
        if (active) {
          setAuthLoading(false);
        }
      }
    }
    verifyStoredSession();
    return () => {
      active = false;
    };
  }, [token, clearSession]);

  const login = async (credentials) => {
    const data = await loginUser(credentials);
    persistSession(data);
    return data;
  };

  const signupCustomer = async (payload) => {
    const data = await registerCustomer(payload);
    persistSession(data);
    return data;
  };

  const signupFarmer = async (payload) => {
    const data = await registerFarmer(payload);
    persistSession(data);
    return data;
  };

  const logout = async () => {
    try {
      if (token) {
        await logoutUser();
      }
    } catch {
      // Ignore if token is already expired/revoked
    } finally {
      clearSession();
    }
  };

  const refreshProfile = async () => {
    const profile = await fetchMyProfile();
    setUser(profile.user);
    setFarmer(profile.farmer || null);
    localStorage.setItem('tazivo_user', JSON.stringify(profile.user));
    return profile;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        farmer,
        token,
        authLoading,
        isAuthenticated: Boolean(user && token),
        login,
        signupCustomer,
        signupFarmer,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
