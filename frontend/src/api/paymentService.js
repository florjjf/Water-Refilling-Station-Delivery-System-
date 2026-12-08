import { apiClient } from './apiClient';
import { normalizePayment } from '../utils/normalizers';

export const paymentService = {
  async createPayment(data) {
    return normalizePayment(await apiClient.post('/payments', data));
  },
  async listPayments(params = {}) {
    const query = new URLSearchParams();
    if (params.page) query.set('page', params.page);
    if (params.limit) query.set('limit', params.limit);
    if (params.search) query.set('search', params.search);
    const qs = query.toString();
    const result = await apiClient.get(`/payments${qs ? `?${qs}` : ''}`);
    return { ...result, payments: (result.payments || []).map(normalizePayment) };
  },
  async getPayment(id) {
    return normalizePayment(await apiClient.get(`/payments/${encodeURIComponent(id)}`));
  },
  async getPaymentStats() {
    return apiClient.get('/payments/stats');
  },
};
