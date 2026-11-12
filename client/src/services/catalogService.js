import { http } from "./http.js";

export const catalogService = {
  categories: () => http.get("/categories").then((d) => d.categories),
  products: (params = {}) => {
    const clean = Object.entries(params).filter(([, v]) => v !== "" && v != null);
    return http.get(`/products?${new URLSearchParams(clean)}`);
  },
  product: (id) => http.get(`/products/${id}`).then((d) => d.product)
};