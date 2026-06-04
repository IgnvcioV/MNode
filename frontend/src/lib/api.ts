import axios, { AxiosError } from "axios";
import { getPendingCount, invalidateCache } from "./db";

const API_BASE = import.meta.env.VITE_API_URL || "/api/v1";

const api = axios.create({
  baseURL: API_BASE,
  headers: { "Content-Type": "application/json" },
});

// Token management
export function getAccessToken(): string | null {
  return localStorage.getItem("access_token");
}

export function getRefreshToken(): string | null {
  return localStorage.getItem("refresh_token");
}

export function setTokens(access: string, refresh: string) {
  localStorage.setItem("access_token", access);
  localStorage.setItem("refresh_token", refresh);
}

export function clearTokens() {
  localStorage.removeItem("access_token");
  localStorage.removeItem("refresh_token");
}

// Request interceptor - adds JWT token
api.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor - handles token refresh + cache
api.interceptors.response.use(
  (response) => {
    // Pasar el estado de conexión
    (response as any)._isOffline = false;
    return response;
  },
  async (error: AxiosError) => {
    const originalRequest = error.config as any;

    // If it's a network error, throw with code for offline detection
    if (!error.response && error.code === "ERR_NETWORK") {
      (error as any)._isOffline = true;
      return Promise.reject(error);
    }

    // Token refresh on 401
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      const refreshToken = getRefreshToken();
      if (refreshToken) {
        try {
          const { data } = await axios.post("/api/v1/auth/refresh/", {
            refresh: refreshToken,
          });
          setTokens(data.access, data.refresh);
          originalRequest.headers.Authorization = `Bearer ${data.access}`;
          return api(originalRequest);
        } catch {
          clearTokens();
          window.location.href = "/login";
        }
      } else {
        clearTokens();
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  },
);

// Exponer para que offlineApi pueda invalidar caché
export { invalidateCache };

export default api;
