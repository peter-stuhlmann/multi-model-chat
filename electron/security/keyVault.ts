import { safeStorage } from 'electron';

const keyStore = new Map<string, Buffer>();

export function saveApiKey(providerId: string, apiKey: string): void {
  if (!safeStorage.isEncryptionAvailable()) {
    throw new Error('Encryption not available on this system');
  }
  const encrypted = safeStorage.encryptString(apiKey);
  keyStore.set(providerId, encrypted);
}

export function getApiKey(providerId: string): string | null {
  const encrypted = keyStore.get(providerId);
  if (!encrypted) return null;

  if (!safeStorage.isEncryptionAvailable()) {
    throw new Error('Encryption not available on this system');
  }
  return safeStorage.decryptString(encrypted);
}

export function deleteApiKey(providerId: string): boolean {
  return keyStore.delete(providerId);
}

export function hasApiKey(providerId: string): boolean {
  return keyStore.has(providerId);
}

export function listProviderIdsWithKeys(): string[] {
  return Array.from(keyStore.keys());
}
