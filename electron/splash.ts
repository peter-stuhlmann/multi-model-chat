import { BrowserWindow } from 'electron';
import path from 'path';

let splashWindow: BrowserWindow | null = null;

export function createSplashWindow(): BrowserWindow {
  splashWindow = new BrowserWindow({
    width: 400,
    height: 300,
    frame: false,
    transparent: true,
    resizable: false,
    center: true,
    alwaysOnTop: true,
    skipTaskbar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  if (process.env.VITE_DEV_SERVER_URL) {
    splashWindow.loadFile(path.join(__dirname, '../splash/index.html'));
  } else {
    splashWindow.loadFile(path.join(__dirname, '../splash/index.html'));
  }

  return splashWindow;
}

export function updateSplashProgress(percent: number, status: string): void {
  if (splashWindow && !splashWindow.isDestroyed()) {
    splashWindow.webContents.executeJavaScript(
      `document.getElementById('progress').style.width = '${percent}%';
       document.getElementById('status').textContent = '${status}';`
    );
  }
}

export function closeSplashWindow(): void {
  if (splashWindow && !splashWindow.isDestroyed()) {
    splashWindow.close();
    splashWindow = null;
  }
}
