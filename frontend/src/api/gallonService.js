import { apiClient } from './apiClient';
import { normalizeGallon } from '../utils/normalizers';

export const gallonService = {
  async createProduct(data) {
    return normalizeGallon(await apiClient.post('/gallons', data));
  },
  async listProducts(params = {}) {
    const query = new URLSearchParams();
    if (params.page) query.set('page', params.page);
    if (params.limit) query.set('limit', params.limit);
    if (params.search) query.set('search', params.search);
    if (params.lowStock) query.set('lowStock', params.lowStock);
    const qs = query.toString();
    const result = await apiClient.get(`/gallons${qs ? `?${qs}` : ''}`);
    const gallons = result.products || result.gallons || [];
    return { ...result, products: gallons.map(normalizeGallon) };
  },
  async getProduct(id) {
    return normalizeGallon(await apiClient.get(`/gallons/${encodeURIComponent(id)}`));
  },
  async updateProduct(id, data) {
    return normalizeGallon(await apiClient.put(`/gallons/${encodeURIComponent(id)}`, data));
  },
  async adjustStock(id, data) {
    const result = await apiClient.post(`/gallons/${encodeURIComponent(id)}/adjust-stock`, data);
    return { ...result, product: normalizeGallon(result.product) };
  },
  async getStockMovements(params = {}) {
    const query = new URLSearchParams();
    if (params.page) query.set('page', params.page);
    if (params.limit) query.set('limit', params.limit);
    if (params.productId) query.set('productId', params.productId);
    const qs = query.toString();
    return apiClient.get(`/gallons/${encodeURIComponent(params.productId || '')}/movements${qs ? `?${qs}` : ''}`);
  },
  async getStockStats() {
    return apiClient.get('/gallons/stats');
  },
};
