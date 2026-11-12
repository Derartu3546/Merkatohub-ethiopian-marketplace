import { http } from "./http.js";

export const cartService = {
  get: () => http.get("/cart").then((d) => d.cart),
  add: (productId, quantity) => http.post("/cart/items", { productId, quantity }).then((d) => d.cart),
  setQuantity: (itemId, quantity) => http.patch(`/cart/items/${itemId}`, { quantity }).then((d) => d.cart),
  remove: (itemId) => http.del(`/cart/items/${itemId}`).then((d) => d.cart)
};