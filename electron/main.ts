import { app, BrowserWindow, ipcMain, session, shell } from 'electron';
import path from 'path';
import { createSplashWindow, updateSplashProgress, closeSplashWindow } from './splash';
import { registerChatHandlers } from './ipc/chatHandlers';
import { registerProviderHandlers } from './ipc/providerHandlers';
import { registerAuthHandlers } from './ipc/authHandlers';
import { registerSettingsHandlers } from './ipc/settingsHandlers';
import { registerTokenHandlers } from './ipc/tokenHandlers';
import { registerExportHandlers } from './ipc/exportHandlers';
import { registerTtsHandlers } from './ipc/ttsHandlers';
import { registerImageHandlers } from './ipc/imageHandlers';
import { registerDataHandlers } from './ipc/dataHandlers';
import { registerUpdateHandlers } from './ipc/updateHandlers';
import { initAutoUpdater } from './services/updateService';
import { IPC_CHANNELS } from './ipc/channels';
import { ProviderRegistry } from './providers/registry';
import { KeyVault } from './keyVault';
import { CustomProviderStore } from './customProviderStore';

let mainWindow: BrowserWindow | null = null;

async function createWindow() {
  // Show splash
  createSplashWindow();
  updateSplashProgress(10, 'Initialisiere...');

  // Init database
  updateSplashProgress(30, 'Datenbank initialisieren...');
  // const db = initDatabase();
  const db = null; // Placeholder until database module is wired

  // Init provider registry and key vault
  updateSplashProgress(50, 'Anbieter laden...');
  const registry = new ProviderRegistry();
  const keyVault = new KeyVault();
  const customProviderStore = new CustomProviderStore();

  // Restore persisted custom providers
  for (const { config, models } of customProviderStore.load()) {
    try {
      registry.addCustomProvider(config, models);
    } catch {
      // Skip invalid entries
    }
  }

  // Register IPC handlers
  updateSplashProgress(60, 'IPC-Handler registrieren...');
  registerChatHandlers(db);
  registerProviderHandlers(db, registry, keyVault, customProviderStore);
  registerAuthHandlers(db);
  registerSettingsHandlers(db);
  registerTokenHandlers(db);
  registerExportHandlers();
  registerTtsHandlers(keyVault);
  registerImageHandlers(keyVault);
  registerDataHandlers();
  registerUpdateHandlers();

  updateSplashProgress(80, 'Einstellungen laden...');

  // Create main window
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 280,
    minHeight: 400,
    show: false,
    frame: false,
    titleBarStyle: 'hidden',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  // Window control handlers
  ipcMain.on(IPC_CHANNELS.WINDOW_MINIMIZE, () => mainWindow?.minimize());
  ipcMain.on(IPC_CHANNELS.WINDOW_MAXIMIZE, () => {
    if (mainWindow?.isMaximized()) {
      mainWindow.unmaximize();
    } else {
      mainWindow?.maximize();
    }
  });
  ipcMain.on(IPC_CHANNELS.WINDOW_CLOSE, () => mainWindow?.close());
  ipcMain.on(IPC_CHANNELS.WINDOW_DEV_TOOLS, () => mainWindow?.webContents.toggleDevTools());
  ipcMain.on(IPC_CHANNELS.WINDOW_ZOOM_IN, () => {
    const wc = mainWindow?.webContents;
    if (wc) wc.setZoomLevel(wc.getZoomLevel() + 0.5);
  });
  ipcMain.on(IPC_CHANNELS.WINDOW_ZOOM_OUT, () => {
    const wc = mainWindow?.webContents;
    if (wc) wc.setZoomLevel(wc.getZoomLevel() - 0.5);
  });
  ipcMain.on(IPC_CHANNELS.WINDOW_ZOOM_RESET, () => {
    mainWindow?.webContents.setZoomLevel(0);
  });
  ipcMain.on(IPC_CHANNELS.WINDOW_FULLSCREEN, () => {
    mainWindow?.setFullScreen(!mainWindow.isFullScreen());
  });

  // Shell
  ipcMain.on(IPC_CHANNELS.SHELL_OPEN_EXTERNAL, (_e, url: string) => {
    if (typeof url === 'string' && /^https?:\/\//.test(url)) {
      shell.openExternal(url);
    }
  });

  // Grant microphone permission for Web Speech API
  session.defaultSession.setPermissionRequestHandler((_wc, permission, callback) => {
    callback(permission === 'media');
  });
  session.defaultSession.setPermissionCheckHandler((_wc, permission) => {
    return permission === 'media';
  });

  // Content Security Policy
  const isDev = !!process.env.VITE_DEV_SERVER_URL;
  session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
    const csp = isDev
      ? [
          "default-src 'self'",
          "script-src 'self' 'unsafe-inline'",
          "style-src 'self' 'unsafe-inline'",
          "img-src 'self' data: blob: https:",
          "media-src 'self' blob:",
          "connect-src 'self' ws://localhost:* http://localhost:* https://*.openai.com https://*.anthropic.com https://*.googleapis.com https://*.groq.com https://*.mistral.ai https://*.deepseek.com https://*.x.ai",
          "font-src 'self' data:",
          "worker-src 'self' blob:",
        ].join('; ')
      : [
          "default-src 'self'",
          "script-src 'self'",
          "style-src 'self' 'unsafe-inline'",
          "img-src 'self' data: blob: https:",
          "media-src 'self' blob:",
          "connect-src 'self' https://*.openai.com https://*.anthropic.com https://*.googleapis.com https://*.groq.com https://*.mistral.ai https://*.deepseek.com https://*.x.ai https://dns.google",
          "font-src 'self' data:",
          "worker-src 'self' blob:",
        ].join('; ');

    callback({
      responseHeaders: {
        ...details.responseHeaders,
        'Content-Security-Policy': [csp],
      },
    });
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
    if (mainWindow) initAutoUpdater(mainWindow);
  }, 500);
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
