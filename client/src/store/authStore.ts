import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
});

interface User {
  id: string;
  email: string;
  name: string;
  authProvider: string;
  avatarUrl?: string;
}

interface AuthState {
  token: string | null;
  user: User | null;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, name: string, password: string) => Promise<void>;
  oauthLogin: (provider: string, code: string) => Promise<void>;
  logout: () => void;
  setToken: (token: string) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,

      login: async (email: string, password: string) => {
        const { data } = await api.post('/auth/login', { email, password });
        set({ token: data.token, user: data.user });
      },

      register: async (email: string, name: string, password: string) => {
        const { data } = await api.post('/auth/register', { email, name, password });
        set({ token: data.token, user: data.user });
      },

      oauthLogin: async (provider: string, code: string) => {
        const { data } = await api.post('/auth/oauth', { provider, code });
        set({ token: data.token, user: data.user });
      },

      logout: () => {
        set({ token: null, user: null });
      },

      setToken: (token: string) => {
        set({ token });
      },
    }),
    {
      name: 'codeloom-auth',
      partialize: (state) => ({ token: state.token, user: state.user }),
    }
  )
);

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export { api };
