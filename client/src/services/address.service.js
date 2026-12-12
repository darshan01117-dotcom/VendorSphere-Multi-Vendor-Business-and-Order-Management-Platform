import api from "./api.js";

export const addressService = {
  async getAddresses(signal) {
    const response = await api.get("/addresses", { signal });
    return response.data;
  },

  async createAddress(payload, signal) {
    const response = await api.post("/addresses", payload, { signal });
    return response.data;
  },

  async updateAddress(addressId, payload, signal) {
    const response = await api.put(`/addresses/${addressId}`, payload, { signal });
    return response.data;
  },

  async deleteAddress(addressId, signal) {
    const response = await api.delete(`/addresses/${addressId}`, { signal });
    return response.data;
  },
};
