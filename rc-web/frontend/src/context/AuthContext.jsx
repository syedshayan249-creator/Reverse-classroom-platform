import { createContext, useContext, useEffect, useState } from 'react';
import * as authService from '../services/authService.js';
import { getToken, onUnauthorized, setToken } from '../services/api.js';

// Holds "who is logged in" for the whole app (replaces Session.java).
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    onUnauthorized(() => { setToken(null); setUser(null); });
    if (!getToken()) { setLoading(false); return; }
    // page was reloaded: check that the saved token is still valid
    authService.me()
      .then((data) => setUser(data.user))
      .catch(() => setToken(null))
      .finally(() => setLoading(false));
  }, []);

  const login = async (email, password) => {
    const data = await authService.login(email, password);
    setToken(data.token);
    setUser(data.user);
    return data.user;
  };

  const logout = () => { setToken(null); setUser(null); };

  return <AuthContext.Provider value={{ user, loading, login, logout }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
