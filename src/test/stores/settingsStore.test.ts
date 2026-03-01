import { describe, it, expect, beforeEach } from 'vitest';
import { useSettingsStore } from '@/stores/settingsStore';

describe('settingsStore', () => {
  beforeEach(() => {
    useSettingsStore.getState().reset();
  });

  it('has default language of de', () => {
    expect(useSettingsStore.getState().language).toBe('de');
  });

  it('has default theme of system', () => {
    expect(useSettingsStore.getState().theme).toBe('system');
  });

  it('can change language', () => {
    useSettingsStore.getState().setLanguage('en');
    expect(useSettingsStore.getState().language).toBe('en');
  });

  it('can change theme', () => {
    useSettingsStore.getState().setTheme('dark');
    expect(useSettingsStore.getState().theme).toBe('dark');
  });

  it('has lock screen disabled by default', () => {
    expect(useSettingsStore.getState().lockScreen.enabled).toBe(false);
  });

  it('has threejs background enabled by default', () => {
    expect(useSettingsStore.getState().threeBackground).toBe(true);
  });
});
