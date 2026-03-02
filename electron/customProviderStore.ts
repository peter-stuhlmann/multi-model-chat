import { app } from 'electron';
import fs from 'fs';
import path from 'path';
import type { ProviderConfig, ModelConfig } from './providers/types';

export interface PersistedCustomProvider {
  config: ProviderConfig;
  models: ModelConfig[];
}

export class CustomProviderStore {
  private filePath: string;

  constructor() {
    this.filePath = path.join(app.getPath('userData'), 'custom-providers.json');
  }

  load(): PersistedCustomProvider[] {
    try {
      if (!fs.existsSync(this.filePath)) return [];
      const raw = fs.readFileSync(this.filePath, 'utf8');
      return JSON.parse(raw) as PersistedCustomProvider[];
    } catch {
      return [];
    }
  }

  private save(providers: PersistedCustomProvider[]): void {
    try {
      fs.writeFileSync(this.filePath, JSON.stringify(providers, null, 2), 'utf8');
    } catch {
      // Write failed — changes only take effect for this session
    }
  }

  add(config: ProviderConfig, models: ModelConfig[]): void {
    const providers = this.load();
    const existing = providers.findIndex((p) => p.config.id === config.id);
    if (existing >= 0) {
      providers[existing] = { config, models };
    } else {
      providers.push({ config, models });
    }
    this.save(providers);
  }

  remove(providerId: string): void {
    const providers = this.load().filter((p) => p.config.id !== providerId);
    this.save(providers);
  }
}
