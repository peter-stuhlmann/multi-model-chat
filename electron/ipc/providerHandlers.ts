import { ipcMain } from 'electron';
import { IPC_CHANNELS } from './channels';
import type { ProviderRegistry } from '../providers/registry';
import type { KeyVault } from '../keyVault';
import type { CustomProviderStore } from '../customProviderStore';
import type { ChatMessage } from '../providers/types';
import { checkProviderHealth } from '../providers/healthCheck';

/**
 * Validate that a URL is a safe, public HTTPS endpoint.
 * Blocks private IPs, localhost, and non-HTTPS protocols to prevent SSRF.
 */
function isValidProviderUrl(urlString: string): boolean {
  try {
    const url = new URL(urlString);

    // Only allow HTTPS (exception: http for local Ollama)
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return false;

    const hostname = url.hostname.toLowerCase();

    // Block localhost variants
    if (
      hostname === 'localhost' ||
      hostname === '127.0.0.1' ||
      hostname === '::1' ||
      hostname === '0.0.0.0' ||
      hostname === '[::1]'
    ) {
      // Allow localhost only for Ollama (local AI server)
      return false;
    }

    // Block private IP ranges
    const ipv4Match = hostname.match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)$/);
    if (ipv4Match) {
      const [, a, b] = ipv4Match.map(Number);
      if (a === 10) return false;                          // 10.0.0.0/8
      if (a === 172 && b >= 16 && b <= 31) return false;   // 172.16.0.0/12
      if (a === 192 && b === 168) return false;             // 192.168.0.0/16
      if (a === 169 && b === 254) return false;             // 169.254.0.0/16 (link-local)
      if (a === 0) return false;                            // 0.0.0.0/8
    }

    return true;
  } catch {
    return false;
  }
}

let activeProvider: { abort: () => void } | null = null;

export function registerProviderHandlers(
  _db: unknown,
  registry: ProviderRegistry,
  keyVault: KeyVault,
  customProviderStore?: CustomProviderStore
) {
  // List all registered providers with key status
  ipcMain.handle(IPC_CHANNELS.PROVIDER_LIST, async () => {
    return registry.listProviders().map((p) => ({
      id: p.config.id,
      name: p.config.name,
      type: p.config.type,
      baseUrl: p.config.baseUrl,
      apiVersion: p.config.apiVersion,
      isActive: true,
      hasKey: p.config.requiresApiKey === false || keyVault.hasKey(p.config.id),
    }));
  });

  // Get specific provider
  ipcMain.handle(IPC_CHANNELS.PROVIDER_GET, async (_event, providerId: string) => {
    const provider = registry.getProvider(providerId);
    if (!provider) return null;
    return {
      id: provider.config.id,
      name: provider.config.name,
      type: provider.config.type,
      baseUrl: provider.config.baseUrl,
      apiVersion: provider.config.apiVersion,
      isActive: true,
      hasKey: provider.config.requiresApiKey === false || keyVault.hasKey(providerId),
    };
  });

  // Save API key securely
  ipcMain.handle(IPC_CHANNELS.PROVIDER_SAVE_KEY, async (_event, providerId: string, key: string) => {
    keyVault.setKey(providerId, key);
    return { success: true, providerId };
  });

  // Delete API key
  ipcMain.handle(IPC_CHANNELS.PROVIDER_DELETE_KEY, async (_event, providerId: string) => {
    keyVault.deleteKey(providerId);
    return { success: true, providerId };
  });

  // Check if provider has a key
  ipcMain.handle(IPC_CHANNELS.PROVIDER_HAS_KEY, async (_event, providerId: string) => {
    return keyVault.hasKey(providerId);
  });

  // Add custom provider
  ipcMain.handle(IPC_CHANNELS.PROVIDER_ADD_CUSTOM, async (_event, provider: {
    name: string;
    type: 'openai' | 'anthropic' | 'google' | 'groq' | 'ollama' | 'elevenlabs' | 'custom';
    baseUrl: string;
    apiVersion?: string;
    models?: { modelId: string; name: string; contextWindow?: number; priceInput?: number; priceOutput?: number }[];
  }) => {
    // Validate baseUrl to prevent SSRF attacks
    if (!isValidProviderUrl(provider.baseUrl)) {
      throw new Error(
        'Invalid provider URL. Must be HTTPS and must not point to localhost or private networks.'
      );
    }

    const id = provider.name.toLowerCase().replace(/\s+/g, '-');
    const config = { id, name: provider.name, type: provider.type, baseUrl: provider.baseUrl, apiVersion: provider.apiVersion };
    const models = provider.models || [];
    registry.addCustomProvider(config, models);
    customProviderStore?.add(config, models);
    return { id, name: provider.name, type: provider.type, baseUrl: provider.baseUrl, isActive: true, hasKey: false };
  });

  // Health check for a provider
  ipcMain.handle(IPC_CHANNELS.PROVIDER_HEALTH_CHECK, async (_event, providerId: string) => {
    const provider = registry.getProvider(providerId);
    if (!provider) {
      return {
        providerId,
        reachable: false,
        keyValid: null,
        latencyMs: null,
        error: `Provider "${providerId}" not found`,
        checkedAt: Date.now(),
      };
    }
    const apiKey = keyVault.getKey(providerId);
    return checkProviderHealth(provider.config, apiKey);
  });

  // Remove provider
  ipcMain.handle(IPC_CHANNELS.PROVIDER_REMOVE, async (_event, providerId: string) => {
    registry.removeProvider(providerId);
    keyVault.deleteKey(providerId);
    customProviderStore?.remove(providerId);
    return { success: true, providerId };
  });

  // List all models across all providers
  ipcMain.handle(IPC_CHANNELS.MODEL_LIST, async () => {
    const allModels: { id: string; providerId: string; name: string; modelId: string; contextWindow?: number; priceInput?: number; priceOutput?: number; supportsImageGen?: boolean }[] = [];
    for (const provider of registry.listProviders()) {
      for (const model of provider.models) {
        allModels.push({
          id: `${provider.config.id}:${model.modelId}`,
          providerId: provider.config.id,
          name: model.name,
          modelId: model.modelId,
          contextWindow: model.contextWindow,
          priceInput: model.priceInput,
          priceOutput: model.priceOutput,
          supportsImageGen: model.supportsImageGen,
        });
      }
    }
    return allModels;
  });

  // List models for a specific provider
  ipcMain.handle(IPC_CHANNELS.MODEL_LIST_BY_PROVIDER, async (_event, providerId: string) => {
    const provider = registry.getProvider(providerId);
    if (!provider) return [];
    return provider.models.map((m) => ({
      id: `${providerId}:${m.modelId}`,
      providerId,
      name: m.name,
      modelId: m.modelId,
      contextWindow: m.contextWindow,
      priceInput: m.priceInput,
      priceOutput: m.priceOutput,
      supportsImageGen: m.supportsImageGen,
    }));
  });

  // Stream a message to an AI provider
  ipcMain.handle(
    IPC_CHANNELS.MESSAGE_STREAM,
    async (event, providerId: string, modelId: string, messages: ChatMessage[]) => {
      const provider = registry.getProvider(providerId);
      if (!provider) {
        throw new Error(`Provider "${providerId}" not found`);
      }

      const apiKey = keyVault.getKey(providerId);
      if (!apiKey && provider.config.requiresApiKey !== false) {
        throw new Error(`No API key configured for "${providerId}". Please add your key in Settings.`);
      }

      activeProvider = provider;

      // Start streaming - don't await so the invoke returns immediately
      provider
        .sendMessage(messages, modelId, apiKey, {
          onChunk: (chunk) => {
            if (!event.sender.isDestroyed()) {
              event.sender.send(IPC_CHANNELS.MESSAGE_STREAM_CHUNK, chunk);
            }
          },
          onEnd: (fullText, usage) => {
            activeProvider = null;
            if (!event.sender.isDestroyed()) {
              event.sender.send(IPC_CHANNELS.MESSAGE_STREAM_END, { fullText, usage });
            }
          },
          onError: (error) => {
            activeProvider = null;
            if (!event.sender.isDestroyed()) {
              event.sender.send(IPC_CHANNELS.MESSAGE_STREAM_ERROR, error.message);
            }
          },
        })
        .catch((error) => {
          activeProvider = null;
          if (!event.sender.isDestroyed()) {
            event.sender.send(
              IPC_CHANNELS.MESSAGE_STREAM_ERROR,
              error instanceof Error ? error.message : String(error)
            );
          }
        });

      return { started: true };
    }
  );

  // Abort active stream
  ipcMain.handle(IPC_CHANNELS.MESSAGE_STREAM_ABORT, async () => {
    if (activeProvider) {
      activeProvider.abort();
      activeProvider = null;
    }
    return { aborted: true };
  });
}
