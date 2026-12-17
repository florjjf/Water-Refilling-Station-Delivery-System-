import { apiClient } from './apiClient';

export const authService = {
  async getNetworkInfo() {
    return apiClient.get('/auth/network-info');
  },
  async getHumanChallenge() {
    return apiClient.get('/auth/human-challenge');
  },
  async login(username, password, extra = {}) {
    return apiClient.post('/auth/login', { username, password, ...extra });
  },
  async register(data) {
    return apiClient.post('/auth/register', data);
  },
  async googleLogin(credential) {
    return apiClient.post('/auth/google', { credential });
  },
  async forgotPassword(data) {
    return apiClient.post('/auth/forgot-password', data);
  },
  async verifyResetCode(data) {
    return apiClient.post('/auth/verify-reset-code', data);
  },
  async resetPassword(data) {
    return apiClient.post('/auth/reset-password', data);
  },
  async me() {
    return apiClient.get('/auth/me');
  },
  async listUsers() {
    return apiClient.get('/auth/users');
  },
  async createUser(data) {
    return apiClient.post('/auth/users', data);
  },
  async updateUserRole(userId, role) {
    return apiClient.patch(`/auth/users/${encodeURIComponent(userId)}/role`, { role });
  },
  async linkUserProfile(userId, data) {
    return apiClient.patch(`/auth/users/${encodeURIComponent(userId)}/profile`, data);
  },
  async switchRole(role) {
    return apiClient.post('/auth/switch-role', { role });
  },
  async testerLogin(role = 'owner') {
    return apiClient.post('/auth/tester-login', { role });
  },
  async logout() {
    return apiClient.post('/auth/logout', {});
  },
};
