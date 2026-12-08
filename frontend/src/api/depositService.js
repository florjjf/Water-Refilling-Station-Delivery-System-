import { apiClient } from './apiClient';
import { normalizeDeposit } from '../utils/normalizers';

export const depositService = {
  async createDeposit(data) {
    return normalizeDeposit(await apiClient.post('/deposits', data));
  },
  async listDeposits(params = {}) {
    const query = new URLSearchParams();
    if (params.page) query.set('page', params.page);
    if (params.limit) query.set('limit', params.limit);
    if (params.status) query.set('status', params.status);
    if (params.search) query.set('search', params.search);
    const qs = query.toString();
    const result = await apiClient.get(`/deposits${qs ? `?${qs}` : ''}`);
    return { ...result, deposits: (result.deposits || []).map(normalizeDeposit) };
  },
  async getDeposit(id) {
    return normalizeDeposit(await apiClient.get(`/deposits/${encodeURIComponent(id)}`));
  },
  async returnDeposit(id, containers) {
    const result = await apiClient.post(`/deposits/${encodeURIComponent(id)}/return`, { containers });
    return { ...result, deposit: normalizeDeposit(result.deposit) };
  },
  async getDepositStats() {
    return apiClient.get('/deposits/stats');
  },
};
