import { apiClient } from './apiClient';
import { normalizeDelivery, normalizeOrder, normalizePayment } from '../utils/normalizers';

export const reportService = {
  async getDashboardStats() {
    return apiClient.get('/reports/dashboard-stats');
  },
  async getRecentOrders(limit = 5) {
    return (await apiClient.get(`/reports/recent-orders?limit=${limit}`)).map(normalizeOrder);
  },
  async getRecentDeliveries(limit = 5) {
    return (await apiClient.get(`/reports/recent-deliveries?limit=${limit}`)).map(normalizeDelivery);
  },
  async getOrdersByDateRange(start, end) {
    return (await apiClient.get(`/reports/orders/date-range?start=${start}&end=${end}`)).map(normalizeOrder);
  },
  async getDeliveriesByDateRange(start, end) {
    return (await apiClient.get(`/reports/deliveries/date-range?start=${start}&end=${end}`)).map(normalizeDelivery);
  },
  async getPaymentsByDateRange(start, end) {
    return (await apiClient.get(`/reports/payments/date-range?start=${start}&end=${end}`)).map(normalizePayment);
  },
};
