import { create } from 'zustand';

export interface TokenUsageEntry {
  providerId: string;
  modelId: string;
  date: string;
  tokensInput: number;
  tokensOutput: number;
  cost: number;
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
  reset: () => void;
}

export const useTokenStore = create<TokenState>((set) => ({
  usage: [],
  budgets: [],
  setUsage: (usage) => set({ usage }),
  setBudgets: (budgets) => set({ budgets }),
  addUsage: (entry) => set((s) => ({ usage: [...s.usage, entry] })),
  reset: () => set({ usage: [], budgets: [] }),
}));
