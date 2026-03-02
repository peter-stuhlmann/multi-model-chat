import { ipcMain, systemPreferences } from 'electron';
import { IPC_CHANNELS } from './channels';

export function registerAuthHandlers(db: unknown) {
  ipcMain.handle(IPC_CHANNELS.AUTH_SET_PIN, async (_event, _pin: string) => {
    // Not yet implemented — fail-secure
    return { success: false, error: 'PIN authentication not yet implemented' };
  });

  ipcMain.handle(IPC_CHANNELS.AUTH_SET_PASSWORD, async (_event, _password: string) => {
    // Not yet implemented — fail-secure
    return { success: false, error: 'Password authentication not yet implemented' };
  });

  ipcMain.handle(IPC_CHANNELS.AUTH_VERIFY, async (_event, _credential: string) => {
    // Not yet implemented — fail-secure (deny by default)
    return { success: false, error: 'Authentication not yet implemented' };
  });

  ipcMain.handle(IPC_CHANNELS.AUTH_HAS_CREDENTIALS, async () => {
    // No credential storage yet — correctly returns false
    return false;
  });

  ipcMain.handle(IPC_CHANNELS.AUTH_CLEAR, async () => {
    // No credential storage yet — nothing to clear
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
