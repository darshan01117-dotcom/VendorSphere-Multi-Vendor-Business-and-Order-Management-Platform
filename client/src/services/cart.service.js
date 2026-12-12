import api from "./api.js";

export const cartService = {
  async getCart(signal) {
    const response = await api.get("/cart", { signal });
    return response.data;
  },

  async addCartItem(payload, signal) {
    const response = await api.post("/cart/items", payload, { signal });
    return response.data;
  },

  async updateCartItem(itemId, payload, signal) {
    const response = await api.patch(`/cart/items/${itemId}`, payload, { signal });
    return response.data;
  },

  async removeCartItem(itemId, signal) {
    const response = await api.delete(`/cart/items/${itemId}`, { signal });
    return response.data;
  },

  async clearCart(signal) {
    const response = await api.delete("/cart", { signal });
    return response.data;
  },
};
