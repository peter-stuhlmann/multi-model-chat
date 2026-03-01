import { useMemo } from 'react';
import { useTokenStore, TokenUsageEntry } from '@/stores/tokenStore';

export type Period =
  | 'hour'
  | '12hours'
  | '24hours'
  | 'week'
  | 'lastWeek'
  | 'month'
  | 'lastMonth'
  | 'year'
  | 'lastYear'
  | 'custom';

export interface CustomRange {
  from: string; // ISO date string YYYY-MM-DD
  to: string;   // ISO date string YYYY-MM-DD
}

function filterByPeriod(
  entries: TokenUsageEntry[],
  period: Period,
  customRange?: CustomRange
): TokenUsageEntry[] {
  const now = new Date();
  let cutoffStart: Date;
  let cutoffEnd: Date | null = null;

  switch (period) {
    case 'hour':
      cutoffStart = new Date(now.getTime() - 60 * 60 * 1000);
      break;
    case '12hours':
      cutoffStart = new Date(now.getTime() - 12 * 60 * 60 * 1000);
      break;
    case '24hours':
      cutoffStart = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      break;
    case 'week': {
      const dayOfWeek = now.getDay() === 0 ? 7 : now.getDay(); // Monday=1
      cutoffStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - dayOfWeek + 1);
      break;
    }
    case 'lastWeek': {
      const dayOfWeek = now.getDay() === 0 ? 7 : now.getDay();
      cutoffEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate() - dayOfWeek + 1);
      cutoffStart = new Date(cutoffEnd.getTime() - 7 * 24 * 60 * 60 * 1000);
      break;
    }
    case 'month':
      cutoffStart = new Date(now.getFullYear(), now.getMonth(), 1);
      break;
    case 'lastMonth':
      cutoffStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      cutoffEnd = new Date(now.getFullYear(), now.getMonth(), 1);
      break;
    case 'year':
      cutoffStart = new Date(now.getFullYear(), 0, 1);
      break;
    case 'lastYear':
      cutoffStart = new Date(now.getFullYear() - 1, 0, 1);
      cutoffEnd = new Date(now.getFullYear(), 0, 1);
      break;
    case 'custom':
      if (customRange) {
        cutoffStart = new Date(customRange.from);
        cutoffEnd = new Date(customRange.to + 'T23:59:59');
      } else {
        cutoffStart = new Date(now.getFullYear(), now.getMonth(), 1);
      }
      break;
  }

  const startStr = cutoffStart.toISOString().slice(0, 10);
  const endStr = cutoffEnd ? cutoffEnd.toISOString().slice(0, 10) : null;

  return entries.filter((e) => {
    if (e.date < startStr) return false;
    if (endStr && e.date >= endStr) return false;
    return true;
  });
}

export function useTokens(period: Period = 'month', customRange?: CustomRange) {
  const { usage, budgets } = useTokenStore();

  const filtered = useMemo(
    () => filterByPeriod(usage, period, customRange),
    [usage, period, customRange]
  );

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
