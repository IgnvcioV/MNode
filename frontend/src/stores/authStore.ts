import { create } from "zustand";
import api, { setTokens, clearTokens, getAccessToken } from "@/lib/api";
import type { User } from "@/types";

interface AuthState {
  user: User | null;
  loading: boolean;
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
  loadUser: () => Promise<void>;
  isAdmin: boolean;
  isTecnico: boolean;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  loading: true,

  isAdmin: false,
  isTecnico: false,

  login: async (username: string, password: string) => {
    const { data } = await api.post("/auth/login/", { username, password });
    setTokens(data.access, data.refresh);
    set({ user: data.user, isAdmin: data.user.rol === "admin", isTecnico: data.user.rol === "tecnico" });
  },

  logout: () => {
    clearTokens();
    set({ user: null, isAdmin: false, isTecnico: false });
  },

  loadUser: async () => {
    const token = getAccessToken();
    if (!token) {
      set({ loading: false });
      return;
    }
    try {
      const { data } = await api.get("/auth/me/");
      set({ user: data, isAdmin: data.rol === "admin", isTecnico: data.rol === "tecnico", loading: false });
    } catch {
      clearTokens();
      set({ user: null, loading: false });
    }
  },
}));
