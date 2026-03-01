import { create } from 'zustand';

interface UIState {
  sidebarOpen: boolean;
  isLocked: boolean;
  activeChatId: string | null;
  searchQuery: string;
  toggleSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;
  setLocked: (locked: boolean) => void;
  setActiveChatId: (id: string | null) => void;
  setSearchQuery: (query: string) => void;
  reset: () => void;
}

const defaultState = {
  sidebarOpen: true,
  isLocked: false,
  activeChatId: null as string | null,
  searchQuery: '',
};

export const useUIStore = create<UIState>((set) => ({
  ...defaultState,
  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
  setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),
  setLocked: (isLocked) => set({ isLocked }),
  setActiveChatId: (activeChatId) => set({ activeChatId }),
  setSearchQuery: (searchQuery) => set({ searchQuery }),
  reset: () => set(defaultState),
}));
