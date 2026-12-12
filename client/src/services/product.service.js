import api from "./api.js";

export const productService = {
  async getProducts(params = {}, signal) {
    const response = await api.get("/products", { params, signal });
    return response.data;
  },

  async getMyProducts(params = {}, signal) {
    const response = await api.get("/products/my", { params, signal });
    return response.data;
  },

  async getAdminProducts(params = {}, signal) {
    const response = await api.get("/products/admin/all", { params, signal });
    return response.data;
  },

  async getProductById(productId, signal) {
    const response = await api.get(`/products/${productId}`, { signal });
    return response.data;
  },

  async getProductReviews(productId, params = {}, signal) {
    const response = await api.get(`/products/${productId}/reviews`, { params, signal });
    return response.data;
  },

  async getProductBySlug(slug, signal) {
    const response = await api.get(`/products/slug/${slug}`, { signal });
    return response.data;
  },

  async createProduct(payload, signal) {
    const response = await api.post("/products", payload, { signal });
    return response.data;
  },

  async updateProduct(productId, payload, signal) {
    const response = await api.put(`/products/${productId}`, payload, { signal });
    return response.data;
  },

  async updateProductStock(productId, payload, signal) {
    const response = await api.patch(`/products/${productId}/stock`, payload, { signal });
    return response.data;
  },

  async moderateProduct(productId, payload, signal) {
    const response = await api.patch(`/products/${productId}/status`, payload, { signal });
    return response.data;
  },

  async uploadProductImages(productId, files = [], signal) {
    const formData = new FormData();
    for (const file of files) {
      formData.append("images", file);
    }
    const response = await api.post(`/products/${productId}/images`, formData, { signal });
    return response.data;
  },

  async setPrimaryImage(productId, imageId, signal) {
    const response = await api.patch(`/products/${productId}/images/${imageId}/primary`, {}, { signal });
    return response.data;
  },

  async deleteProductImage(productId, imageId, signal) {
    const response = await api.delete(`/products/${productId}/images/${imageId}`, { signal });
    return response.data;
  },

  async deleteProduct(productId, signal) {
    const response = await api.delete(`/products/${productId}`, { signal });
    return response.data;
  },
};
