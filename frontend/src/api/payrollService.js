import { apiClient } from './apiClient';

export const payrollService = {
  getMyPayroll(period = 'weekly') {
    return apiClient.get(`/payroll/me?period=${encodeURIComponent(period)}`);
  },
  listAllPayroll(period = 'weekly') {
    return apiClient.get(`/payroll?period=${encodeURIComponent(period)}`);
  },
  verifyPayroll(payload) {
    return apiClient.post('/payroll/verify', payload);
  },
  listShifts() {
    return apiClient.get('/payroll/shifts');
  },
  setStartingMoney(payload) {
    return apiClient.post('/payroll/shifts/starting-money', payload);
  },
  listAuditLogs(limit = 50) {
    return apiClient.get(`/payroll/audit-logs?limit=${limit}`);
  },
  updateMyLocation(lat, lng) {
    return apiClient.post('/riders/location', { lat, lng });
  },
  listLiveLocations() {
    return apiClient.get('/riders/locations');
  },
};
