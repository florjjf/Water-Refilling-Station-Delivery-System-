import { apiClient } from './apiClient';
import { normalizeCustomer } from '../utils/normalizers';

export const customerService = {
  async createCustomer(data) {
    return normalizeCustomer(await apiClient.post('/customers', data));
  },
  async listCustomers(params = {}) {
    const query = new URLSearchParams();
    if (params.page) query.set('page', params.page);
    if (params.limit) query.set('limit', params.limit);
    if (params.search) query.set('search', params.search);
    if (params.filter) query.set('filter', params.filter);
    const qs = query.toString();
    const result = await apiClient.get(`/customers${qs ? `?${qs}` : ''}`);
    return { ...result, customers: (result.customers || []).map(normalizeCustomer) };
  },
  async getCustomer(id) {
    return normalizeCustomer(await apiClient.get(`/customers/${encodeURIComponent(id)}`));
  },
  async updateCustomer(id, data) {
    return normalizeCustomer(await apiClient.put(`/customers/${encodeURIComponent(id)}`, data));
  },
  async deleteCustomer(id) {
    return apiClient.delete(`/customers/${encodeURIComponent(id)}`);
  },
};
