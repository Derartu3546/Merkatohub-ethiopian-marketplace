import { http } from "./http.js";

export const authService = {
  me: () => http.get("/auth/me").then((d) => d.user),
  login: (body) => http.post("/auth/login", body).then((d) => d.user),
  register: (body) => http.post("/auth/register", body).then((d) => d.user),
  logout: () => http.post("/auth/logout"),
  forgotPassword: (email) => http.post("/auth/forgot-password", { email }),
  resetPassword: (body) => http.post("/auth/reset-password", body)
};