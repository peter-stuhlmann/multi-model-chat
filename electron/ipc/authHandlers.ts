import { ipcMain, systemPreferences } from 'electron';
import { IPC_CHANNELS } from './channels';

export function registerAuthHandlers(db: unknown) {
  ipcMain.handle(IPC_CHANNELS.AUTH_SET_PIN, async (_event, pin: string) => {
    // TODO: Hash PIN with bcrypt and store in DB
    return { success: true };
  });

  ipcMain.handle(IPC_CHANNELS.AUTH_SET_PASSWORD, async (_event, password: string) => {
    // TODO: Hash password with bcrypt and store in DB
    return { success: true };
  });

  ipcMain.handle(IPC_CHANNELS.AUTH_VERIFY, async (_event, credential: string) => {
    // TODO: Compare credential against stored hash
    return { success: true };
  });

  ipcMain.handle(IPC_CHANNELS.AUTH_HAS_CREDENTIALS, async () => {
    // TODO: Check if any auth credentials are stored
    return false;
  });

  ipcMain.handle(IPC_CHANNELS.AUTH_CLEAR, async () => {
    // TODO: Remove stored credentials from DB
    return { success: true };
  });

  ipcMain.handle(IPC_CHANNELS.AUTH_BIOMETRIC_AVAILABLE, async () => {
    // Check if system supports biometric auth
    try {
      if (process.platform === 'darwin') {
        return systemPreferences.canPromptTouchID();
      }
      // Windows Hello support would require native module
      return false;
    } catch {
      return false;
    }
  });

  ipcMain.handle(IPC_CHANNELS.AUTH_BIOMETRIC_VERIFY, async () => {
    // TODO: Trigger biometric verification
    try {
      if (process.platform === 'darwin') {
        await systemPreferences.promptTouchID('Authenticate to unlock Chat-Electron');
        return { success: true };
      }
      return { success: false, error: 'Biometric not supported on this platform' };
    } catch {
      return { success: false, error: 'Biometric authentication failed' };
    }
  });
}
