import { describe, it, expect, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useTokenStore } from '@/stores/tokenStore';
import { useTokens, getGranularity } from '../useTokens';
import type { Period } from '../useTokens';

describe('getGranularity', () => {
  it('returns minutely for hour period', () => {
    expect(getGranularity('hour')).toBe('minutely');
  });

  it('returns hourly for 12hours period', () => {
    expect(getGranularity('12hours')).toBe('hourly');
  });

  it('returns hourly for 24hours period', () => {
    expect(getGranularity('24hours')).toBe('hourly');
  });

  it('returns monthly for year period', () => {
    expect(getGranularity('year')).toBe('monthly');
  });

  it('returns monthly for lastYear period', () => {
    expect(getGranularity('lastYear')).toBe('monthly');
  });

  it('returns daily for week period', () => {
    expect(getGranularity('week')).toBe('daily');
  });

  it('returns daily for month period', () => {
    expect(getGranularity('month')).toBe('daily');
  });
});

describe('useTokens', () => {
  beforeEach(() => {
    useTokenStore.getState().reset();
  });

  it('returns empty data when no usage entries', () => {
    const { result } = renderHook(() => useTokens('month'));
    expect(result.current.totalTokens).toBe(0);
    expect(result.current.totalCost).toBe(0);
    expect(result.current.filtered).toHaveLength(0);
  });

  it('filters entries by period', () => {
    const now = Date.now();
    useTokenStore.getState().setUsage([
      {
        providerId: 'openai',
        modelId: 'gpt-4o',
        date: new Date(now).toISOString().slice(0, 10),
        timestamp: now,
        tokensInput: 100,
        tokensOutput: 50,
        cost: 0.01,
      },
      {
        providerId: 'openai',
        modelId: 'gpt-4o',
        date: '2020-01-01',
        timestamp: new Date('2020-01-01T12:00:00').getTime(),
        tokensInput: 200,
        tokensOutput: 100,
        cost: 0.02,
      },
    ]);

    const { result } = renderHook(() => useTokens('hour'));
    // Only the recent entry should be in filtered
    expect(result.current.filtered.length).toBeLessThanOrEqual(1);
    expect(result.current.totalTokens).toBeLessThanOrEqual(150);
  });

  it('sums tokens and costs correctly', () => {
    const now = Date.now();
    const today = new Date(now).toISOString().slice(0, 10);
    useTokenStore.getState().setUsage([
      {
        providerId: 'openai',
        modelId: 'gpt-4o',
        date: today,
        timestamp: now - 1000,
        tokensInput: 100,
        tokensOutput: 50,
        cost: 0.01,
      },
      {
        providerId: 'anthropic',
        modelId: 'claude-3',
        date: today,
        timestamp: now - 2000,
        tokensInput: 200,
        tokensOutput: 100,
        cost: 0.02,
      },
    ]);

    const { result } = renderHook(() => useTokens('month'));
    expect(result.current.totalTokens).toBe(450);
    expect(result.current.totalCost).toBeCloseTo(0.03);
    expect(result.current.totalInput).toBe(300);
    expect(result.current.totalOutput).toBe(150);
  });

  it('groups by provider', () => {
    const now = Date.now();
    const today = new Date(now).toISOString().slice(0, 10);
    useTokenStore.getState().setUsage([
      {
        providerId: 'openai',
        modelId: 'gpt-4o',
        date: today,
        timestamp: now - 1000,
        tokensInput: 100,
        tokensOutput: 50,
        cost: 0.01,
      },
      {
        providerId: 'openai',
        modelId: 'gpt-4o-mini',
        date: today,
        timestamp: now - 2000,
        tokensInput: 50,
        tokensOutput: 25,
        cost: 0.005,
      },
    ]);

    const { result } = renderHook(() => useTokens('month'));
    const openai = result.current.byProvider.get('openai');
    expect(openai).toBeDefined();
    expect(openai!.tokens).toBe(225);
    expect(openai!.cost).toBeCloseTo(0.015);
  });

  it('chartData fills gaps with zero values', () => {
    const now = Date.now();
    // Add a single entry for "now"
    useTokenStore.getState().setUsage([
      {
        providerId: 'openai',
        modelId: 'gpt-4o',
        date: new Date(now).toISOString().slice(0, 10),
        timestamp: now,
        tokensInput: 100,
        tokensOutput: 50,
        cost: 0.01,
      },
    ]);

    // hour period = minutely granularity → should have ~60 slots
    const { result } = renderHook(() => useTokens('hour'));
    const { chartData } = result.current;

    // Should have many slots (around 60-61 for an hour of minutes)
    expect(chartData.length).toBeGreaterThanOrEqual(59);
    expect(chartData.length).toBeLessThanOrEqual(62);

    // Most slots should be zero-filled
    const nonZeroSlots = chartData.filter((d) => d.tokensInput > 0 || d.tokensOutput > 0);
    expect(nonZeroSlots.length).toBe(1);
    expect(nonZeroSlots[0].tokensInput).toBe(100);

    // Zero-filled slots should have proper structure
    const zeroSlot = chartData.find((d) => d.tokensInput === 0);
    expect(zeroSlot).toBeDefined();
    expect(zeroSlot!.tokensOutput).toBe(0);
    expect(zeroSlot!.cost).toBe(0);
    expect(zeroSlot!.date).toBeTruthy();
  });

  it('chartData date keys match expected format for minutely granularity', () => {
    const now = Date.now();
    useTokenStore.getState().setUsage([
      {
        providerId: 'openai',
        modelId: 'gpt-4o',
        date: new Date(now).toISOString().slice(0, 10),
        timestamp: now,
        tokensInput: 10,
        tokensOutput: 5,
        cost: 0.001,
      },
    ]);

    const { result } = renderHook(() => useTokens('hour'));
    // minutely format: "YYYY-MM-DD HH:MM"
    for (const point of result.current.chartData) {
      expect(point.date).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/);
    }
  });

  it('chartData date keys match expected format for daily granularity', () => {
    const now = Date.now();
    useTokenStore.getState().setUsage([
      {
        providerId: 'openai',
        modelId: 'gpt-4o',
        date: new Date(now).toISOString().slice(0, 10),
        timestamp: now,
        tokensInput: 10,
        tokensOutput: 5,
        cost: 0.001,
      },
    ]);

    const { result } = renderHook(() => useTokens('month'));
    // daily format: "YYYY-MM-DD"
    for (const point of result.current.chartData) {
      expect(point.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });
});
