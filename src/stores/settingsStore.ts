import { create } from 'zustand';
import { persist } from 'zustand/middleware';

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
  microphoneDeviceId: string;
  activeProviderId: string;
  activeModelId: string;
  setLanguage: (lang: Language) => void;
  setTheme: (theme: ThemeMode) => void;
  setLockScreen: (settings: Partial<LockScreenSettings>) => void;
  setThreeBackground: (enabled: boolean) => void;
  setVoiceEnabled: (enabled: boolean) => void;
  setMicrophoneDeviceId: (deviceId: string) => void;
  setActiveProvider: (providerId: string, modelId: string) => void;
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
  microphoneDeviceId: '',
  activeProviderId: 'openai',
  activeModelId: 'gpt-4o',
};

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      ...defaultState,
      setLanguage: (language) => set({ language }),
      setTheme: (theme) => set({ theme }),
      setLockScreen: (settings) =>
        set((state) => ({
          lockScreen: { ...state.lockScreen, ...settings },
        })),
      setThreeBackground: (threeBackground) => set({ threeBackground }),
      setVoiceEnabled: (voiceEnabled) => set({ voiceEnabled }),
      setMicrophoneDeviceId: (microphoneDeviceId) => set({ microphoneDeviceId }),
      setActiveProvider: (activeProviderId, activeModelId) => set({ activeProviderId, activeModelId }),
      reset: () => set(defaultState),
    }),
    {
      name: 'settings-store',
    }
  )
);
