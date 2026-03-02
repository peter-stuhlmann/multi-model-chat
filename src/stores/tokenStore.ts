import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type UsageType = 'text' | 'image';

export interface TokenUsageEntry {
  providerId: string;
  modelId: string;
  date: string;
  timestamp?: number;
  tokensInput: number;
  tokensOutput: number;
  cost: number;
  type?: UsageType;
}

export interface Budget {
  providerId: string;
  monthlyLimit: number;
  warningThreshold: number;
  currentUsage: number;
}

interface TokenState {
  usage: TokenUsageEntry[];
  budgets: Budget[];
  setUsage: (usage: TokenUsageEntry[]) => void;
  setBudgets: (budgets: Budget[]) => void;
  addUsage: (entry: TokenUsageEntry) => void;
  updateBudget: (providerId: string, update: Partial<Omit<Budget, 'providerId'>>) => void;
  reset: () => void;
}

export const useTokenStore = create<TokenState>()(
  persist(
    (set) => ({
      usage: [],
      budgets: [],
      setUsage: (usage) => set({ usage }),
      setBudgets: (budgets) => set({ budgets }),
      addUsage: (entry) => set((s) => ({ usage: [...s.usage, entry] })),
      updateBudget: (providerId, update) =>
        set((s) => {
          const existing = s.budgets.find((b) => b.providerId === providerId);
          if (existing) {
            return {
              budgets: s.budgets.map((b) =>
                b.providerId === providerId ? { ...b, ...update } : b
              ),
            };
          }
          // Create new budget entry
          return {
            budgets: [
              ...s.budgets,
              {
                providerId,
                monthlyLimit: 0,
                warningThreshold: 0.8,
                currentUsage: 0,
                ...update,
              },
            ],
          };
        }),
      reset: () => set({ usage: [], budgets: [] }),
    }),
    {
      name: 'token-store',
      partialize: (state) => ({
        usage: state.usage,
        budgets: state.budgets,
      }),
    }
  )
);
