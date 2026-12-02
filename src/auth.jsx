import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, session, setUnauthorizedHandler } from './api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => session.load());

  const logout = useCallback(() => {
    session.clear();
    setUser(null);
  }, []);

  // Any 401 from the API ends the session.
  useEffect(() => {
    setUnauthorizedHandler(() => setUser(null));
  }, []);

  // Sign out automatically when the token expires.
  useEffect(() => {
    if (!user) return undefined;
    const ms = new Date(user.expiresAt).getTime() - Date.now();
    const timer = setTimeout(logout, Math.min(Math.max(ms, 0), 2 ** 31 - 1));
    return () => clearTimeout(timer);
  }, [user, logout]);

  const login = useCallback(async (username, password) => {
    const res = await api.login({ username, password });
    const next = { token: res.token, username: res.username, role: res.role, expiresAt: res.expiresAt };
    session.save(next);
    setUser(next);
  }, []);

  return <AuthContext.Provider value={{ user, login, logout }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
