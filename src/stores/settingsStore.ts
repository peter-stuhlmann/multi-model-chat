import { create } from 'zustand';

export type Language = 'de' | 'en' | 'fr' | 'nl' | 'it' | 'es' | 'tr' | 'zh' | 'ru' | 'ar' | 'he';
export type ThemeMode = 'light' | 'dark' | 'system';
export type AuthMethod = 'pin' | 'password' | 'biometric';

interface LockScreenSettings {
  enabled: boolean;
  method: AuthMethod;
  autoLockMinutes: number;
}

interface SettingsState {
  language: Language;
  theme: ThemeMode;
  lockScreen: LockScreenSettings;
  threeBackground: boolean;
  voiceEnabled: boolean;
  setLanguage: (lang: Language) => void;
  setTheme: (theme: ThemeMode) => void;
  setLockScreen: (settings: Partial<LockScreenSettings>) => void;
  setThreeBackground: (enabled: boolean) => void;
  setVoiceEnabled: (enabled: boolean) => void;
  reset: () => void;
}

const defaultState = {
  language: 'de' as Language,
  theme: 'system' as ThemeMode,
  lockScreen: {
    enabled: false,
    method: 'pin' as AuthMethod,
    autoLockMinutes: 5,
  },
  threeBackground: true,
  voiceEnabled: true,
};

export const useSettingsStore = create<SettingsState>((set) => ({
  ...defaultState,
  setLanguage: (language) => set({ language }),
  setTheme: (theme) => set({ theme }),
  setLockScreen: (settings) =>
    set((state) => ({
      lockScreen: { ...state.lockScreen, ...settings },
    })),
  setThreeBackground: (threeBackground) => set({ threeBackground }),
  setVoiceEnabled: (voiceEnabled) => set({ voiceEnabled }),
  reset: () => set(defaultState),
}));
