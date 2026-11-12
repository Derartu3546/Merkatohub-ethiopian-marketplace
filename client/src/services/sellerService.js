import { http } from "./http.js";

export const sellerService = {
  me: () => http.get("/sellers/me").then((d) => d.seller),
  apply: (body) => http.post("/sellers/apply", body).then((d) => d.seller),
  products: () => http.get("/seller/products").then((d) => d.products),
  createProduct: (body) => http.post("/seller/products", body).then((d) => d.product),
  updateProduct: (id, body) => http.patch(`/seller/products/${id}`, body).then((d) => d.product),
  archiveProduct: (id) => http.del(`/seller/products/${id}`),
  uploadImage: (file) => {
    const form = new FormData();
    form.append("image", file);
    return http.upload("/seller/uploads", form).then((d) => d.url);
  },
  orders: () => http.get("/orders").then((d) => d.orders),
  advanceOrder: (id, status) => http.patch(`/orders/${id}/status`, { status })
};