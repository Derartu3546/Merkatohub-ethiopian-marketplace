import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api } from "./api.js";

const Ctx = createContext(null);
export const useStore = () => useContext(Ctx);

export function StoreProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  const [cart, setCart] = useState(null);

  const loadCart = useCallback(async () => {
    try { setCart((await api("/cart")).cart); }
    catch { setCart({ items: [], itemCount: 0, subtotal: "0.00" }); }
  }, []);

  const refreshUser = useCallback(async () => {
    try { const d = await api("/auth/me"); setUser(d.user); return d.user; }
    catch { setUser(null); return null; }
  }, []);

  useEffect(() => {
    refreshUser().then((u) => { if (u) loadCart(); setReady(true); });
  }, [refreshUser, loadCart]);

  async function authenticate(path, body) {
    const d = await api(path, { method: "POST", body });
    setUser(d.user);
    loadCart();
    return d.user;
  }
  const login = (body) => authenticate("/auth/login", body);
  const register = (body) => authenticate("/auth/register", body);

  async function logout() {
    try { await api("/auth/logout", { method: "POST" }); } catch { /* cookie may already be gone */ }
    setUser(null);
    setCart(null);
  }

  async function cartCall(path, opts) {
    const d = await api(path, opts);
    setCart(d.cart);
    return d;
  }
  const addToCart = (productId, quantity) => cartCall("/cart/items", { method: "POST", body: { productId, quantity } });
  const setQty = (itemId, quantity) => cartCall(`/cart/items/${itemId}`, { method: "PATCH", body: { quantity } });
  const removeItem = (itemId) => cartCall(`/cart/items/${itemId}`, { method: "DELETE" });

  return (
    <Ctx.Provider value={{ user, ready, cart, login, register, logout, refreshUser, loadCart, addToCart, setQty, removeItem }}>
      {children}
    </Ctx.Provider>
  );
}
