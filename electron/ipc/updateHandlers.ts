import { ipcMain } from 'electron';
import { IPC_CHANNELS } from './channels';
import { checkForUpdates, downloadUpdate, installUpdate } from '../services/updateService';

export function registerUpdateHandlers(): void {
  ipcMain.handle(IPC_CHANNELS.UPDATE_CHECK, async () => {
    checkForUpdates();
    return { success: true };
  });

  ipcMain.handle(IPC_CHANNELS.UPDATE_DOWNLOAD, async () => {
    downloadUpdate();
    return { success: true };
  });

  ipcMain.handle(IPC_CHANNELS.UPDATE_INSTALL, async () => {
    installUpdate();
    return { success: true };
  });
}
