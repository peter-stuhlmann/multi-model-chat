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
      if (!safeStorage.isEncryptionAvailable()) {
        // Refuse to store keys without encryption — keys remain in-memory only
        return;
      }
      const data = JSON.stringify(Object.fromEntries(this.keys));
      const encrypted = safeStorage.encryptString(data);
      fs.writeFileSync(this.filePath, encrypted);
    } catch {
      // Write failed — keys remain in-memory only for this session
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
