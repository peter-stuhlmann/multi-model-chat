import { app, BrowserWindow } from 'electron';
import { autoUpdater } from 'electron-updater';
import type { UpdateInfo } from 'electron-updater';
import { IPC_CHANNELS } from '../ipc/channels';

export type UpdateStatus =
  | { status: 'checking' }
  | { status: 'available'; version: string }
  | { status: 'not-available' }
  | { status: 'downloading'; percent: number }
  | { status: 'downloaded'; version: string }
  | { status: 'error'; message: string };

function sendStatus(win: BrowserWindow | null, payload: UpdateStatus): void {
  if (win && !win.isDestroyed()) {
    win.webContents.send(IPC_CHANNELS.UPDATE_STATUS, payload);
  }
}

export function initAutoUpdater(win: BrowserWindow): void {
  if (!app.isPackaged) return;

  autoUpdater.autoDownload = false;
  autoUpdater.autoInstallOnAppQuit = true;

  autoUpdater.on('checking-for-update', () => {
    sendStatus(win, { status: 'checking' });
  });

  autoUpdater.on('update-available', (info: UpdateInfo) => {
    sendStatus(win, { status: 'available', version: info.version });
  });

  autoUpdater.on('update-not-available', () => {
    sendStatus(win, { status: 'not-available' });
  });

  autoUpdater.on('download-progress', (progress) => {
    sendStatus(win, { status: 'downloading', percent: Math.round(progress.percent) });
  });

  autoUpdater.on('update-downloaded', (info: UpdateInfo) => {
    sendStatus(win, { status: 'downloaded', version: info.version });
  });

  autoUpdater.on('error', (err) => {
    sendStatus(win, { status: 'error', message: err?.message ?? 'Unknown update error' });
  });

  // Check once on startup after a short delay
  setTimeout(() => {
    autoUpdater.checkForUpdates().catch(() => {});
  }, 5000);
}

export function checkForUpdates(): void {
  if (!app.isPackaged) return;
  autoUpdater.checkForUpdates().catch(() => {});
}

export function downloadUpdate(): void {
  if (!app.isPackaged) return;
  autoUpdater.downloadUpdate().catch(() => {});
}

export function installUpdate(): void {
  if (!app.isPackaged) return;
  autoUpdater.quitAndInstall(false, true);
}
