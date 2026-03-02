import { safeStorage, app } from 'electron';
import fs from 'fs';
import path from 'path';

/**
 * Secure API key storage using Electron's safeStorage (OS keychain/DPAPI).
 * Keys are encrypted at rest and only decryptable by the current user on this machine.
 */
export class KeyVault {
  private keys: Map<string, string> = new Map();
  private filePath: string;

  constructor() {
    this.filePath = path.join(app.getPath('userData'), 'keys.enc');
    this.load();
  }

  private load(): void {
    try {
      if (safeStorage.isEncryptionAvailable() && fs.existsSync(this.filePath)) {
        const data = fs.readFileSync(this.filePath);
        const decrypted = safeStorage.decryptString(data);
        const parsed = JSON.parse(decrypted) as Record<string, string>;
        for (const [k, v] of Object.entries(parsed)) {
          this.keys.set(k, v);
        }
      }
    } catch {
      // Decryption failed (e.g. different machine) — start with empty keys
      this.keys.clear();
    }
  }

  private save(): void {
    // Only persist to disk when OS encryption is available.
    // Without encryption, keys remain in-memory only for the session.
    if (!safeStorage.isEncryptionAvailable()) return;

    try {
      const data = JSON.stringify(Object.fromEntries(this.keys));
      const encrypted = safeStorage.encryptString(data);
      fs.writeFileSync(this.filePath, encrypted);
    } catch {
      // Write failed — keys remain in-memory only
    }
  }

  getKey(providerId: string): string | null {
    return this.keys.get(providerId) ?? null;
  }

  setKey(providerId: string, key: string): void {
    this.keys.set(providerId, key);
    this.save();
  }

  deleteKey(providerId: string): void {
    this.keys.delete(providerId);
    this.save();
  }

  hasKey(providerId: string): boolean {
    return this.keys.has(providerId);
  }

  listProviderIds(): string[] {
    return Array.from(this.keys.keys());
  }
}
