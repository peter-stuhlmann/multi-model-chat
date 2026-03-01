import { useMemo } from 'react';
import { useTokenStore, TokenUsageEntry } from '@/stores/tokenStore';

export type Period = 'day' | 'week' | 'month';

function filterByPeriod(entries: TokenUsageEntry[], period: Period): TokenUsageEntry[] {
  const now = new Date();
  let cutoff: Date;

  switch (period) {
    case 'day':
      cutoff = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      break;
    case 'week': {
      const dayOfWeek = now.getDay();
      cutoff = new Date(now.getFullYear(), now.getMonth(), now.getDate() - dayOfWeek);
      break;
    }
    case 'month':
      cutoff = new Date(now.getFullYear(), now.getMonth(), 1);
      break;
  }

  const cutoffStr = cutoff.toISOString().slice(0, 10);
  return entries.filter((e) => e.date >= cutoffStr);
}

export function useTokens(period: Period = 'month') {
  const { usage, budgets } = useTokenStore();

  const filtered = useMemo(() => filterByPeriod(usage, period), [usage, period]);

  const totalTokens = useMemo(
    () => filtered.reduce((sum, e) => sum + e.tokensInput + e.tokensOutput, 0),
    [filtered]
  );

  const totalCost = useMemo(
    () => filtered.reduce((sum, e) => sum + e.cost, 0),
    [filtered]
  );

  const totalInput = useMemo(
    () => filtered.reduce((sum, e) => sum + e.tokensInput, 0),
    [filtered]
  );

  const totalOutput = useMemo(
    () => filtered.reduce((sum, e) => sum + e.tokensOutput, 0),
    [filtered]
  );

  const byProvider = useMemo(() => {
    const map = new Map<string, { tokens: number; cost: number }>();
    for (const e of filtered) {
      const prev = map.get(e.providerId) || { tokens: 0, cost: 0 };
      map.set(e.providerId, {
        tokens: prev.tokens + e.tokensInput + e.tokensOutput,
        cost: prev.cost + e.cost,
      });
    }
    return map;
  }, [filtered]);

  const byModel = useMemo(() => {
    const map = new Map<string, { providerId: string; tokensInput: number; tokensOutput: number; cost: number }>();
    for (const e of filtered) {
      const key = `${e.providerId}:${e.modelId}`;
      const prev = map.get(key) || { providerId: e.providerId, tokensInput: 0, tokensOutput: 0, cost: 0 };
      map.set(key, {
        providerId: e.providerId,
        tokensInput: prev.tokensInput + e.tokensInput,
        tokensOutput: prev.tokensOutput + e.tokensOutput,
        cost: prev.cost + e.cost,
      });
    }
    return map;
  }, [filtered]);

  const chartData = useMemo(() => {
    const map = new Map<string, { date: string; tokensInput: number; tokensOutput: number; cost: number }>();
    for (const e of filtered) {
      const prev = map.get(e.date) || { date: e.date, tokensInput: 0, tokensOutput: 0, cost: 0 };
      map.set(e.date, {
        date: e.date,
        tokensInput: prev.tokensInput + e.tokensInput,
        tokensOutput: prev.tokensOutput + e.tokensOutput,
        cost: prev.cost + e.cost,
      });
    }
    return Array.from(map.values()).sort((a, b) => a.date.localeCompare(b.date));
  }, [filtered]);

  return {
    filtered,
    totalTokens,
    totalCost,
    totalInput,
    totalOutput,
    byProvider,
    byModel,
    chartData,
    budgets,
  };
}
