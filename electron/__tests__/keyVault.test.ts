import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import fs from 'fs';
import path from 'path';

// Mock Electron modules before importing KeyVault
vi.mock('electron', () => ({
  safeStorage: {
    isEncryptionAvailable: vi.fn(),
    encryptString: vi.fn(),
    decryptString: vi.fn(),
  },
  app: {
    getPath: vi.fn(() => '/mock/userData'),
  },
}));

import { KeyVault } from '../keyVault';
import { safeStorage } from 'electron';

const mockedSafeStorage = vi.mocked(safeStorage);

describe('KeyVault Security', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(fs, 'existsSync').mockReturnValue(false);
    vi.spyOn(fs, 'writeFileSync').mockImplementation(() => {});
    vi.spyOn(fs, 'readFileSync').mockReturnValue(Buffer.from(''));
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('does NOT write plaintext when encryption is unavailable', () => {
    mockedSafeStorage.isEncryptionAvailable.mockReturnValue(false);

    const vault = new KeyVault();
    vault.setKey('openai', 'sk-secret-key');

    // writeFileSync should NOT be called since encryption is unavailable
    expect(fs.writeFileSync).not.toHaveBeenCalled();
  });

  it('writes encrypted data when encryption is available', () => {
    mockedSafeStorage.isEncryptionAvailable.mockReturnValue(true);
    mockedSafeStorage.encryptString.mockReturnValue(Buffer.from('encrypted-data'));

    const vault = new KeyVault();
    vault.setKey('openai', 'sk-secret-key');

    expect(mockedSafeStorage.encryptString).toHaveBeenCalled();
    expect(fs.writeFileSync).toHaveBeenCalledWith(
      path.join('/mock/userData', 'keys.enc'),
      Buffer.from('encrypted-data')
    );
  });

  it('keys remain accessible in-memory even without encryption', () => {
    mockedSafeStorage.isEncryptionAvailable.mockReturnValue(false);

    const vault = new KeyVault();
    vault.setKey('openai', 'sk-secret-key');

    // Key should still be in memory for the session
    expect(vault.getKey('openai')).toBe('sk-secret-key');
  });

  it('returns null for unknown provider', () => {
    mockedSafeStorage.isEncryptionAvailable.mockReturnValue(false);

    const vault = new KeyVault();
    expect(vault.getKey('unknown-provider')).toBeNull();
  });

  it('deleteKey removes the key from memory', () => {
    mockedSafeStorage.isEncryptionAvailable.mockReturnValue(false);

    const vault = new KeyVault();
    vault.setKey('openai', 'sk-secret-key');
    expect(vault.getKey('openai')).toBe('sk-secret-key');

    vault.deleteKey('openai');
    expect(vault.getKey('openai')).toBeNull();
  });

  it('loads encrypted keys on startup', () => {
    const storedData = JSON.stringify({ openai: 'sk-stored' });
    mockedSafeStorage.isEncryptionAvailable.mockReturnValue(true);
    mockedSafeStorage.decryptString.mockReturnValue(storedData);
    vi.spyOn(fs, 'existsSync').mockReturnValue(true);
    vi.spyOn(fs, 'readFileSync').mockReturnValue(Buffer.from('encrypted-on-disk'));

    const vault = new KeyVault();
    expect(vault.getKey('openai')).toBe('sk-stored');
  });

  it('clears keys if decryption fails (e.g. different machine)', () => {
    mockedSafeStorage.isEncryptionAvailable.mockReturnValue(true);
    mockedSafeStorage.decryptString.mockImplementation(() => {
      throw new Error('Decryption failed');
    });
    vi.spyOn(fs, 'existsSync').mockReturnValue(true);
    vi.spyOn(fs, 'readFileSync').mockReturnValue(Buffer.from('corrupted'));

    const vault = new KeyVault();
    expect(vault.getKey('openai')).toBeNull();
    expect(vault.listProviderIds()).toEqual([]);
  });

  it('never writes API key as readable text to disk', () => {
    mockedSafeStorage.isEncryptionAvailable.mockReturnValue(true);
    mockedSafeStorage.encryptString.mockReturnValue(Buffer.from([0xDE, 0xAD, 0xBE, 0xEF]));

    const vault = new KeyVault();
    vault.setKey('openai', 'sk-super-secret-key-12345');

    const writeCall = vi.mocked(fs.writeFileSync).mock.calls[0];
    const writtenData = writeCall[1];

    // The written data must be a Buffer (encrypted), not a string
    expect(Buffer.isBuffer(writtenData)).toBe(true);
    // The written data must NOT contain the plaintext key
    expect(writtenData.toString()).not.toContain('sk-super-secret-key-12345');
  });
});
