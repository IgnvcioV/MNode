import api from "./api";
import { queueOperation, cacheData, getCachedData, invalidateCache } from "./db";
import { getAccessToken } from "./api";

// ─── Mutation types that can be queued offline ────────────

type MutationMethod = "POST" | "PUT" | "PATCH" | "DELETE";

interface OfflineMutation {
  method: MutationMethod;
  url: string;
  data?: unknown;
}

// ─── Cached GET endpoints ─────────────────────────────────

const CACHEABLE_ENDPOINTS = [
  { pattern: "/condominios/", ttl: 600 },       // 10 min
  { pattern: "/maquinas/", ttl: 300 },          // 5 min
  { pattern: "/productos/", ttl: 600 },         // 10 min
  { pattern: "/mantenimientos/", ttl: 120 },    // 2 min
  { pattern: "/auth/users/", ttl: 600 },        // 10 min
  { pattern: "/v2/dashboard/resumen/", ttl: 60 }, // 1 min
];

function getCacheTtl(url: string): number | null {
  for (const ep of CACHEABLE_ENDPOINTS) {
    if (url.includes(ep.pattern)) return ep.ttl;
  }
  return null;
}

// ─── Offline-safe API calls ───────────────────────────────

export async function offlineGet<T>(url: string): Promise<T> {    try {
      const response = await api.get<T>(url);
      // Cache only successful responses
      if (response.status === 200) {
        const ttl = getCacheTtl(url);
        if (ttl !== null && response.data) {
          await cacheData(url, response.data, ttl);
        }
      }
      return response.data;
    } catch (error: any) {
      // If offline or network error, try cache
      const isOffline = !navigator.onLine || error?.code === "ERR_NETWORK";
      if (isOffline) {
        const cached = await getCachedData<T>(url);
        if (cached !== null) {
          return cached;
        }
      }
      throw error;
    }
}

export async function offlineMutate<T>(
  method: MutationMethod,
  url: string,
  data?: unknown,
): Promise<T> {
  // Helper to queue and notify
  const queueAndNotify = async () => {
    await queueOperation({
      method, url, data,
      headers: { Authorization: `Bearer ${getAccessToken() || ""}` },
      maxRetries: 5,
    });
    // Notify store via window event (avoids circular imports)
    window.dispatchEvent(new CustomEvent("offline-queued"));
  };

  // If online, execute directly
  if (navigator.onLine) {
    try {
      const response = await api.request<T>({ method, url, data });
      // Invalidate related cache entries
      const baseUrl = url.split("?")[0];
      await invalidateCache(baseUrl);
      return response.data;
    } catch (error: any) {
      // If it's a network error, queue it
      if (!navigator.onLine || error?.code === "ERR_NETWORK") {
        await queueAndNotify();
        return {} as T;
      }
      throw error;
    }
  }

  // If offline, queue the operation
  await queueAndNotify();
  return {} as T;
}

// ─── Convenience wrappers ─────────────────────────────────

export const offlineApi = {
  get: <T>(url: string) => offlineGet<T>(url),
  post: <T>(url: string, data?: unknown) => offlineMutate<T>("POST", url, data),
  put: <T>(url: string, data?: unknown) => offlineMutate<T>("PUT", url, data),
  patch: <T>(url: string, data?: unknown) => offlineMutate<T>("PATCH", url, data),
  delete: <T>(url: string) => offlineMutate<T>("DELETE", url),
};
