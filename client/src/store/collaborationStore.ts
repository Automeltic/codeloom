import { create } from 'zustand';

interface RemoteUser {
  userId: string;
  userName: string;
  cursor: { x: number; y: number } | null;
}

interface CollaborationState {
  connected: boolean;
  users: RemoteUser[];
  setConnected: (connected: boolean) => void;
  setUsers: (users: RemoteUser[]) => void;
  addUser: (user: RemoteUser) => void;
  removeUser: (userId: string) => void;
  updateCursor: (userId: string, cursor: { x: number; y: number }) => void;
  reset: () => void;
}

export const useCollaborationStore = create<CollaborationState>()((set, get) => ({
  connected: false,
  users: [],

  setConnected: (connected) => set({ connected }),

  setUsers: (users) => set({ users }),

  addUser: (user) => {
    const state = get();
    const existing = state.users.find((u) => u.userId === user.userId);
    if (existing) return;
    set({ users: [...state.users, user] });
  },

  removeUser: (userId) => {
    set({ users: get().users.filter((u) => u.userId !== userId) });
  },

  updateCursor: (userId, cursor) => {
    set({
      users: get().users.map((u) =>
        u.userId === userId ? { ...u, cursor } : u
      ),
    });
  },

  reset: () => set({ connected: false, users: [] }),
}));
