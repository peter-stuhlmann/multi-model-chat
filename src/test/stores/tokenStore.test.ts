import { describe, it, expect, beforeEach } from 'vitest';
import { useTokenStore } from '@/stores/tokenStore';
import type { TokenUsageEntry, Budget } from '@/stores/tokenStore';

describe('tokenStore', () => {
  beforeEach(() => {
    useTokenStore.getState().reset();
  });

  it('starts with empty usage and budgets', () => {
    const { usage, budgets } = useTokenStore.getState();
    expect(usage).toEqual([]);
    expect(budgets).toEqual([]);
  });

  it('setUsage replaces usage array', () => {
    const entries: TokenUsageEntry[] = [
      { providerId: 'openai', modelId: 'gpt-4', date: '2026-03-01', tokensInput: 100, tokensOutput: 50, cost: 0.01 },
      { providerId: 'anthropic', modelId: 'claude-3', date: '2026-03-02', tokensInput: 200, tokensOutput: 80, cost: 0.02 },
    ];

    useTokenStore.getState().setUsage(entries);
    expect(useTokenStore.getState().usage).toEqual(entries);

    const replacement: TokenUsageEntry[] = [
      { providerId: 'openai', modelId: 'gpt-3.5', date: '2026-03-01', tokensInput: 50, tokensOutput: 25, cost: 0.005 },
    ];

    useTokenStore.getState().setUsage(replacement);
    expect(useTokenStore.getState().usage).toEqual(replacement);
  });

  it('setBudgets replaces budgets array', () => {
    const budgets: Budget[] = [
      { providerId: 'openai', monthlyLimit: 100, warningThreshold: 0.8, currentUsage: 30 },
      { providerId: 'anthropic', monthlyLimit: 200, warningThreshold: 0.9, currentUsage: 50 },
    ];

    useTokenStore.getState().setBudgets(budgets);
    expect(useTokenStore.getState().budgets).toEqual(budgets);

    const replacement: Budget[] = [
      { providerId: 'google', monthlyLimit: 50, warningThreshold: 0.7, currentUsage: 10 },
    ];

    useTokenStore.getState().setBudgets(replacement);
    expect(useTokenStore.getState().budgets).toEqual(replacement);
  });

  it('addUsage appends a new entry', () => {
    const entry1: TokenUsageEntry = {
      providerId: 'openai', modelId: 'gpt-4', date: '2026-03-01', tokensInput: 100, tokensOutput: 50, cost: 0.01,
    };
    const entry2: TokenUsageEntry = {
      providerId: 'anthropic', modelId: 'claude-3', date: '2026-03-02', tokensInput: 200, tokensOutput: 80, cost: 0.02,
    };

    useTokenStore.getState().addUsage(entry1);
    expect(useTokenStore.getState().usage).toEqual([entry1]);

    useTokenStore.getState().addUsage(entry2);
    expect(useTokenStore.getState().usage).toEqual([entry1, entry2]);
  });

  it('updateBudget updates existing budget', () => {
    const budgets: Budget[] = [
      { providerId: 'openai', monthlyLimit: 100, warningThreshold: 0.8, currentUsage: 30 },
      { providerId: 'anthropic', monthlyLimit: 200, warningThreshold: 0.9, currentUsage: 50 },
    ];
    useTokenStore.getState().setBudgets(budgets);

    useTokenStore.getState().updateBudget('openai', { currentUsage: 75, monthlyLimit: 150 });

    const updated = useTokenStore.getState().budgets;
    expect(updated).toHaveLength(2);
    expect(updated[0]).toEqual({
      providerId: 'openai', monthlyLimit: 150, warningThreshold: 0.8, currentUsage: 75,
    });
    expect(updated[1]).toEqual(budgets[1]);
  });

  it('updateBudget creates new budget if not found with defaults', () => {
    useTokenStore.getState().updateBudget('newProvider', { currentUsage: 10 });

    const budgets = useTokenStore.getState().budgets;
    expect(budgets).toHaveLength(1);
    expect(budgets[0]).toEqual({
      providerId: 'newProvider',
      monthlyLimit: 0,
      warningThreshold: 0.8,
      currentUsage: 10,
    });
  });

  it('reset clears usage and budgets', () => {
    useTokenStore.getState().setUsage([
      { providerId: 'openai', modelId: 'gpt-4', date: '2026-03-01', tokensInput: 100, tokensOutput: 50, cost: 0.01 },
    ]);
    useTokenStore.getState().setBudgets([
      { providerId: 'openai', monthlyLimit: 100, warningThreshold: 0.8, currentUsage: 30 },
    ]);

    expect(useTokenStore.getState().usage).toHaveLength(1);
    expect(useTokenStore.getState().budgets).toHaveLength(1);

    useTokenStore.getState().reset();

    expect(useTokenStore.getState().usage).toEqual([]);
    expect(useTokenStore.getState().budgets).toEqual([]);
  });
});
