import api from "./api.js";

export const reviewService = {
  async getProductReviews(productId, params = {}, signal) {
    const response = await api.get(`/products/${productId}/reviews`, { params, signal });
    return response.data;
  },

  async getMyReviews(params = {}, signal) {
    const response = await api.get("/reviews/me", { params, signal });
    return response.data;
  },

  async createReview(payload, signal) {
    const response = await api.post("/reviews", payload, { signal });
    return response.data;
  },

  async updateReview(reviewId, payload, signal) {
    const response = await api.put(`/reviews/${reviewId}`, payload, { signal });
    return response.data;
  },

  async deleteReview(reviewId, signal) {
    const response = await api.delete(`/reviews/${reviewId}`, { signal });
    return response.data;
  },
};
