import { apiClient } from './apiClient';
import { normalizeRoute } from '../utils/normalizers';

export const routeService = {
  async createRoute(data) {
    return normalizeRoute(await apiClient.post('/routes', data));
  },
  async listRoutes(params = {}) {
    const query = new URLSearchParams();
    if (params.page) query.set('page', params.page);
    if (params.limit) query.set('limit', params.limit);
    if (params.search) query.set('search', params.search);
    const qs = query.toString();
    const result = await apiClient.get(`/routes${qs ? `?${qs}` : ''}`);
    return { ...result, routes: (result.routes || []).map(normalizeRoute) };
  },
  async getRoute(id) {
    return normalizeRoute(await apiClient.get(`/routes/${encodeURIComponent(id)}`));
  },
  async updateRoute(id, data) {
    return normalizeRoute(await apiClient.put(`/routes/${encodeURIComponent(id)}`, data));
  },
  async deleteRoute(id) {
    return apiClient.delete(`/routes/${encodeURIComponent(id)}`);
  },
  async assignRiderToRoute(id, riderId) {
    return normalizeRoute(await apiClient.post(`/routes/${encodeURIComponent(id)}/assign-rider`, { rider_id: riderId }));
  },
};
