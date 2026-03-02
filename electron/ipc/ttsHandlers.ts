import { ipcMain, dialog, BrowserWindow, shell } from 'electron';
import fs from 'fs';
import { IPC_CHANNELS } from './channels';
import { ttsSpeak, ttsStop, ttsAudioFormat } from '../services/ttsService';
import type { KeyVault } from '../keyVault';

export function registerTtsHandlers(keyVault: KeyVault): void {
  ipcMain.handle(
    IPC_CHANNELS.TTS_SPEAK,
    async (_event, params: { text: string; provider: string; gender: string }) => {
      return ttsSpeak(params.text, params.provider, params.gender, keyVault);
    }
  );

  ipcMain.handle(IPC_CHANNELS.TTS_STOP, async () => {
    ttsStop();
    return { stopped: true };
  });

  ipcMain.handle(
    IPC_CHANNELS.TTS_EXPORT,
    async (_event, params: { text: string; provider: string; gender: string }) => {
      try {
        const result = await ttsSpeak(params.text, params.provider, params.gender, keyVault);
        const format = ttsAudioFormat(params.provider);

        const win = BrowserWindow.getFocusedWindow();
        const { canceled, filePath } = await dialog.showSaveDialog(win!, {
          defaultPath: `tts-audio.${format.ext}`,
          filters: [{ name: format.filterName, extensions: [format.ext] }],
        });

        if (canceled || !filePath) {
          return { success: false, canceled: true };
        }

        const base64Data = result.audio.split(',')[1];
        fs.writeFileSync(filePath, Buffer.from(base64Data, 'base64'));
        shell.showItemInFolder(filePath);

        return { success: true, filePath };
      } catch (err) {
        return {
          success: false,
          error: err instanceof Error ? err.message : String(err),
        };
      }
    }
  );
}
