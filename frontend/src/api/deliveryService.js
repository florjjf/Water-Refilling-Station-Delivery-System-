import { apiClient } from './apiClient';
import { normalizeDelivery } from '../utils/normalizers';

export const deliveryService = {
  async createDelivery(data) {
    return normalizeDelivery(await apiClient.post('/deliveries', data));
  },
  async listDeliveries(params = {}) {
    const query = new URLSearchParams();
    if (params.page) query.set('page', params.page);
    if (params.limit) query.set('limit', params.limit);
    if (params.status) query.set('status', params.status);
    if (params.search) query.set('search', params.search);
    if (params.riderId) query.set('riderId', params.riderId);
    const qs = query.toString();
    const result = await apiClient.get(`/deliveries${qs ? `?${qs}` : ''}`);
    return { ...result, deliveries: (result.deliveries || []).map(normalizeDelivery) };
  },
  async getDelivery(id) {
    return normalizeDelivery(await apiClient.get(`/deliveries/${encodeURIComponent(id)}`));
  },
  async updateDelivery(id, data) {
    return normalizeDelivery(await apiClient.put(`/deliveries/${encodeURIComponent(id)}`, data));
  },
  async updateStatus(id, status) {
    return normalizeDelivery(await apiClient.patch(`/deliveries/${encodeURIComponent(id)}/status`, { status }));
  },
  async assignRider(id, riderId) {
    return normalizeDelivery(await apiClient.post(`/deliveries/${encodeURIComponent(id)}/assign-rider`, { rider_id: riderId }));
  },
  async getDeliveryStats() {
    return apiClient.get('/deliveries/stats');
  },
};
