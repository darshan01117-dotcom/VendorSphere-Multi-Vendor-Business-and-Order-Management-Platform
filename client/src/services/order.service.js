import api from "./api.js";

export const orderService = {
  async checkout(payload, signal) {
    const response = await api.post("/orders/checkout", payload, { signal });
    return response.data;
  },

  async createOrder(payload, signal) {
    const response = await api.post("/orders", payload, { signal });
    return response.data;
  },

  async getMyOrders(params = {}, signal) {
    const response = await api.get("/orders/my", { params, signal });
    return response.data;
  },

  async getOrderById(orderId, signal) {
    const response = await api.get(`/orders/${orderId}`, { signal });
    return response.data;
  },

  async cancelOrder(orderId, payload = {}, signal) {
    const response = await api.patch(`/orders/${orderId}/cancel`, payload, { signal });
    return response.data;
  },

  async requestReturn(orderId, payload, signal) {
    const response = await api.patch(`/orders/${orderId}/return`, payload, { signal });
    return response.data;
  },

  async getVendorOrders(params = {}, signal) {
    const response = await api.get("/vendor-orders/my", { params, signal });
    return response.data;
  },

  async getVendorOrderById(vendorOrderId, signal) {
    const response = await api.get(`/vendor-orders/${vendorOrderId}`, { signal });
    return response.data;
  },

  async updateVendorOrderStatus(vendorOrderId, payload, signal) {
    const response = await api.patch(`/vendor-orders/${vendorOrderId}/status`, payload, { signal });
    return response.data;
  },
};
