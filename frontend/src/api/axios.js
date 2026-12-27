import axios from 'axios';
import { API_BASE_URL } from '../data/studentDashboard';

const api = axios.create({
  baseURL: `${API_BASE_URL}/api`,
  withCredentials: true,
});

const AUTH_SKIP_URLS = ['/auth/login', '/auth/signup', '/auth/refresh', '/auth/logout'];
let refreshPromise = null;

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const reqUrl = originalRequest?.url || '';
    const shouldSkip = AUTH_SKIP_URLS.some(path => reqUrl.includes(path));

      if (error.response?.status === 401 && originalRequest && !originalRequest._retry && !shouldSkip) {
        originalRequest._retry = true;
        try {
          if (!refreshPromise) {
            refreshPromise = axios
              .post(`${API_BASE_URL}/api/auth/refresh`, {}, { withCredentials: true })
              .then(({ data }) => {
                if (!data?.accessToken) {
                  throw new Error('Missing refreshed access token');
                }
                localStorage.setItem('token', data.accessToken);
                return data.accessToken;
              })
              .finally(() => {
                refreshPromise = null;
              });
          }

          const nextToken = await refreshPromise;
          originalRequest.headers = originalRequest.headers || {};
          originalRequest.headers.Authorization = `Bearer ${nextToken}`;
          return api(originalRequest);
        } catch (err) {
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('clubora:auth-expired'));
            if (!window.location.hash.startsWith('#/login')) {
              window.location.href = '/#/login';
            }
          }
          return Promise.reject(err);
        }
      }
      return Promise.reject(error);
    }
);

export default api;
