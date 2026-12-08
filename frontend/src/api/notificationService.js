import { apiClient } from './apiClient';

export const notificationService = {
  async listNotifications() {
    const res = await apiClient.get('/notifications');
    return res?.notifications || [];
  },
};
