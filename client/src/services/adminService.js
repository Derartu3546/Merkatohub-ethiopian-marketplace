import { http } from "./http.js";

export const adminService = {
  sellers: (status) => http.get(`/admin/sellers?status=${status}`).then((d) => d.sellers),
  approve: (id) => http.patch(`/admin/sellers/${id}/approve`),
  reject: (id, reason) => http.patch(`/admin/sellers/${id}/reject`, reason ? { reason } : {}),
  createCategory: (name) => http.post("/admin/categories", { name }).then((d) => d.category)
};