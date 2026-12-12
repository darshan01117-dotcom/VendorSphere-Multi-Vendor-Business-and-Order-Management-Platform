import api, { API_BASE_URL } from "./api.js";

const BACKEND_ORIGIN = API_BASE_URL.replace(/\/api\/v1\/?$/, "");

export const adminService = {
  async getDashboard(signal) {
    const response = await api.get("/admin/dashboard", { signal });
    return response.data;
  },

  async getUsers(params = {}, signal) {
    const response = await api.get("/admin/users", { params, signal });
    return response.data;
  },

  async getUserById(userId, signal) {
    const response = await api.get(`/admin/users/${userId}`, { signal });
    return response.data;
  },

  async updateUserStatus(userId, payload, signal) {
    const response = await api.patch(`/admin/users/${userId}/status`, payload, { signal });
    return response.data;
  },

  async getVendors(params = {}, signal) {
    const response = await api.get("/admin/vendors", { params, signal });
    return response.data;
  },

  async getVendorById(vendorId, signal) {
    const response = await api.get(`/admin/vendors/${vendorId}`, { signal });
    return response.data;
  },

  async getVendorHistory(vendorId, signal) {
    const response = await api.get(`/admin/vendors/${vendorId}/history`, { signal });
    return response.data;
  },

  async updateVendorStatus(vendorId, payload, signal) {
    const response = await api.patch(`/admin/vendors/${vendorId}/status`, payload, { signal });
    return response.data;
  },

  async getActivityLogs(params = {}, signal) {
    const response = await api.get("/admin/activity-logs", { params, signal });
    return response.data;
  },

  async getProducts(params = {}, signal) {
    const response = await api.get("/admin/products", { params, signal });
    return response.data;
  },

  async getOrders(params = {}, signal) {
    const response = await api.get("/admin/orders", { params, signal });
    return response.data;
  },

  async getOrderById(orderId, signal) {
    const response = await api.get(`/admin/orders/${orderId}`, { signal });
    return response.data;
  },

  async overrideOrderStatus(orderId, payload, signal) {
    const response = await api.patch(`/admin/orders/${orderId}/status`, payload, { signal });
    return response.data;
  },

  getDocumentFullUrl(downloadPath) {
    if (!downloadPath) return "#";
    return downloadPath.startsWith("http")
      ? downloadPath
      : `${BACKEND_ORIGIN}${downloadPath}`;
  },
};
