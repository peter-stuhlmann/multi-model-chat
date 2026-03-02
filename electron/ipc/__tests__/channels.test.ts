import { describe, it, expect } from 'vitest';
import { IPC_CHANNELS } from '../channels';

describe('IPC Channels', () => {
  it('has chat channels', () => {
    expect(IPC_CHANNELS.CHAT_CREATE).toBe('chat:create');
    expect(IPC_CHANNELS.CHAT_LIST).toBe('chat:list');
    expect(IPC_CHANNELS.CHAT_SEARCH).toBe('chat:search');
  });

  it('has message channels', () => {
    expect(IPC_CHANNELS.MESSAGE_SEND).toBe('message:send');
    expect(IPC_CHANNELS.MESSAGE_STREAM_CHUNK).toBe('message:stream:chunk');
  });

  it('has provider channels', () => {
    expect(IPC_CHANNELS.PROVIDER_SAVE_KEY).toBe('provider:saveKey');
    expect(IPC_CHANNELS.PROVIDER_DELETE_KEY).toBe('provider:deleteKey');
  });

  it('has auth channels', () => {
    expect(IPC_CHANNELS.AUTH_VERIFY).toBe('auth:verify');
    expect(IPC_CHANNELS.AUTH_BIOMETRIC_AVAILABLE).toBe('auth:biometricAvailable');
  });

  it('has TTS channels', () => {
    expect(IPC_CHANNELS.TTS_SPEAK).toBe('tts:speak');
    expect(IPC_CHANNELS.TTS_STOP).toBe('tts:stop');
    expect(IPC_CHANNELS.TTS_EXPORT).toBe('tts:export');
  });

  it('has image generation channels', () => {
    expect(IPC_CHANNELS.IMAGE_GENERATE).toBe('image:generate');
  });

  it('has update channels', () => {
    expect(IPC_CHANNELS.UPDATE_CHECK).toBe('update:check');
    expect(IPC_CHANNELS.UPDATE_DOWNLOAD).toBe('update:download');
    expect(IPC_CHANNELS.UPDATE_INSTALL).toBe('update:install');
    expect(IPC_CHANNELS.UPDATE_STATUS).toBe('update:status');
  });

  it('has data import/export channels', () => {
    expect(IPC_CHANNELS.DATA_EXPORT_BULK).toBe('data:exportBulk');
    expect(IPC_CHANNELS.DATA_IMPORT_OPEN).toBe('data:importOpen');
  });

  it('all channel values are unique', () => {
    const values = Object.values(IPC_CHANNELS);
    const uniqueValues = new Set(values);
    expect(uniqueValues.size).toBe(values.length);
  });
});
