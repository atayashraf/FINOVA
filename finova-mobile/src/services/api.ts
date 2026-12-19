import axios, { AxiosInstance, AxiosResponse, AxiosError, InternalAxiosRequestConfig } from 'axios';
import SecureStore from './secureStorage';
import { API_BASE_URL, STORAGE_KEYS } from '../constants';

/**
 * Axios instance with JWT interceptor and error handling.
 */
const api: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// ─── Session-expiry hook ───────────────────────────────────────────
// AuthContext registers a callback so a 401 logs the user out of the UI
// instead of leaving them on authenticated screens with no token.
let onUnauthorized: (() => void) | null = null;
export const setUnauthorizedHandler = (handler: (() => void) | null) => {
  onUnauthorized = handler;
};

// ─── Request Interceptor: Attach JWT Token ─────────────────────────
api.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    try {
      const token = await SecureStore.getItemAsync(STORAGE_KEYS.AUTH_TOKEN);
      if (token && config.headers) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (error) {
      console.warn('Failed to get auth token:', error);
    }
    return config;
  },
  (error: AxiosError) => Promise.reject(error)
);

// ─── Response Interceptor: Handle Errors ───────────────────────────
api.interceptors.response.use(
  (response: AxiosResponse) => response,
  async (error: any) => {
    if (error.response) {
      const { status, data } = error.response;

      if (status === 401) {
        // Token expired or invalid — clear stored token
        await SecureStore.deleteItemAsync(STORAGE_KEYS.AUTH_TOKEN);
        onUnauthorized?.();
      }

      return Promise.reject({
        status,
        message: data?.error || 'Something went wrong',
      });
    }

    if (error.request) {
      return Promise.reject({
        status: 0,
        message: 'Network error. Please check your connection.',
      });
    }

    return Promise.reject({
      status: -1,
      message: error.message || 'Unknown error occurred',
    });
  }
);

export default api;
