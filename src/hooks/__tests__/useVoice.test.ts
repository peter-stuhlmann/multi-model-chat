import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useVoice } from '../useVoice';
import { useSettingsStore } from '@/stores/settingsStore';

// Mock SpeechSynthesisUtterance (not available in jsdom)
class MockUtterance {
  text: string;
  lang = '';
  onend: ((e: Event) => void) | null = null;
  constructor(text: string) {
    this.text = text;
  }
}
(globalThis as any).SpeechSynthesisUtterance = MockUtterance;

// Mock SpeechSynthesis
const mockSpeak = vi.fn();
const mockCancel = vi.fn();
const mockTtsSpeak = vi.fn().mockResolvedValue({ audio: 'data:audio/mpeg;base64,dGVzdA==' });
const mockTtsStop = vi.fn().mockResolvedValue({ stopped: true });
const mockTtsExport = vi.fn().mockResolvedValue({ success: true, filePath: '/tmp/test.mp3' });

beforeEach(() => {
  useSettingsStore.getState().reset();
  Object.defineProperty(window, 'speechSynthesis', {
    value: { speak: mockSpeak, cancel: mockCancel },
    writable: true,
    configurable: true,
  });
  mockTtsSpeak.mockResolvedValue({ audio: 'data:audio/mpeg;base64,dGVzdA==' });
  mockTtsStop.mockResolvedValue({ stopped: true });
  (window as any).electronAPI = {
    ttsSpeak: mockTtsSpeak,
    ttsStop: mockTtsStop,
    ttsExport: mockTtsExport,
  };
});

afterEach(() => {
  vi.restoreAllMocks();
  mockSpeak.mockReset();
  mockCancel.mockReset();
  mockTtsSpeak.mockReset();
  mockTtsStop.mockReset();
  mockTtsExport.mockReset();
  delete (window as any).electronAPI;
});

describe('useVoice', () => {
  it('returns initial state', () => {
    const { result } = renderHook(() => useVoice());
    expect(result.current.isListening).toBe(false);
    expect(result.current.transcript).toBe('');
    expect(result.current.isSpeaking).toBe(false);
    expect(result.current.error).toBeNull();
  });

  it('reports isSupported based on SpeechRecognition availability', () => {
    // Without SpeechRecognition
    const { result } = renderHook(() => useVoice());
    // jsdom does not have SpeechRecognition by default
    expect(result.current.isSupported).toBe(false);
  });

  it('reports isSupported true when SpeechRecognition exists', () => {
    (window as any).SpeechRecognition = class {};
    const { result } = renderHook(() => useVoice());
    expect(result.current.isSupported).toBe(true);
    delete (window as any).SpeechRecognition;
  });

  describe('speak (TTS)', () => {
    it('calls speechSynthesis.speak with utterance', () => {
      const { result } = renderHook(() => useVoice());

      act(() => {
        result.current.speak('Hello world');
      });

      expect(mockSpeak).toHaveBeenCalledTimes(1);
      const utterance = mockSpeak.mock.calls[0][0];
      expect(utterance).toBeInstanceOf(MockUtterance);
      expect(utterance.text).toBe('Hello world');
    });

    it('sets isSpeaking to true when speaking', () => {
      const { result } = renderHook(() => useVoice());

      act(() => {
        result.current.speak('Test');
      });

      expect(result.current.isSpeaking).toBe(true);
    });

    it('sets isSpeaking to false when utterance ends', () => {
      const { result } = renderHook(() => useVoice());

      act(() => {
        result.current.speak('Test');
      });

      // Simulate utterance.onend
      const utterance = mockSpeak.mock.calls[0][0] as SpeechSynthesisUtterance;
      act(() => {
        utterance.onend?.(new Event('end') as any);
      });

      expect(result.current.isSpeaking).toBe(false);
    });

    it('sets language from document lang', () => {
      document.documentElement.lang = 'fr-FR';
      const { result } = renderHook(() => useVoice());

      act(() => {
        result.current.speak('Bonjour');
      });

      const utterance = mockSpeak.mock.calls[0][0] as SpeechSynthesisUtterance;
      expect(utterance.lang).toBe('fr-FR');

      // Reset
      document.documentElement.lang = '';
    });
  });

  describe('stopSpeaking', () => {
    it('calls speechSynthesis.cancel', () => {
      const { result } = renderHook(() => useVoice());

      act(() => {
        result.current.speak('Test');
      });
      act(() => {
        result.current.stopSpeaking();
      });

      expect(mockCancel).toHaveBeenCalledTimes(1);
    });

    it('sets isSpeaking to false', () => {
      const { result } = renderHook(() => useVoice());

      act(() => {
        result.current.speak('Test');
      });
      expect(result.current.isSpeaking).toBe(true);

      act(() => {
        result.current.stopSpeaking();
      });
      expect(result.current.isSpeaking).toBe(false);
    });
  });

  describe('startListening (STT)', () => {
    it('does nothing when not supported', async () => {
      const { result } = renderHook(() => useVoice());

      await act(async () => {
        result.current.startListening();
      });

      expect(result.current.isListening).toBe(false);
    });
  });

  describe('Provider TTS routing', () => {
    it('uses browser speechSynthesis when ttsProvider is auto', () => {
      useSettingsStore.setState({ ttsProvider: 'auto' });
      const { result } = renderHook(() => useVoice());

      act(() => {
        result.current.speak('Hello');
      });

      expect(mockSpeak).toHaveBeenCalledTimes(1);
      expect(mockTtsSpeak).not.toHaveBeenCalled();
    });

    it('calls electronAPI.ttsSpeak when ttsProvider is set', async () => {
      useSettingsStore.setState({ ttsProvider: 'openai', ttsGender: 'male' });
      const { result } = renderHook(() => useVoice());

      await act(async () => {
        result.current.speak('Hello');
      });

      expect(mockTtsSpeak).toHaveBeenCalledWith({ text: 'Hello', provider: 'openai', gender: 'male' });
      expect(mockSpeak).not.toHaveBeenCalled();
    });

    it('sets isSpeaking true during provider TTS', async () => {
      useSettingsStore.setState({ ttsProvider: 'elevenlabs', ttsGender: 'female' });
      mockTtsSpeak.mockImplementation(() => new Promise(() => {}));
      const { result } = renderHook(() => useVoice());

      act(() => {
        result.current.speak('Hello');
      });

      expect(result.current.isSpeaking).toBe(true);
    });

    it('calls electronAPI.ttsStop when stopping provider TTS', () => {
      useSettingsStore.setState({ ttsProvider: 'groq', ttsGender: 'male' });
      const { result } = renderHook(() => useVoice());

      act(() => {
        result.current.stopSpeaking();
      });

      expect(mockTtsStop).toHaveBeenCalledTimes(1);
      expect(mockCancel).toHaveBeenCalledTimes(1);
    });
  });

  describe('exportAudio (TTS export)', () => {
    it('returns canExportAudio=false when provider is auto', () => {
      useSettingsStore.setState({ ttsProvider: 'auto' });
      const { result } = renderHook(() => useVoice());
      expect(result.current.canExportAudio).toBe(false);
    });

    it('returns canExportAudio=true when provider is set', () => {
      useSettingsStore.setState({ ttsProvider: 'openai' });
      const { result } = renderHook(() => useVoice());
      expect(result.current.canExportAudio).toBe(true);
    });

    it('calls ttsExport with correct params', async () => {
      mockTtsExport.mockResolvedValue({ success: true, filePath: '/tmp/test.mp3' });
      useSettingsStore.setState({ ttsProvider: 'openai', ttsGender: 'female' });
      const { result } = renderHook(() => useVoice());

      await act(async () => {
        result.current.exportAudio('Hello world');
      });

      expect(mockTtsExport).toHaveBeenCalledWith({
        text: 'Hello world',
        provider: 'openai',
        gender: 'female',
      });
    });

    it('does nothing when provider is auto', async () => {
      mockTtsExport.mockResolvedValue({ success: true });
      useSettingsStore.setState({ ttsProvider: 'auto' });
      const { result } = renderHook(() => useVoice());

      await act(async () => {
        result.current.exportAudio('Hello');
      });

      expect(mockTtsExport).not.toHaveBeenCalled();
    });
  });
});
