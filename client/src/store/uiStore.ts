import { create } from 'zustand';

interface UIState {
  sidebarOpen: boolean;
  activePanel: 'blocks' | 'plugins' | 'chat' | 'history' | null;
  theme: 'dark' | 'light';
  setSidebarOpen: (open: boolean) => void;
  toggleSidebar: () => void;
  setActivePanel: (panel: 'blocks' | 'plugins' | 'chat' | 'history' | null) => void;
  setTheme: (theme: 'dark' | 'light') => void;
}

export const useUIStore = create<UIState>()((set) => ({
  sidebarOpen: true,
  activePanel: 'blocks',
  theme: 'dark',

  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
  setActivePanel: (panel) => set({ activePanel: panel }),
  setTheme: (theme) => set({ theme }),
}));
