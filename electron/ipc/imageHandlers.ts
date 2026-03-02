import { ipcMain } from 'electron';
import { IPC_CHANNELS } from './channels';
import { imageGenerate } from '../services/imageGenService';
import type { KeyVault } from '../keyVault';

export function registerImageHandlers(keyVault: KeyVault): void {
  ipcMain.handle(
    IPC_CHANNELS.IMAGE_GENERATE,
    async (_event, params: { prompt: string; provider: string }) => {
      try {
        const result = await imageGenerate(params.prompt, params.provider, keyVault);
        return { success: true, image: result.image };
      } catch (err) {
        return {
          success: false,
          error: err instanceof Error ? err.message : String(err),
        };
      }
    }
  );
}
