import { http } from "./http.js";

export const paymentService = {
  initialize: (paymentId) => http.post(`/payments/${paymentId}/initialize`),
  verify: (paymentId) => http.post(`/payments/${paymentId}/verify`)
};