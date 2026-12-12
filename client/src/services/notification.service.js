import api from "./api.js";

export const notificationService = {
  async getNotifications(params = {}, signal) {
    const response = await api.get("/notifications", { params, signal });
    return response.data;
  },

  async markAsRead(notificationId, signal) {
    const response = await api.patch(`/notifications/${notificationId}/read`, {}, { signal });
    return response.data;
  },

  async markAllAsRead(signal) {
    const response = await api.patch("/notifications/read-all", {}, { signal });
    return response.data;
  },
};
