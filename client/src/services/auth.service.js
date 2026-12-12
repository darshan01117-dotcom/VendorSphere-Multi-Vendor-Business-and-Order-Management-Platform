import api, { setCsrfToken } from "./api.js";

export const authService = {
  async getCsrfToken(signal) {
    const response = await api.get("/auth/csrf-token", { signal });
    return response.data;
  },

  async register(payload, signal) {
    const response = await api.post("/auth/register", payload, { signal });
    return response.data;
  },

  async login(payload, signal) {
    const response = await api.post("/auth/login", payload, { signal });
    return response.data;
  },

  async logout() {
    const response = await api.post("/auth/logout");
    setCsrfToken(null);
    return response.data;
  },

  async getCurrentUser(signal) {
    const response = await api.get("/auth/me", { signal, skipAuthEvent: true });
    return response.data;
  },

  async updateProfile(payload, signal) {
    const response = await api.put("/auth/me", payload, { signal });
    return response.data;
  },

  async forgotPassword(payload, signal) {
    const response = await api.post("/auth/forgot-password", payload, { signal });
    return response.data;
  },

  async resetPassword(payload, signal) {
    const response = await api.post("/auth/reset-password", payload, { signal });
    return response.data;
  },
};
