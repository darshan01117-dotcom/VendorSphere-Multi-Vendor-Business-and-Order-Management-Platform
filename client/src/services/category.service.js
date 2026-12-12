import api from "./api.js";

export const categoryService = {
  async getCategories(paramsOrSignal = {}, maybeSignal) {
    const isSignalOnly =
      typeof AbortSignal !== "undefined" && paramsOrSignal instanceof AbortSignal;
    const params = isSignalOnly ? {} : paramsOrSignal || {};
    const signal = isSignalOnly ? paramsOrSignal : maybeSignal;
    const response = await api.get("/categories", { params, signal });
    return response.data;
  },

  async getCategoryById(categoryId, signal) {
    const response = await api.get(`/categories/${categoryId}`, { signal });
    return response.data;
  },

  async createCategory(payload, signal) {
    const response = await api.post("/categories", payload, { signal });
    return response.data;
  },

  async updateCategory(categoryId, payload, signal) {
    const response = await api.put(`/categories/${categoryId}`, payload, { signal });
    return response.data;
  },

  async deleteCategory(categoryId, signal) {
    const response = await api.delete(`/categories/${categoryId}`, { signal });
    return response.data;
  },
};
