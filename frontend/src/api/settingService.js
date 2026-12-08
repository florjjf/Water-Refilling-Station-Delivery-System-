import { apiClient } from './apiClient';

export const settingService = {
  async getAllSettings() {
    return apiClient.get('/settings');
  },
  async getSetting(key) {
    return apiClient.get(`/settings/${encodeURIComponent(key)}`);
  },
  async updateSetting(key, data) {
    return apiClient.put(`/settings/${encodeURIComponent(key)}`, data);
  },
  async deleteSetting(key) {
    return apiClient.delete(`/settings/${encodeURIComponent(key)}`);
  },
};
