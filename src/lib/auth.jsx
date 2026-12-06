import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, getToken, setToken } from './api';

const AuthCtx = createContext(null);
export const useAuth = () => useContext(AuthCtx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(!!getToken());

  useEffect(() => {
    if (!getToken()) return;
    api.get('/api/me').then(setUser).catch(() => setToken(null)).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const onLogout = () => setUser(null);
    window.addEventListener('ms:logout', onLogout);
    return () => window.removeEventListener('ms:logout', onLogout);
  }, []);

  const loginWithGoogle = useCallback(async (idToken) => {
    const res = await api.post('/api/auth/google', { idToken });
    setToken(res.token);
    setUser(res.user);
    return res.user;
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
  }, []);

  const becomeOrganizer = useCallback(async (organizationName) => {
    const u = await api.post('/api/me/organizer', { organizationName });
    setUser(u);
    return u;
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      loginWithGoogle,
      logout,
      becomeOrganizer,
      isOrganizer: user?.role === 'ORGANISATEUR' || user?.role === 'ADMIN',
      isAdmin: user?.role === 'ADMIN',
    }),
    [user, loading, loginWithGoogle, logout, becomeOrganizer]
  );
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}
