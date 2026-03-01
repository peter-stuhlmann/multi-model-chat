import { ipcMain } from 'electron';
import { IPC_CHANNELS } from './channels';

export function registerProviderHandlers(db: unknown, registry?: unknown, keyVault?: unknown) {
  ipcMain.handle(IPC_CHANNELS.PROVIDER_LIST, async () => {
    // TODO: Return list of registered providers from registry
    return [
      { id: 'openai', name: 'OpenAI', type: 'openai' },
      { id: 'anthropic', name: 'Anthropic', type: 'anthropic' },
      { id: 'google', name: 'Google AI', type: 'google' },
      { id: 'mistral', name: 'Mistral', type: 'mistral' },
      { id: 'ollama', name: 'Ollama (Local)', type: 'ollama' },
    ];
  });

  ipcMain.handle(IPC_CHANNELS.PROVIDER_GET, async (_event, providerId: string) => {
    // TODO: Get specific provider details
    return null;
  });

  ipcMain.handle(IPC_CHANNELS.PROVIDER_SAVE_KEY, async (_event, providerId: string, key: string) => {
    // TODO: Save API key securely via keyVault
    return { success: true, providerId };
  });

  ipcMain.handle(IPC_CHANNELS.PROVIDER_DELETE_KEY, async (_event, providerId: string) => {
    // TODO: Delete API key from keyVault
    return { success: true, providerId };
  });

  ipcMain.handle(IPC_CHANNELS.PROVIDER_HAS_KEY, async (_event, providerId: string) => {
    // TODO: Check if provider has a key in keyVault
    return false;
  });

  ipcMain.handle(IPC_CHANNELS.PROVIDER_ADD_CUSTOM, async (_event, provider: unknown) => {
    // TODO: Add custom provider to registry
    return { success: true };
  });

  ipcMain.handle(IPC_CHANNELS.PROVIDER_REMOVE, async (_event, providerId: string) => {
    // TODO: Remove provider from registry
    return { success: true, providerId };
  });

  ipcMain.handle(IPC_CHANNELS.MODEL_LIST, async () => {
    // TODO: Return all models from all providers
    return [];
  });

  ipcMain.handle(IPC_CHANNELS.MODEL_LIST_BY_PROVIDER, async (_event, providerId: string) => {
    // TODO: Return models for a specific provider
    return [];
  });
}
