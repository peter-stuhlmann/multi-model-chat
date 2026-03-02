import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Currency } from '@/utils/currency';

export type Language = 'de' | 'en' | 'fr' | 'nl' | 'it' | 'es' | 'tr' | 'zh' | 'ru' | 'ar' | 'he';
export type ThemeMode = 'light' | 'dark' | 'system';
export type AuthMethod = 'pin' | 'password' | 'biometric';
export type TtsProvider = 'auto' | 'openai' | 'elevenlabs' | 'groq' | 'google';
export type TtsGender = 'male' | 'female';

interface LockScreenSettings {
  enabled: boolean;
  method: AuthMethod;
  autoLockMinutes: number;
  credentialHash: string | null;
  masterPasswordHash: string | null;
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
  activeContextWindow: number | null;
  activeModelSupportsImageGen: boolean;
  currency: Currency;
  autoTitle: boolean;
  autoSummarize: boolean;
  ttsProvider: TtsProvider;
  ttsGender: TtsGender;
  autoReadAloud: boolean;
  globalSystemPrompt: string;
  imageProvider: string;
  setLanguage: (lang: Language) => void;
  setTheme: (theme: ThemeMode) => void;
  setLockScreen: (settings: Partial<LockScreenSettings>) => void;
  setThreeBackground: (enabled: boolean) => void;
  setVoiceEnabled: (enabled: boolean) => void;
  setMicrophoneDeviceId: (deviceId: string) => void;
  setActiveProvider: (providerId: string, modelId: string) => void;
  setActiveContextWindow: (cw: number | null) => void;
  setActiveModelSupportsImageGen: (supports: boolean) => void;
  setCurrency: (currency: Currency) => void;
  setAutoTitle: (autoTitle: boolean) => void;
  setAutoSummarize: (autoSummarize: boolean) => void;
  setTtsProvider: (provider: TtsProvider) => void;
  setTtsGender: (gender: TtsGender) => void;
  setAutoReadAloud: (enabled: boolean) => void;
  setGlobalSystemPrompt: (prompt: string) => void;
  setImageProvider: (provider: string) => void;
  reset: () => void;
}

const defaultState = {
  language: 'de' as Language,
  theme: 'system' as ThemeMode,
  lockScreen: {
    enabled: false,
    method: 'pin' as AuthMethod,
    autoLockMinutes: 5,
    credentialHash: null as string | null,
    masterPasswordHash: null as string | null,
  },
  threeBackground: true,
  voiceEnabled: true,
  microphoneDeviceId: '',
  activeProviderId: 'openai',
  activeModelId: 'gpt-4o',
  activeContextWindow: null as number | null,
  activeModelSupportsImageGen: true,
  currency: 'USD' as Currency,
  autoTitle: false,
  autoSummarize: true,
  ttsProvider: 'auto' as TtsProvider,
  ttsGender: 'female' as TtsGender,
  autoReadAloud: false,
  globalSystemPrompt: '',
  imageProvider: 'openai',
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
      setActiveContextWindow: (activeContextWindow) => set({ activeContextWindow }),
      setActiveModelSupportsImageGen: (activeModelSupportsImageGen) => set({ activeModelSupportsImageGen }),
      setCurrency: (currency) => set({ currency }),
      setAutoTitle: (autoTitle) => set({ autoTitle }),
      setAutoSummarize: (autoSummarize) => set({ autoSummarize }),
      setTtsProvider: (ttsProvider) => set({ ttsProvider }),
      setTtsGender: (ttsGender) => set({ ttsGender }),
      setAutoReadAloud: (autoReadAloud) => set({ autoReadAloud }),
      setGlobalSystemPrompt: (globalSystemPrompt) => set({ globalSystemPrompt }),
      setImageProvider: (imageProvider) => set({ imageProvider }),
      reset: () => set(defaultState),
    }),
    {
      name: 'settings-store',
      partialize: (state) => {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { activeContextWindow, activeModelSupportsImageGen, ...rest } = state;
        return {
          ...rest,
          lockScreen: {
            ...rest.lockScreen,
            credentialHash: null,
            masterPasswordHash: null,
          },
        };
      },
    }
  )
);
