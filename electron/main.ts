import { app, BrowserWindow } from 'electron';
import path from 'path';
import { createSplashWindow, updateSplashProgress, closeSplashWindow } from './splash';
import { registerChatHandlers } from './ipc/chatHandlers';
import { registerProviderHandlers } from './ipc/providerHandlers';
import { registerAuthHandlers } from './ipc/authHandlers';
import { registerSettingsHandlers } from './ipc/settingsHandlers';
import { registerTokenHandlers } from './ipc/tokenHandlers';

let mainWindow: BrowserWindow | null = null;

async function createWindow() {
  // Show splash
  createSplashWindow();
  updateSplashProgress(10, 'Initialisiere...');

  // Init database
  updateSplashProgress(30, 'Datenbank initialisieren...');
  // const db = initDatabase();
  const db = null; // Placeholder until database module is wired

  // Register IPC handlers
  updateSplashProgress(60, 'Anbieter laden...');
  registerChatHandlers(db);
  registerProviderHandlers(db);
  registerAuthHandlers(db);
  registerSettingsHandlers(db);
  registerTokenHandlers(db);

  updateSplashProgress(80, 'Einstellungen laden...');

  // Create main window
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 280,
    minHeight: 400,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  if (process.env.VITE_DEV_SERVER_URL) {
    await mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else {
    await mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  updateSplashProgress(100, 'Bereit!');

  setTimeout(() => {
    closeSplashWindow();
    mainWindow?.show();
  }, 500);
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
