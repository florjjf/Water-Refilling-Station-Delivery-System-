import { authStorage } from './authStorage';

const envApiUrl = import.meta.env.VITE_API_URL;

function resolveApiBaseUrl() {
  if (typeof window !== 'undefined' && window.location?.hostname) {
    const { hostname, port } = window.location;
    const isLocalhost = hostname === 'localhost' || hostname === '127.0.0.1';
    if (port === '5173' && (!envApiUrl || envApiUrl.includes('localhost') || envApiUrl.includes('127.0.0.1'))) {
      return '/api/v1';
    }
    if (!isLocalhost) {
      if (envApiUrl && envApiUrl.includes('localhost')) {
        return envApiUrl.replace('localhost', hostname);
      }
      if (envApiUrl && envApiUrl.includes('127.0.0.1')) {
        return envApiUrl.replace('127.0.0.1', hostname);
      }
      if (!envApiUrl) {
        return `${window.location.protocol}//${hostname}:5000/api/v1`;
      }
    }
  }
  return envApiUrl || 'http://localhost:5000/api/v1';
}

export const API_BASE_URL = resolveApiBaseUrl();

export class ApiError extends Error {
  constructor(message, status = 500, code = null, data = null) {
    super(message || 'An unexpected server error occurred.');
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.data = data;
  }
}

async function parseResponseBody(response) {
  if (response.status === 204) return null;
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    if (response.ok) {
      throw new ApiError('The server returned an unexpected response format.', response.status, 'INVALID_RESPONSE');
    }
    return null;
  }
  try {
    return await response.json();
  } catch (error) {
    throw new ApiError('The server returned invalid JSON.', response.status, 'INVALID_RESPONSE', error);
  }
}

async function handleCommonErrors(response, body, endpoint, options, tokenSent) {
  if (response.status === 401) {
    const code = (body && (body.code || (body.data && body.data.code))) || 'UNAUTHORIZED';
    const isAuthEndpoint =
      endpoint.includes('/auth/login') ||
      endpoint.includes('/auth/register');

    if (tokenSent && !isAuthEndpoint) {
      authStorage.clearAll();
      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('aguavita:auth:expired', {
            detail: {
              message: (body && body.message) || 'Your session has expired. Please log in again.',
              code,
            },
          })
        );
      }
    }
    throw new ApiError((body && body.message) || 'Unauthorized.', 401, code);
  }

  if (!response.ok) {
    const message = (body && body.message) || `Request failed with status ${response.status}.`;
    const code = (body && body.code) || null;
    throw new ApiError(message, response.status, code, body ? body.data : null);
  }
}

async function request(endpoint, options = {}) {
  const url = endpoint.startsWith('http') ? endpoint : `${API_BASE_URL}${endpoint}`;
  const token = authStorage.getToken();

  const headers = { ...options.headers };
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
  if (!isFormData && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  if (token && !headers['Authorization']) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  try {
    const activeStoreRaw = typeof localStorage !== 'undefined' ? localStorage.getItem('aguavita_active_store') : null;
    if (activeStoreRaw && !headers['x-store-id']) {
      const parsedStore = JSON.parse(activeStoreRaw);
      if (parsedStore?.store_id && !String(parsedStore.store_id).startsWith('store-')) {
        headers['x-store-id'] = String(parsedStore.store_id);
      }
    }
  } catch {
    // Ignore storage parse error
  }

  const config = {
    ...options,
    headers,
    credentials: 'include',
  };

  if (config.body && typeof config.body === 'object' && !isFormData) {
    config.body = JSON.stringify(config.body);
  }

  let response;
  try {
    response = await fetch(url, config);
  } catch {
    throw new ApiError('Unable to connect to the AguaVita server. Please check your network connection.', 0, 'NETWORK_ERROR');
  }

  const body = await parseResponseBody(response);
  await handleCommonErrors(response, body, endpoint, options, Boolean(token));

  return body ? body.data : null;
}

export const apiClient = {
  get: (url, opts) => request(url, { ...opts, method: 'GET' }),
  post: (url, body, opts) => request(url, { ...opts, method: 'POST', body }),
  put: (url, body, opts) => request(url, { ...opts, method: 'PUT', body }),
  patch: (url, body, opts) => request(url, { ...opts, method: 'PATCH', body }),
  delete: (url, opts = {}) => request(url, { ...opts, method: 'DELETE' }),
};
