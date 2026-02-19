import { create } from 'zustand';
import type { User } from '../types/auth';

interface AuthState {
  accessToken: string | null;
  user: User | null;
  setAuth: (accessToken: string, user: User) => void;
  clearAuth: () => void;
  updateAccessToken: (accessToken: string) => void;
  isAuthenticated: () => boolean;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  accessToken: null,
  user: null,

  setAuth: (accessToken, user) => set({ accessToken, user }),

  clearAuth: () => set({ accessToken: null, user: null }),

  updateAccessToken: (accessToken) => set({ accessToken }),

  isAuthenticated: () => Boolean(get().accessToken),
}));
