import { create } from 'zustand';
import type { UpdateStatus } from '@/types/electron';

interface UpdateState {
  status: UpdateStatus['status'];
  availableVersion: string | null;
  currentVersion: string | null;
  downloadPercent: number;
  errorMessage: string | null;
  setStatus: (update: UpdateStatus) => void;
  setCurrentVersion: (version: string) => void;
}

export const useUpdateStore = create<UpdateState>()((set) => ({
  status: 'not-available' as const,
  availableVersion: null,
  currentVersion: null,
  downloadPercent: 0,
  errorMessage: null,

  setStatus: (update: UpdateStatus) => {
    switch (update.status) {
      case 'checking':
        set({ status: 'checking', errorMessage: null });
        break;
      case 'available':
        set({ status: 'available', availableVersion: update.version, errorMessage: null });
        break;
      case 'not-available':
        set({ status: 'not-available', errorMessage: null });
        break;
      case 'downloading':
        set({ status: 'downloading', downloadPercent: update.percent, errorMessage: null });
        break;
      case 'downloaded':
        set({ status: 'downloaded', availableVersion: update.version, errorMessage: null });
        break;
      case 'error':
        set({ status: 'error', errorMessage: update.message });
        break;
    }
  },

  setCurrentVersion: (currentVersion: string) => set({ currentVersion }),
}));
