import { describe, it, expect, beforeEach, vi } from 'vitest';
import { useHealthStore } from '@/stores/healthStore';

const mockHealthCheck = vi.fn();

describe('healthStore', () => {
  beforeEach(() => {
    useHealthStore.getState().reset();
    mockHealthCheck.mockReset();

    Object.defineProperty(window, 'electronAPI', {
      value: { providerHealthCheck: mockHealthCheck },
      writable: true,
      configurable: true,
    });
  });

  it('has empty states by default', () => {
    expect(useHealthStore.getState().states).toEqual({});
  });

  it('returns idle-equivalent for unknown provider', () => {
    const state = useHealthStore.getState().states['nonexistent'];
    expect(state).toBeUndefined();
  });

  it('setHealthState sets status', () => {
    useHealthStore.getState().setHealthState('openai', { status: 'healthy' });
    expect(useHealthStore.getState().states['openai']).toEqual({ status: 'healthy' });
  });

  it('checkProvider: checking → healthy (reachable:true, keyValid:true)', async () => {
    mockHealthCheck.mockResolvedValue({
      providerId: 'openai',
      reachable: true,
      keyValid: true,
      latencyMs: 120,
      checkedAt: Date.now(),
    });

    const promise = useHealthStore.getState().checkProvider('openai');

    // Should transition to 'checking' immediately
    expect(useHealthStore.getState().states['openai']?.status).toBe('checking');

    await promise;

    expect(useHealthStore.getState().states['openai']?.status).toBe('healthy');
    expect(useHealthStore.getState().states['openai']?.result?.reachable).toBe(true);
    expect(mockHealthCheck).toHaveBeenCalledWith('openai');
  });

  it('checkProvider: checking → degraded (reachable:true, keyValid:false)', async () => {
    mockHealthCheck.mockResolvedValue({
      providerId: 'openai',
      reachable: true,
      keyValid: false,
      latencyMs: 200,
      checkedAt: Date.now(),
    });

    await useHealthStore.getState().checkProvider('openai');

    expect(useHealthStore.getState().states['openai']?.status).toBe('degraded');
  });

  it('checkProvider: checking → unreachable (reachable:false)', async () => {
    mockHealthCheck.mockResolvedValue({
      providerId: 'openai',
      reachable: false,
      keyValid: null,
      latencyMs: null,
      checkedAt: Date.now(),
    });

    await useHealthStore.getState().checkProvider('openai');

    expect(useHealthStore.getState().states['openai']?.status).toBe('unreachable');
  });

  it('checkProvider: handles error → unreachable', async () => {
    mockHealthCheck.mockRejectedValue(new Error('Network error'));

    await useHealthStore.getState().checkProvider('openai');

    expect(useHealthStore.getState().states['openai']?.status).toBe('unreachable');
  });

  it('reset clears all states', () => {
    useHealthStore.getState().setHealthState('openai', { status: 'healthy' });
    useHealthStore.getState().setHealthState('anthropic', { status: 'degraded' });

    expect(Object.keys(useHealthStore.getState().states).length).toBe(2);

    useHealthStore.getState().reset();

    expect(useHealthStore.getState().states).toEqual({});
  });

  it('checkAllProviders checks multiple providers in parallel', async () => {
    mockHealthCheck.mockImplementation(async (providerId: string) => ({
      providerId,
      reachable: true,
      keyValid: true,
      latencyMs: 100,
      checkedAt: Date.now(),
    }));

    await useHealthStore.getState().checkAllProviders(['openai', 'anthropic']);

    expect(useHealthStore.getState().states['openai']?.status).toBe('healthy');
    expect(useHealthStore.getState().states['anthropic']?.status).toBe('healthy');
    expect(mockHealthCheck).toHaveBeenCalledTimes(2);
  });
});
