import { apiClient } from './apiClient';
import { normalizeRider } from '../utils/normalizers';

export const riderService = {
  async createRider(data) {
    return normalizeRider(await apiClient.post('/riders', data));
  },
  async listRiders(params = {}) {
    const query = new URLSearchParams();
    if (params.page) query.set('page', params.page);
    if (params.limit) query.set('limit', params.limit);
    if (params.search) query.set('search', params.search);
    const qs = query.toString();
    const result = await apiClient.get(`/riders${qs ? `?${qs}` : ''}`);
    return { ...result, riders: (result.riders || []).map(normalizeRider) };
  },
  async getRider(id) {
    return normalizeRider(await apiClient.get(`/riders/${encodeURIComponent(id)}`));
  },
  async updateRider(id, data) {
    return normalizeRider(await apiClient.put(`/riders/${encodeURIComponent(id)}`, data));
  },
  async deleteRider(id) {
    return apiClient.delete(`/riders/${encodeURIComponent(id)}`);
  },
  async getRiderStats() {
    return apiClient.get('/riders/stats');
  },
};
