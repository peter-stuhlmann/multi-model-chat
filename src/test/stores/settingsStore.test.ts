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

  it('has null credentialHash by default', () => {
    expect(useSettingsStore.getState().lockScreen.credentialHash).toBeNull();
  });

  it('has null masterPasswordHash by default', () => {
    expect(useSettingsStore.getState().lockScreen.masterPasswordHash).toBeNull();
  });

  it('can set credentialHash and masterPasswordHash', () => {
    useSettingsStore.getState().setLockScreen({
      credentialHash: 'abc123',
      masterPasswordHash: 'def456',
    });
    const { credentialHash, masterPasswordHash } = useSettingsStore.getState().lockScreen;
    expect(credentialHash).toBe('abc123');
    expect(masterPasswordHash).toBe('def456');
  });

  it('preserves other lock settings when updating hashes', () => {
    useSettingsStore.getState().setLockScreen({ enabled: true, method: 'password' });
    useSettingsStore.getState().setLockScreen({ credentialHash: 'hash1' });
    const lock = useSettingsStore.getState().lockScreen;
    expect(lock.enabled).toBe(true);
    expect(lock.method).toBe('password');
    expect(lock.credentialHash).toBe('hash1');
  });

  it('resets credential hashes on reset', () => {
    useSettingsStore.getState().setLockScreen({
      credentialHash: 'hash',
      masterPasswordHash: 'hash2',
    });
    useSettingsStore.getState().reset();
    const lock = useSettingsStore.getState().lockScreen;
    expect(lock.credentialHash).toBeNull();
    expect(lock.masterPasswordHash).toBeNull();
  });

  it('has autoSummarize enabled by default', () => {
    expect(useSettingsStore.getState().autoSummarize).toBe(true);
  });

  it('can set autoSummarize', () => {
    useSettingsStore.getState().setAutoSummarize(false);
    expect(useSettingsStore.getState().autoSummarize).toBe(false);
  });

  it('resets autoSummarize to true on reset', () => {
    useSettingsStore.getState().setAutoSummarize(false);
    useSettingsStore.getState().reset();
    expect(useSettingsStore.getState().autoSummarize).toBe(true);
  });

  it('has default ttsProvider of auto', () => {
    expect(useSettingsStore.getState().ttsProvider).toBe('auto');
  });

  it('can set ttsProvider', () => {
    useSettingsStore.getState().setTtsProvider('openai');
    expect(useSettingsStore.getState().ttsProvider).toBe('openai');
  });

  it('resets ttsProvider to auto on reset', () => {
    useSettingsStore.getState().setTtsProvider('elevenlabs');
    useSettingsStore.getState().reset();
    expect(useSettingsStore.getState().ttsProvider).toBe('auto');
  });

  it('has default ttsGender of female', () => {
    expect(useSettingsStore.getState().ttsGender).toBe('female');
  });

  it('can set ttsGender', () => {
    useSettingsStore.getState().setTtsGender('male');
    expect(useSettingsStore.getState().ttsGender).toBe('male');
  });

  it('resets ttsGender to female on reset', () => {
    useSettingsStore.getState().setTtsGender('male');
    useSettingsStore.getState().reset();
    expect(useSettingsStore.getState().ttsGender).toBe('female');
  });

  it('has autoReadAloud disabled by default', () => {
    expect(useSettingsStore.getState().autoReadAloud).toBe(false);
  });

  it('can set autoReadAloud', () => {
    useSettingsStore.getState().setAutoReadAloud(true);
    expect(useSettingsStore.getState().autoReadAloud).toBe(true);
  });

  it('resets autoReadAloud to false on reset', () => {
    useSettingsStore.getState().setAutoReadAloud(true);
    useSettingsStore.getState().reset();
    expect(useSettingsStore.getState().autoReadAloud).toBe(false);
  });
});
