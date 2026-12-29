import axios from 'axios';

/**
 * Axios instance for CodeClash API.
 * Uses cookie credentials, attaches Bearer access token, and auto-refreshes once on 401.
 */
const api = axios.create({
  baseURL: `${(import.meta.env.VITE_API_URL || '').replace(/\/$/, '')}/api`,
  withCredentials: true,
  timeout: 45000,
  headers: {
    'Content-Type': 'application/json',
  },
});

const RETRYABLE_POST_PATHS = [
  '/auth/login',
  '/auth/register',
  '/auth/verify-email',
  '/auth/resend-verification',
  '/auth/refresh',
];
const MAX_NETWORK_RETRIES = 2;

function isRetryableNetworkError(error) {
  if (error.response || error.code === 'ERR_CANCELED') return false;
  const req = error.config;
  if (!req) return false;
  const method = (req.method || 'get').toLowerCase();
  if (method === 'get' || method === 'head' || method === 'options') return true;
  const url = req.url || '';
  return RETRYABLE_POST_PATHS.some((p) => url.includes(p));
}

let accessToken = null;
let refreshHandler = null;
let refreshPromise = null;

export function setAccessToken(token) {
  accessToken = token;
  if (token) {
    api.defaults.headers.common.Authorization = `Bearer ${token}`;
  } else {
    delete api.defaults.headers.common.Authorization;
  }
}

export function getAccessToken() {
  return accessToken;
}

export function registerRefreshHandler(fn) {
  refreshHandler = fn;
}

const SKIP_REFRESH_PATHS = [
  '/auth/login',
  '/auth/register',
  '/auth/verify-email',
  '/auth/resend-verification',
  '/auth/refresh',
  '/auth/logout',
];

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const status = error.response?.status;
    const reqUrl = originalRequest?.url || '';

    // Automatically retry transient network errors (e.g., brief server restart / cold start)
    if (isRetryableNetworkError(error)) {
      const retryCount = originalRequest._networkRetryCount || 0;
      if (retryCount < MAX_NETWORK_RETRIES) {
        originalRequest._networkRetryCount = retryCount + 1;
        const delayMs = 1500 * originalRequest._networkRetryCount;
        await new Promise((resolve) => setTimeout(resolve, delayMs));
        return api(originalRequest);
      }
    }

    const shouldRefresh =
      status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      refreshHandler &&
      !SKIP_REFRESH_PATHS.some((p) => reqUrl.includes(p));

    if (shouldRefresh) {
      originalRequest._retry = true;
      try {
        if (!refreshPromise) {
          refreshPromise = Promise.resolve(refreshHandler()).finally(() => {
            refreshPromise = null;
          });
        }
        const refreshedUser = await refreshPromise;
        if (refreshedUser && getAccessToken()) {
          originalRequest.headers = originalRequest.headers || {};
          originalRequest.headers.Authorization = `Bearer ${getAccessToken()}`;
          return api(originalRequest);
        }
      } catch {
        // Fall through to structured error rejection
      }
    }

    const payload = error.response?.data;
    if (payload?.error) {
      const err = new Error(payload.error.message || 'Request failed');
      err.code = payload.error.code;
      err.status = status;
      return Promise.reject(err);
    }
    if (!error.response) {
      const err = new Error(
        'Unable to reach the server. Please check your connection and try again.'
      );
      err.code = 'NETWORK_ERROR';
      return Promise.reject(err);
    }
    return Promise.reject(error);
  }
);

export default api;
