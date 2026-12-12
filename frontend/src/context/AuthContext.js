import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authApi } from '../services/api';

const AuthContext = createContext(null);

const TOKEN_KEY = 'codetrack_token';
const USER_KEY = 'codetrack_user';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem(USER_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => {
    try {
      return localStorage.getItem(TOKEN_KEY) || null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);

  const clearSession = useCallback(() => {
    setToken(null);
    setUser(null);
    try {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
    } catch {}
  }, []);

  useEffect(() => {
    const handleUnauthorized = () => {
      clearSession();
    };
    window.addEventListener('codetrack:unauthorized', handleUnauthorized);
    return () => {
      window.removeEventListener('codetrack:unauthorized', handleUnauthorized);
    };
  }, [clearSession]);

  const persistSession = useCallback((newToken, newUser) => {
    setToken(newToken);
    setUser(newUser);
    try {
      localStorage.setItem(TOKEN_KEY, newToken);
      localStorage.setItem(USER_KEY, JSON.stringify(newUser));
    } catch {}
  }, []);

  useEffect(() => {
    let active = true;

    async function verifySession() {
      if (!token) {
        if (active) setLoading(false);
        return;
      }

      try {
        const data = await authApi.getMe(token);
        if (active && data?.success && data.user) {
          setUser(data.user);
          try {
            localStorage.setItem(USER_KEY, JSON.stringify(data.user));
          } catch {}
        } else if (active) {
          clearSession();
        }
      } catch (err) {
        // Clear session on 401/403/500 invalid token; keep cached user only on offline network error
        if (active && !err.isNetworkError) {
          clearSession();
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    verifySession();
    return () => {
      active = false;
    };
  }, [token, clearSession]);

  const login = useCallback(async (email, password) => {
    try {
      const data = await authApi.login({ email, password });
      if (!data?.success || !data.token) {
        return { success: false, message: data?.message || 'Login failed' };
      }
      persistSession(data.token, data.user);
      return { success: true, user: data.user };
    } catch (err) {
      return { success: false, message: err.message || 'Login failed' };
    }
  }, [persistSession]);

  const signup = useCallback(async (name, email, password) => {
    try {
      const data = await authApi.signup({ name, email, password });
      if (!data?.success || !data.token) {
        return { success: false, message: data?.message || 'Registration failed' };
      }
      persistSession(data.token, data.user);
      return { success: true, user: data.user };
    } catch (err) {
      return { success: false, message: err.message || 'Registration failed' };
    }
  }, [persistSession]);

  const forgotPassword = useCallback(async (email) => {
    try {
      const data = await authApi.forgotPassword({ email });
      return {
        success: !!data?.success,
        message: data?.message || 'Reset token generated',
        resetToken: data?.resetToken || '',
      };
    } catch (err) {
      return { success: false, message: err.message || 'Request failed' };
    }
  }, []);

  const resetPassword = useCallback(async (resetToken, newPassword) => {
    try {
      const data = await authApi.resetPassword({ token: resetToken, newPassword });
      return {
        success: !!data?.success,
        message: data?.message || 'Password updated',
      };
    } catch (err) {
      return { success: false, message: err.message || 'Password reset failed' };
    }
  }, []);

  const logout = useCallback(() => {
    clearSession();
  }, [clearSession]);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: !!token && !!user,
        login,
        signup,
        forgotPassword,
        resetPassword,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
