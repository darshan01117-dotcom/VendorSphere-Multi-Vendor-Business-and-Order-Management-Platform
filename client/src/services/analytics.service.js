import api from "./api.js";

export const analyticsService = {
  /* Admin */
  async getAdminOverview(params = {}, signal) {
    const res = await api.get("/admin/analytics/overview", { params, signal });
    return res.data;
  },
  async getAdminSales(params = {}, signal) {
    const res = await api.get("/admin/analytics/sales", { params, signal });
    return res.data;
  },
  async getAdminOrders(params = {}, signal) {
    const res = await api.get("/admin/analytics/orders", { params, signal });
    return res.data;
  },
  async getAdminVendors(params = {}, signal) {
    const res = await api.get("/admin/analytics/vendors", { params, signal });
    return res.data;
  },
  async getAdminProducts(params = {}, signal) {
    const res = await api.get("/admin/analytics/products", { params, signal });
    return res.data;
  },
  async getAdminRevenue(params = {}, signal) {
    const res = await api.get("/admin/analytics/revenue", { params, signal });
    return res.data;
  },

  /* Vendor */
  async getVendorOverview(params = {}, signal) {
    const res = await api.get("/vendor/analytics/overview", { params, signal });
    return res.data;
  },
  async getVendorSales(params = {}, signal) {
    const res = await api.get("/vendor/analytics/sales", { params, signal });
    return res.data;
  },
  async getVendorProducts(params = {}, signal) {
    const res = await api.get("/vendor/analytics/products", { params, signal });
    return res.data;
  },
  async getVendorOrders(params = {}, signal) {
    const res = await api.get("/vendor/analytics/orders", { params, signal });
    return res.data;
  },
  async getVendorEarnings(params = {}, signal) {
    const res = await api.get("/vendor/analytics/earnings", { params, signal });
    return res.data;
  },

  /* Customer */
  async getCustomerOverview(params = {}, signal) {
    const res = await api.get("/customer/analytics/overview", { params, signal });
    return res.data;
  },
  async getCustomerOrders(params = {}, signal) {
    const res = await api.get("/customer/analytics/orders", { params, signal });
    return res.data;
  },
};
