import { apiClient } from './apiClient';

export const storeService = {
  listStores(params = {}) {
    const q = new URLSearchParams();
    if (params.lat !== undefined && params.lat !== null) q.set('lat', params.lat);
    if (params.lng !== undefined && params.lng !== null) q.set('lng', params.lng);
    const qs = q.toString();
    return apiClient.get(`/stores${qs ? `?${qs}` : ''}`);
  },
  getMyStore() {
    return apiClient.get('/stores/mine');
  },
  createStore(payload) {
    return apiClient.post('/stores', payload);
  },
};
