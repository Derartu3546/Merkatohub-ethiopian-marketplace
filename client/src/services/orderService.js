import { http } from "./http.js";

export const orderService = {
  checkout: (body) => http.post("/orders/checkout", body),
  list: (page = 1, limit = 10) => http.get(`/orders?page=${page}&limit=${limit}`),
  cancel: (id) => http.post(`/orders/${id}/cancel`)
};