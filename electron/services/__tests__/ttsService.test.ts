import { describe, it, expect } from 'vitest';
import { ttsAudioFormat, ttsStop } from '../ttsService';

describe('ttsService', () => {
  describe('ttsAudioFormat', () => {
    it('returns mp3 format for openai', () => {
      expect(ttsAudioFormat('openai')).toEqual({
        ext: 'mp3',
        mime: 'audio/mpeg',
        filterName: 'MP3 Audio',
      });
    });

    it('returns mp3 format for elevenlabs', () => {
      expect(ttsAudioFormat('elevenlabs')).toEqual({
        ext: 'mp3',
        mime: 'audio/mpeg',
        filterName: 'MP3 Audio',
      });
    });

    it('returns wav format for groq', () => {
      expect(ttsAudioFormat('groq')).toEqual({
        ext: 'wav',
        mime: 'audio/wav',
        filterName: 'WAV Audio',
      });
    });

    it('returns wav format for google', () => {
      expect(ttsAudioFormat('google')).toEqual({
        ext: 'wav',
        mime: 'audio/wav',
        filterName: 'WAV Audio',
      });
    });

    it('defaults to mp3 format for unknown provider', () => {
      expect(ttsAudioFormat('unknown')).toEqual({
        ext: 'mp3',
        mime: 'audio/mpeg',
        filterName: 'MP3 Audio',
      });
    });

    it('defaults to mp3 format for empty string provider', () => {
      expect(ttsAudioFormat('')).toEqual({
        ext: 'mp3',
        mime: 'audio/mpeg',
        filterName: 'MP3 Audio',
      });
    });
  });

  describe('ttsStop', () => {
    it('does not throw when called without an active controller', () => {
      expect(() => ttsStop()).not.toThrow();
    });
  });
});
