import { createContext, useState, useEffect, useCallback, useMemo } from 'react';
import { authStorage } from '../api/authStorage';
import { authService } from '../api/authService';
import { ROLES } from '../config/constants';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => authStorage.getUser());
  const [isLoading, setIsLoading] = useState(true);
  const [sessionExpiredMessage, setSessionExpiredMessage] = useState(null);

  const refreshUser = useCallback(async () => {
    try {
      const currentUser = await authService.getCurrentUser();
      setUser(currentUser);
      authStorage.setUser(currentUser);
      return currentUser;
    } catch (error) {
      if (error.status === 401) {
        authStorage.clearAll();
        setUser(null);
        return null;
      }
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user) {
      setIsLoading(false);
    } else {
      const stored = authStorage.getUser();
      if (stored) {
        setUser(stored);
      }
      setIsLoading(false);
    }

    const handleAuthExpired = (event) => {
      setUser(null);
      setSessionExpiredMessage(event.detail?.message || 'Your session has expired. Please log in again.');
    };

    window.addEventListener('aguavita:auth:expired', handleAuthExpired);
    return () => {
      window.removeEventListener('aguavita:auth:expired', handleAuthExpired);
    };
  }, []);

  const login = useCallback(async (email, password, extra = {}) => {
    const result = await authService.login(email, password, extra);
    authStorage.setToken(result.token);
    authStorage.setUser(result.user);
    setUser(result.user);
    setSessionExpiredMessage(null);
    return result;
  }, []);

  const register = useCallback(async (payload) => {
    const result = await authService.register(payload);
    authStorage.setToken(result.token);
    authStorage.setUser(result.user);
    setUser(result.user);
    setSessionExpiredMessage(null);
    return result;
  }, []);

  const googleLogin = useCallback(async (credential) => {
    const result = await authService.googleLogin(credential);
    authStorage.setToken(result.token);
    authStorage.setUser(result.user);
    setUser(result.user);
    setSessionExpiredMessage(null);
    return result;
  }, []);

  const logout = useCallback(() => {
    authService.logout?.().catch(() => {});
    authStorage.clearAll();
    setUser(null);
    setSessionExpiredMessage(null);
  }, []);

  const clearExpiredMessage = useCallback(() => {
    setSessionExpiredMessage(null);
  }, []);

  const updateSession = useCallback(({ user: nextUser, token: nextToken }) => {
    if (nextToken) authStorage.setToken(nextToken);
    if (nextUser) {
      authStorage.setUser(nextUser);
      setUser(nextUser);
    }
  }, []);

  const hasRole = useCallback((role) => {
    if (!user) return false;
    return user.role === role;
  }, [user]);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isLoading,
      sessionExpiredMessage,
      clearExpiredMessage,
      login,
      register,
      googleLogin,
      logout,
      updateSession,
      hasRole,
      isOwner: () => hasRole(ROLES.OWNER),
      isStaff: () => hasRole(ROLES.STAFF),
      isRider: () => hasRole(ROLES.RIDER),
      isCustomer: () => hasRole(ROLES.CUSTOMER),
    }),
    [user, isLoading, sessionExpiredMessage, clearExpiredMessage, login, register, googleLogin, logout, updateSession, hasRole]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
