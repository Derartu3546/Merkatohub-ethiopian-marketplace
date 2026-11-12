import { createContext, useContext, useEffect, useState } from "react";
import { authService } from "../services/authService.js";

const AuthCtx = createContext(null);
export const useAuth = () => useContext(AuthCtx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    authService.me().then(setUser).catch(() => setUser(null)).finally(() => setReady(true));
  }, []);

  const value = {
    user,
    ready,
    refresh: () => authService.me().then(setUser).catch(() => setUser(null)),
    login: async (body) => { const u = await authService.login(body); setUser(u); return u; },
    register: async (body) => { const u = await authService.register(body); setUser(u); return u; },
    logout: async () => {
      try { await authService.logout(); } catch { /* cookie may already be gone */ }
      setUser(null);
    }
  };

  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}