const TOKEN_KEY = 'aguavita_token';
const USER_KEY = 'aguavita_user';

// Use sessionStorage so each browser tab maintains its own independent user session
// (enabling simultaneous Owner, Staff, Rider, and Customer testing across tabs).
export const authStorage = {
  getToken() {
    try {
      return sessionStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },
  setToken(token) {
    try {
      sessionStorage.setItem(TOKEN_KEY, token);
    } catch {}
  },
  clearToken() {
    try {
      sessionStorage.removeItem(TOKEN_KEY);
    } catch {}
  },
  getUser() {
    try {
      const raw = sessionStorage.getItem(USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },
  setUser(user) {
    try {
      sessionStorage.setItem(USER_KEY, JSON.stringify(user));
    } catch {}
  },
  clearUser() {
    try {
      sessionStorage.removeItem(USER_KEY);
    } catch {}
  },
  clearAll() {
    this.clearToken();
    this.clearUser();
  },
};
