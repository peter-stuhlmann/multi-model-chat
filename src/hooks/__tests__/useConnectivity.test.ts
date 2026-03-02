import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useUIStore } from '@/stores/uiStore';
import { useConnectivity } from '../useConnectivity';

describe('useConnectivity', () => {
  let listeners: Record<string, (() => void)[]>;

  beforeEach(() => {
    useUIStore.getState().reset();
    listeners = { online: [], offline: [] };
    vi.spyOn(window, 'addEventListener').mockImplementation((event: string, cb: any) => {
      if (listeners[event]) listeners[event].push(cb);
    });
    vi.spyOn(window, 'removeEventListener').mockImplementation((event: string, cb: any) => {
      if (listeners[event]) {
        listeners[event] = listeners[event].filter((fn) => fn !== cb);
      }
    });
    vi.useFakeTimers();
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response());
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('sets initial state from navigator.onLine', () => {
    Object.defineProperty(navigator, 'onLine', { value: true, configurable: true });
    renderHook(() => useConnectivity());
    expect(useUIStore.getState().isOnline).toBe(true);
  });

  it('sets offline when navigator.onLine is false', () => {
    Object.defineProperty(navigator, 'onLine', { value: false, configurable: true });
    vi.mocked(fetch).mockRejectedValue(new Error('network'));
    renderHook(() => useConnectivity());
    expect(useUIStore.getState().isOnline).toBe(false);
  });

  it('listens to browser online event', () => {
    Object.defineProperty(navigator, 'onLine', { value: false, configurable: true });
    vi.mocked(fetch).mockRejectedValue(new Error('network'));
    renderHook(() => useConnectivity());

    // Simulate going online
    for (const cb of listeners.online) cb();
    expect(useUIStore.getState().isOnline).toBe(true);
  });

  it('listens to browser offline event', () => {
    Object.defineProperty(navigator, 'onLine', { value: true, configurable: true });
    renderHook(() => useConnectivity());

    // Simulate going offline
    for (const cb of listeners.offline) cb();
    expect(useUIStore.getState().isOnline).toBe(false);
  });

  it('performs periodic connectivity checks', async () => {
    Object.defineProperty(navigator, 'onLine', { value: true, configurable: true });
    renderHook(() => useConnectivity());

    // Initial fetch call
    expect(fetch).toHaveBeenCalledTimes(1);

    // Advance 30s → triggers interval
    await vi.advanceTimersByTimeAsync(30_000);
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('cleans up listeners on unmount', () => {
    Object.defineProperty(navigator, 'onLine', { value: true, configurable: true });
    const { unmount } = renderHook(() => useConnectivity());
    expect(listeners.online.length).toBe(1);
    expect(listeners.offline.length).toBe(1);

    unmount();
    expect(listeners.online.length).toBe(0);
    expect(listeners.offline.length).toBe(0);
  });

  it('sets online to true when ping succeeds', async () => {
    Object.defineProperty(navigator, 'onLine', { value: false, configurable: true });
    vi.mocked(fetch).mockResolvedValue(new Response());
    renderHook(() => useConnectivity());

    // Let the initial async check resolve
    await vi.advanceTimersByTimeAsync(0);
    expect(useUIStore.getState().isOnline).toBe(true);
  });

  it('falls back to navigator.onLine when ping fails', async () => {
    Object.defineProperty(navigator, 'onLine', { value: false, configurable: true });
    vi.mocked(fetch).mockRejectedValue(new Error('network'));
    renderHook(() => useConnectivity());

    await vi.advanceTimersByTimeAsync(0);
    expect(useUIStore.getState().isOnline).toBe(false);
  });
});
