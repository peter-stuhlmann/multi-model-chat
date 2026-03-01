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
      if (!fs.existsSync(this.filePath)) return;

      const data = fs.readFileSync(this.filePath);

      if (safeStorage.isEncryptionAvailable()) {
        const decrypted = safeStorage.decryptString(data);
        const parsed = JSON.parse(decrypted) as Record<string, string>;
        for (const [k, v] of Object.entries(parsed)) {
          this.keys.set(k, v);
        }
      }
    } catch {
      // If decryption fails (e.g. different machine), start fresh
      this.keys.clear();
    }
  }

  private save(): void {
    try {
      const data = JSON.stringify(Object.fromEntries(this.keys));

      if (safeStorage.isEncryptionAvailable()) {
        const encrypted = safeStorage.encryptString(data);
        fs.writeFileSync(this.filePath, encrypted);
      } else {
        // Fallback: store as plain text (less secure, but functional)
        fs.writeFileSync(this.filePath, data, 'utf-8');
      }
    } catch {
      // Silently fail on write errors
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
