import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface UIState {
  sidebarOpen: boolean;
  isLocked: boolean;
  activeChatId: string | null;
  searchQuery: string;
  scrollToMessageId: string | null;
  highlightTerm: string | null;
  activeTagFilter: string | null;
  compareActive: boolean;
  isOnline: boolean;
  toggleSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;
  setLocked: (locked: boolean) => void;
  setActiveChatId: (id: string | null) => void;
  setSearchQuery: (query: string) => void;
  setScrollTarget: (messageId: string | null, term: string | null) => void;
  clearScrollTarget: () => void;
  setActiveTagFilter: (tag: string | null) => void;
  setCompareActive: (active: boolean) => void;
  setOnline: (online: boolean) => void;
  reset: () => void;
}

const defaultState = {
  sidebarOpen: true,
  isLocked: false,
  activeChatId: null as string | null,
  searchQuery: '',
  scrollToMessageId: null as string | null,
  highlightTerm: null as string | null,
  activeTagFilter: null as string | null,
  compareActive: false,
  isOnline: true,
};

export const useUIStore = create<UIState>()(
  persist(
    (set) => ({
      ...defaultState,
      toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
      setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),
      setLocked: (isLocked) => set({ isLocked }),
      setActiveChatId: (activeChatId) => set({ activeChatId }),
      setSearchQuery: (searchQuery) => set({ searchQuery, highlightTerm: searchQuery || null }),
      setScrollTarget: (messageId, term) => set({ scrollToMessageId: messageId, highlightTerm: term }),
      clearScrollTarget: () => set({ scrollToMessageId: null }),
      setActiveTagFilter: (activeTagFilter) => set({ activeTagFilter }),
      setCompareActive: (compareActive) => set({ compareActive }),
      setOnline: (isOnline) => set({ isOnline }),
      reset: () => set(defaultState),
    }),
    {
      name: 'ui-store',
      partialize: (state) => ({
        activeChatId: state.activeChatId,
        sidebarOpen: state.sidebarOpen,
      }),
    }
  )
);
