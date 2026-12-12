import api from "./api.js";

export const wishlistService = {
  async getWishlist(signal) {
    const response = await api.get("/wishlist", { signal });
    return response.data;
  },

  async addWishlistItem(productId, signal) {
    const response = await api.post("/wishlist/items", { productId }, { signal });
    return response.data;
  },

  async removeWishlistItem(productId, signal) {
    const response = await api.delete(`/wishlist/items/${productId}`, { signal });
    return response.data;
  },

  async moveToCart(productId, signal) {
    const response = await api.post(`/wishlist/items/${productId}/move-to-cart`, {}, { signal });
    return response.data;
  },
};
