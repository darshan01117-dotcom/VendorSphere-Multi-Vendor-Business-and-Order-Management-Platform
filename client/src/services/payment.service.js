import api from "./api.js";

export const paymentService = {
  async simulatePayment(payload, signal) {
    const response = await api.post("/payments/simulate", payload, { signal });
    return response.data;
  },

  async getPaymentById(paymentId, signal) {
    const response = await api.get(`/payments/${paymentId}`, { signal });
    return response.data;
  },
};
