import { create } from "zustand";
import { getPendingCount, syncAllPendingOps, cleanOldOperations } from "@/lib/db";

interface OfflineState {
  isOnline: boolean;
  pendingCount: number;
  isSyncing: boolean;
  lastSyncAt: string | null;
  setOnline: (online: boolean) => void;
  refreshPendingCount: () => Promise<void>;
  syncNow: () => Promise<void>;
  init: () => void;
}

export const useOfflineStore = create<OfflineState>((set, get) => ({
  isOnline: navigator.onLine,
  pendingCount: 0,
  isSyncing: false,
  lastSyncAt: null,

  setOnline: (online: boolean) => {
    set({ isOnline: online });
    if (online) {
      // Al reconectar, sincronizar pendientes
      get().syncNow();
    }
  },

  refreshPendingCount: async () => {
    const count = await getPendingCount();
    set({ pendingCount: count });
  },

  syncNow: async () => {
    if (get().isSyncing || !get().isOnline) return;
    set({ isSyncing: true });
    try {
      await cleanOldOperations();
      const { synced, failed } = await syncAllPendingOps();
      await get().refreshPendingCount();
      set({
        lastSyncAt: new Date().toISOString(),
        isSyncing: false,
      });
    } catch {
      set({ isSyncing: false });
    }
  },

  init: () => {
    // Escuchar cambios de conectividad
    const handleOnline = () => get().setOnline(true);
    const handleOffline = () => get().setOnline(false);
    const handleQueued = () => get().refreshPendingCount();

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    window.addEventListener("offline-queued", handleQueued);

    // Cargar contador inicial
    get().refreshPendingCount();

    // Sincronizar al inicio si hay conexión
    if (navigator.onLine) {
      get().syncNow();
    }

    // Escuchar mensajes del Service Worker
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.addEventListener("message", (event) => {
        if (event.data?.type === "sync-completed") {
          get().refreshPendingCount();
        }
      });
    }

    // Sync periódico cada 30s cuando hay pendientes
    setInterval(() => {
      const state = get();
      if (state.isOnline && state.pendingCount > 0) {
        state.syncNow();
      }
    }, 30000);
  },
}));
