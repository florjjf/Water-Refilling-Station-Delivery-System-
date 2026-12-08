import { apiClient } from './apiClient';
import { normalizeOrder } from '../utils/normalizers';

export const orderService = {
  async createOrder(data) {
    return normalizeOrder(await apiClient.post('/orders', data));
  },
  async listOrders(params = {}) {
    const query = new URLSearchParams();
    if (params.page) query.set('page', params.page);
    if (params.limit) query.set('limit', params.limit);
    if (params.status) query.set('status', params.status);
    if (params.search) query.set('search', params.search);
    if (params.customerId) query.set('customerId', params.customerId);
    const qs = query.toString();
    const result = await apiClient.get(`/orders${qs ? `?${qs}` : ''}`);
    return { ...result, orders: (result.orders || []).map(normalizeOrder) };
  },
  async getOrder(id) {
    return normalizeOrder(await apiClient.get(`/orders/${encodeURIComponent(id)}`));
  },
  async updateOrder(id, data) {
    return normalizeOrder(await apiClient.put(`/orders/${encodeURIComponent(id)}`, data));
  },
  async cancelOrder(id, reason) {
    return normalizeOrder(await apiClient.post(`/orders/${encodeURIComponent(id)}/cancel`, { reason }));
  },
  async getOrderByQr(token) {
    const res = await apiClient.get(`/orders/qr/${encodeURIComponent(token)}`);
    return {
      ...res,
      order: normalizeOrder(res.order),
    };
  },
  async verifyQr(qrToken, options = {}) {
    const payload =
      typeof options === 'boolean'
        ? { qr_token: qrToken, action: options ? 'Delivered' : 'Delivered' }
        : { qr_token: qrToken, action: options.action || 'Delivered', notes: options.notes || '' };
    const res = await apiClient.post('/orders/verify-qr', payload);
    return {
      ...res,
      order: normalizeOrder(res.order),
    };
  },
  async getOrderStats() {
    return apiClient.get('/orders/stats');
  },
};
