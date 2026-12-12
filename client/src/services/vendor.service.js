import api, { API_BASE_URL } from "./api.js";

const BACKEND_ORIGIN = API_BASE_URL.replace(/\/api\/v1\/?$/, "");

export const vendorService = {
  async getVendors(params = {}, signal) {
    const response = await api.get("/vendors", { params, signal });
    return response.data;
  },

  async getVendorById(vendorId, signal) {
    const response = await api.get(`/vendors/${vendorId}`, { signal });
    return response.data;
  },

  async getVendorProducts(vendorId, params = {}, signal) {
    const response = await api.get(`/vendors/${vendorId}/products`, { params, signal });
    return response.data;
  },

  async applyVendor(payload, signal) {
    const response = await api.post("/vendors/apply", payload, { signal });
    return response.data;
  },

  async getMyVendorProfile(signal) {
    const response = await api.get("/vendors/me", { signal });
    return response.data;
  },

  async updateMyVendorProfile(payload, signal) {
    const response = await api.put("/vendors/me", payload, { signal });
    return response.data;
  },

  async listMyDocuments(signal) {
    const response = await api.get("/vendors/me/documents", { signal });
    return response.data;
  },

  async uploadVerificationDocument(file, docType, signal) {
    const formData = new FormData();
    formData.append("docType", docType);
    formData.append("document", file);

    const response = await api.post("/vendors/me/documents", formData, { signal });
    return response.data;
  },

  async resubmitApplication(payload, signal) {
    const response = await api.post("/vendors/me/resubmit", payload, { signal });
    return response.data;
  },

  getDocumentFullUrl(downloadPath) {
    if (!downloadPath) return "#";
    return downloadPath.startsWith("http")
      ? downloadPath
      : `${BACKEND_ORIGIN}${downloadPath}`;
  },
};
