import { ipcMain } from 'electron';
import { IPC_CHANNELS } from './channels';
import { parseDocument } from '../services/documentParser';

// In-memory settings store as placeholder until DB is wired
const settingsCache = new Map<string, unknown>();

export function registerSettingsHandlers(db: unknown) {
  ipcMain.handle(IPC_CHANNELS.SETTINGS_GET, async (_event, key: string) => {
    // TODO: Query settings from DB
    return settingsCache.get(key) ?? null;
  });

  ipcMain.handle(IPC_CHANNELS.SETTINGS_SET, async (_event, key: string, value: unknown) => {
    // TODO: Upsert setting in DB
    settingsCache.set(key, value);
    return { success: true };
  });

  ipcMain.handle(IPC_CHANNELS.FILE_SAVE_ATTACHMENT, async (_event, filePath: string) => {
    // TODO: Copy file to app data directory, return attachment ID
    const id = crypto.randomUUID();
    return { success: true, id, originalPath: filePath };
  });

  ipcMain.handle(IPC_CHANNELS.FILE_GET_ATTACHMENT, async (_event, id: string) => {
    // TODO: Return attachment file path from app data directory
    return null;
  });

  ipcMain.handle(
    IPC_CHANNELS.FILE_PARSE_DOCUMENT,
    async (_event, dataUrl: string, mimeType: string, filename: string) => {
      try {
        const result = await parseDocument(dataUrl, mimeType, filename);
        return { success: true, ...result };
      } catch (error) {
        return {
          success: false,
          error: error instanceof Error ? error.message : String(error),
        };
      }
    }
  );

  ipcMain.handle(IPC_CHANNELS.APP_GET_VERSION, async () => {
    const { app } = require('electron');
    return app.getVersion();
  });

  ipcMain.handle(IPC_CHANNELS.APP_GET_PLATFORM, async () => {
    return process.platform;
  });
}
