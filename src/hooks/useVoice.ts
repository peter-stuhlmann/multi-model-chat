import { useState, useCallback, useRef, useEffect } from 'react';
import { useSettingsStore } from '@/stores/settingsStore';

// Web Speech API type declarations
interface SpeechRecognitionEvent extends Event {
  resultIndex: number;
  results: SpeechRecognitionResultList;
}

interface SpeechRecognitionResultList {
  length: number;
  [index: number]: SpeechRecognitionResult;
}

interface SpeechRecognitionResult {
  length: number;
  isFinal: boolean;
  [index: number]: SpeechRecognitionAlternative;
}

interface SpeechRecognitionAlternative {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionErrorEvent extends Event {
  error: string;
  message?: string;
}

interface SpeechRecognitionInstance extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onend: (() => void) | null;
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null;
}

interface SpeechRecognitionConstructor {
  new (): SpeechRecognitionInstance;
}

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  }
}

export interface UseVoiceReturn {
  isListening: boolean;
  transcript: string;
  startListening: () => void;
  stopListening: () => void;
  speak: (text: string) => void;
  isSpeaking: boolean;
  stopSpeaking: () => void;
  isSupported: boolean;
  error: string | null;
  exportAudio: (text: string) => void;
  isExportingAudio: boolean;
  canExportAudio: boolean;
}

export function useVoice(): UseVoiceReturn {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isExportingAudio, setIsExportingAudio] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);

  const microphoneDeviceId = useSettingsStore((s) => s.microphoneDeviceId);
  const ttsProvider = useSettingsStore((s) => s.ttsProvider);
  const ttsGender = useSettingsStore((s) => s.ttsGender);

  const audioRef = useRef<HTMLAudioElement | null>(null);

  const isSupported =
    typeof window !== 'undefined' &&
    ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window);

  // Cleanup media stream on unmount
  useEffect(() => {
    return () => {
      mediaStreamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const stopMediaStream = useCallback(() => {
    mediaStreamRef.current?.getTracks().forEach((t) => t.stop());
    mediaStreamRef.current = null;
  }, []);

  const startListening = useCallback(async () => {
    if (!isSupported) return;
    setError(null);

    // Request microphone access first — warms up permission for Speech API
    try {
      const constraints: MediaStreamConstraints = {
        audio: microphoneDeviceId
          ? { deviceId: { exact: microphoneDeviceId } }
          : true,
      };
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      mediaStreamRef.current = stream;
    } catch {
      setError('microphone-denied');
      return;
    }

    const SpeechRecognitionCtor =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognitionCtor) return;

    const recognition = new SpeechRecognitionCtor();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = document.documentElement.lang || 'de-DE';

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      let text = '';
      for (let i = 0; i < event.results.length; i++) {
        text += event.results[i][0].transcript;
      }
      setTranscript(text);
    };

    recognition.onend = () => {
      setIsListening(false);
      stopMediaStream();
    };

    recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      if (event.error === 'network') {
        setError('network');
      } else if (event.error === 'not-allowed') {
        setError('microphone-denied');
      } else if (event.error !== 'aborted' && event.error !== 'no-speech') {
        setError(event.error);
      }
      setIsListening(false);
      stopMediaStream();
    };

    recognitionRef.current = recognition;

    try {
      recognition.start();
      setIsListening(true);
      setTranscript('');
    } catch {
      setError('start-failed');
      stopMediaStream();
    }
  }, [isSupported, microphoneDeviceId, stopMediaStream]);

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop();
    setIsListening(false);
    stopMediaStream();
  }, [stopMediaStream]);

  const speak = useCallback(
    (text: string) => {
      if (ttsProvider !== 'auto' && (window as any).electronAPI?.ttsSpeak) {
        // Provider TTS via IPC
        setIsSpeaking(true);
        (window as any).electronAPI
          .ttsSpeak({ text, provider: ttsProvider, gender: ttsGender })
          .then((result: { audio: string }) => {
            const audio = new Audio(result.audio);
            audioRef.current = audio;
            audio.onended = () => {
              setIsSpeaking(false);
              audioRef.current = null;
            };
            audio.onerror = () => {
              setIsSpeaking(false);
              audioRef.current = null;
            };
            audio.play();
          })
          .catch(() => {
            setIsSpeaking(false);
          });
      } else {
        // Browser TTS (auto)
        if (!('speechSynthesis' in window)) return;
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = document.documentElement.lang || 'de-DE';
        utterance.onend = () => setIsSpeaking(false);
        setIsSpeaking(true);
        speechSynthesis.speak(utterance);
      }
    },
    [ttsProvider, ttsGender]
  );

  const canExportAudio = ttsProvider !== 'auto';

  const exportAudio = useCallback(
    (text: string) => {
      if (ttsProvider === 'auto' || !(window as any).electronAPI?.ttsExport) return;
      setIsExportingAudio(true);
      (window as any).electronAPI
        .ttsExport({ text, provider: ttsProvider, gender: ttsGender })
        .finally(() => setIsExportingAudio(false));
    },
    [ttsProvider, ttsGender]
  );

  const stopSpeaking = useCallback(() => {
    speechSynthesis.cancel();
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    if ((window as any).electronAPI?.ttsStop) {
      (window as any).electronAPI.ttsStop();
    }
    setIsSpeaking(false);
  }, []);

  return {
    isListening,
    transcript,
    startListening,
    stopListening,
    speak,
    isSpeaking,
    stopSpeaking,
    isSupported,
    error,
    exportAudio,
    isExportingAudio,
    canExportAudio,
  };
}
