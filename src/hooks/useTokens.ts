import { useMemo } from 'react';
import { useTokenStore, TokenUsageEntry, type UsageType } from '@/stores/tokenStore';

export type UsageTypeFilter = 'all' | UsageType;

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

export type ChartGranularity = 'minutely' | 'hourly' | 'daily' | 'monthly';

export interface CustomRange {
  from: string; // ISO date string YYYY-MM-DD
  to: string;   // ISO date string YYYY-MM-DD
}

function getEntryTimestamp(e: TokenUsageEntry): number {
  return e.timestamp ?? new Date(e.date + 'T12:00:00').getTime();
}

function getPeriodRange(period: Period, customRange?: CustomRange): { startMs: number; endMs: number } {
  const now = new Date();
  let startMs: number;
  let endMs: number = now.getTime();

  switch (period) {
    case 'hour':
      startMs = now.getTime() - 60 * 60 * 1000;
      break;
    case '12hours':
      startMs = now.getTime() - 12 * 60 * 60 * 1000;
      break;
    case '24hours':
      startMs = now.getTime() - 24 * 60 * 60 * 1000;
      break;
    case 'week': {
      const dayOfWeek = now.getDay() === 0 ? 7 : now.getDay();
      startMs = new Date(now.getFullYear(), now.getMonth(), now.getDate() - dayOfWeek + 1).getTime();
      break;
    }
    case 'lastWeek': {
      const dayOfWeek = now.getDay() === 0 ? 7 : now.getDay();
      const weekStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - dayOfWeek + 1);
      endMs = weekStart.getTime();
      startMs = endMs - 7 * 24 * 60 * 60 * 1000;
      break;
    }
    case 'month':
      startMs = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
      break;
    case 'lastMonth':
      startMs = new Date(now.getFullYear(), now.getMonth() - 1, 1).getTime();
      endMs = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
      break;
    case 'year':
      startMs = new Date(now.getFullYear(), 0, 1).getTime();
      break;
    case 'lastYear':
      startMs = new Date(now.getFullYear() - 1, 0, 1).getTime();
      endMs = new Date(now.getFullYear(), 0, 1).getTime();
      break;
    case 'custom':
      if (customRange) {
        startMs = new Date(customRange.from + 'T00:00:00').getTime();
        const toDate = new Date(customRange.to + 'T00:00:00');
        toDate.setDate(toDate.getDate() + 1);
        endMs = toDate.getTime();
      } else {
        startMs = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
      }
      break;
  }

  return { startMs, endMs };
}

function filterByPeriod(
  entries: TokenUsageEntry[],
  period: Period,
  customRange?: CustomRange
): TokenUsageEntry[] {
  const { startMs, endMs } = getPeriodRange(period, customRange);

  return entries.filter((e) => {
    const ts = getEntryTimestamp(e);
    if (ts < startMs) return false;
    if (ts >= endMs) return false;
    return true;
  });
}

export function getGranularity(period: Period): ChartGranularity {
  switch (period) {
    case 'hour':
      return 'minutely';
    case '12hours':
    case '24hours':
      return 'hourly';
    case 'year':
    case 'lastYear':
      return 'monthly';
    default:
      return 'daily';
  }
}

function formatSlotKey(d: Date, granularity: ChartGranularity): string {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');

  switch (granularity) {
    case 'minutely': {
      const min = String(d.getMinutes()).padStart(2, '0');
      return `${yyyy}-${mm}-${dd} ${hh}:${min}`;
    }
    case 'hourly':
      return `${yyyy}-${mm}-${dd} ${hh}:00`;
    case 'monthly':
      return `${yyyy}-${mm}`;
    case 'daily':
    default:
      return `${yyyy}-${mm}-${dd}`;
  }
}

function getGroupKey(entry: TokenUsageEntry, granularity: ChartGranularity): string {
  const d = entry.timestamp ? new Date(entry.timestamp) : new Date(entry.date + 'T12:00:00');
  return formatSlotKey(d, granularity);
}

function generateAllSlotKeys(startMs: number, endMs: number, granularity: ChartGranularity): string[] {
  const keys: string[] = [];
  const cursor = new Date(startMs);

  // Align cursor to the granularity boundary
  switch (granularity) {
    case 'minutely':
      cursor.setSeconds(0, 0);
      break;
    case 'hourly':
      cursor.setMinutes(0, 0, 0);
      break;
    case 'daily':
      cursor.setHours(0, 0, 0, 0);
      break;
    case 'monthly':
      cursor.setDate(1);
      cursor.setHours(0, 0, 0, 0);
      break;
  }

  while (cursor.getTime() <= endMs) {
    keys.push(formatSlotKey(cursor, granularity));

    switch (granularity) {
      case 'minutely':
        cursor.setMinutes(cursor.getMinutes() + 1);
        break;
      case 'hourly':
        cursor.setHours(cursor.getHours() + 1);
        break;
      case 'daily':
        cursor.setDate(cursor.getDate() + 1);
        break;
      case 'monthly':
        cursor.setMonth(cursor.getMonth() + 1);
        break;
    }
  }

  return keys;
}

export function useTokens(period: Period = 'month', customRange?: CustomRange, usageTypeFilter: UsageTypeFilter = 'all') {
  const { usage, budgets } = useTokenStore();

  const filtered = useMemo(() => {
    let entries = filterByPeriod(usage, period, customRange);
    if (usageTypeFilter !== 'all') {
      entries = entries.filter((e) => (e.type ?? 'text') === usageTypeFilter);
    }
    return entries;
  }, [usage, period, customRange, usageTypeFilter]);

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

  const granularity = useMemo(() => getGranularity(period), [period]);

  const chartData = useMemo(() => {
    const gran = getGranularity(period);
    const { startMs, endMs } = getPeriodRange(period, customRange);

    // Group existing data by slot key
    const map = new Map<string, { date: string; tokensInput: number; tokensOutput: number; cost: number }>();
    for (const e of filtered) {
      const key = getGroupKey(e, gran);
      const prev = map.get(key) || { date: key, tokensInput: 0, tokensOutput: 0, cost: 0 };
      map.set(key, {
        date: key,
        tokensInput: prev.tokensInput + e.tokensInput,
        tokensOutput: prev.tokensOutput + e.tokensOutput,
        cost: prev.cost + e.cost,
      });
    }

    // Generate all slots and fill gaps with 0
    const allKeys = generateAllSlotKeys(startMs, endMs, gran);
    return allKeys.map((key) => map.get(key) || { date: key, tokensInput: 0, tokensOutput: 0, cost: 0 });
  }, [filtered, period, customRange]);

  return {
    filtered,
    totalTokens,
    totalCost,
    totalInput,
    totalOutput,
    byProvider,
    byModel,
    chartData,
    granularity,
    budgets,
  };
}
