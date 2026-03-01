import { create } from 'zustand';
import type { HealthCheckResult } from '@/types/electron';

export type HealthStatus = 'idle' | 'checking' | 'healthy' | 'degraded' | 'unreachable';

export interface HealthState {
  status: HealthStatus;
  result?: HealthCheckResult;
}

interface HealthStoreState {
  states: Record<string, HealthState>;
  setHealthState: (providerId: string, state: HealthState) => void;
  checkProvider: (providerId: string) => Promise<void>;
  checkAllProviders: (providerIds: string[]) => Promise<void>;
  reset: () => void;
}

const defaultState = {
  states: {} as Record<string, HealthState>,
};

export const useHealthStore = create<HealthStoreState>()((set) => ({
  ...defaultState,

  setHealthState: (providerId, state) =>
    set((s) => ({
      states: { ...s.states, [providerId]: state },
    })),

  checkProvider: async (providerId) => {
    set((s) => ({
      states: { ...s.states, [providerId]: { status: 'checking' } },
    }));

    try {
      const result = await window.electronAPI.providerHealthCheck(providerId);

      let status: HealthStatus = 'unreachable';
      if (result.reachable && result.keyValid === true) {
        status = 'healthy';
      } else if (result.reachable) {
        status = 'degraded';
      }

      set((s) => ({
        states: { ...s.states, [providerId]: { status, result } },
      }));
    } catch {
      set((s) => ({
        states: { ...s.states, [providerId]: { status: 'unreachable' } },
      }));
    }
  },

  checkAllProviders: async (providerIds) => {
    await Promise.allSettled(
      providerIds.map((id) => useHealthStore.getState().checkProvider(id))
    );
  },

  reset: () => set({ states: {} }),
}));
