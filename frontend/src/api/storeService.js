import { apiClient } from './apiClient';

const ACTIVE_STORE_KEY = 'aguavita_active_store';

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
  verifyStoreCode(storeId, code, targetRole = null) {
    return apiClient.post(`/stores/${encodeURIComponent(storeId)}/verify-code`, { code, targetRole });
  },
  updateStore(id, payload) {
    return apiClient.put(`/stores/${encodeURIComponent(id)}`, payload);
  },
  deleteStore(id) {
    return apiClient.delete(`/stores/${encodeURIComponent(id)}`);
  },
  sendSpecialOrderRequest(payload) {
    return apiClient.post('/notifications/special-order', payload);
  },
  setActiveStore(store) {
    try {
      if (store) localStorage.setItem(ACTIVE_STORE_KEY, JSON.stringify(store));
      else localStorage.removeItem(ACTIVE_STORE_KEY);
    } catch {
      // Ignore storage errors
    }
  },
  getActiveStore() {
    try {
      const raw = localStorage.getItem(ACTIVE_STORE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },
};
