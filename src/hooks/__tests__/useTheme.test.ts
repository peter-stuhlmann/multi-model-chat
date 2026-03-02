import { describe, it, expect, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useTheme } from '../useTheme';
import { useSettingsStore } from '@/stores/settingsStore';

describe('useTheme', () => {
  beforeEach(() => {
    useSettingsStore.getState().reset();
  });

  it('returns light theme by default', () => {
    const { result } = renderHook(() => useTheme());

    expect(result.current.resolvedTheme).toBe('light');
    expect(result.current.theme).toHaveProperty('colors');
  });

  it('toggleTheme switches to dark', () => {
    const { result } = renderHook(() => useTheme());

    act(() => {
      result.current.toggleTheme();
    });

    expect(result.current.resolvedTheme).toBe('dark');
    expect(result.current.theme).toHaveProperty('colors');
  });

  it('resolvedTheme matches themeMode when not system', () => {
    const { result } = renderHook(() => useTheme());

    act(() => {
      result.current.setThemeMode('dark');
    });

    expect(result.current.themeMode).toBe('dark');
    expect(result.current.resolvedTheme).toBe('dark');

    act(() => {
      result.current.setThemeMode('light');
    });

    expect(result.current.themeMode).toBe('light');
    expect(result.current.resolvedTheme).toBe('light');
  });
});
