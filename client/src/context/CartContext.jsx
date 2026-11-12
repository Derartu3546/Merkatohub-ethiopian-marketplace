import { createContext, useContext, useEffect, useState } from "react";
import { cartService } from "../services/cartService.js";
import { useAuth } from "./AuthContext.jsx";

const CartCtx = createContext(null);
export const useCart = () => useContext(CartCtx);

const EMPTY = { items: [], itemCount: 0, subtotal: "0.00" };

export function CartProvider({ children }) {
  const { user } = useAuth();
  const [cart, setCart] = useState(null);

  const refresh = () => cartService.get().then(setCart).catch(() => setCart(EMPTY));

  useEffect(() => {
    if (!user) { setCart(null); return; }
    refresh();
  }, [user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const mutate = async (fn) => { const next = await fn(); setCart(next); return next; };

  const value = {
    cart,
    count: cart?.itemCount ?? 0,
    refresh,
    add: (productId, qty) => mutate(() => cartService.add(productId, qty)),
    setQuantity: (itemId, qty) => mutate(() => cartService.setQuantity(itemId, qty)),
    remove: (itemId) => mutate(() => cartService.remove(itemId))
  };

  return <CartCtx.Provider value={value}>{children}</CartCtx.Provider>;
}