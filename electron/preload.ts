import { contextBridge, ipcRenderer } from 'electron';
import { IPC_CHANNELS } from './ipc/channels';

contextBridge.exposeInMainWorld('electronAPI', {
  platform: process.platform,

  // Chat
  chatCreate: (providerId: string, modelId: string, title?: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.CHAT_CREATE, providerId, modelId, title),
  chatList: () =>
    ipcRenderer.invoke(IPC_CHANNELS.CHAT_LIST),
  chatGet: (id: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.CHAT_GET, id),
  chatDelete: (id: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.CHAT_DELETE, id),
  chatUpdateTitle: (id: string, title: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.CHAT_UPDATE_TITLE, id, title),
  chatSearch: (query: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.CHAT_SEARCH, query),
  chatExport: (request: unknown) =>
    ipcRenderer.invoke(IPC_CHANNELS.CHAT_EXPORT, request),

  // Messages
  messageSend: (chatId: string, content: string, attachmentPaths?: string[]) =>
    ipcRenderer.invoke(IPC_CHANNELS.MESSAGE_SEND, chatId, content, attachmentPaths),
  messageList: (chatId: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.MESSAGE_LIST, chatId),
  messageStream: (providerId: string, modelId: string, messages: unknown[]) =>
    ipcRenderer.invoke(IPC_CHANNELS.MESSAGE_STREAM, providerId, modelId, messages),
  messageStreamAbort: () =>
    ipcRenderer.invoke(IPC_CHANNELS.MESSAGE_STREAM_ABORT),
  onStreamChunk: (callback: (chunk: string) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, chunk: string) => callback(chunk);
    ipcRenderer.on(IPC_CHANNELS.MESSAGE_STREAM_CHUNK, handler);
    return () => {
      ipcRenderer.removeListener(IPC_CHANNELS.MESSAGE_STREAM_CHUNK, handler);
    };
  },
  onStreamEnd: (callback: (message: unknown) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, message: unknown) => callback(message);
    ipcRenderer.on(IPC_CHANNELS.MESSAGE_STREAM_END, handler);
    return () => {
      ipcRenderer.removeListener(IPC_CHANNELS.MESSAGE_STREAM_END, handler);
    };
  },
  onStreamError: (callback: (error: string) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, error: string) => callback(error);
    ipcRenderer.on(IPC_CHANNELS.MESSAGE_STREAM_ERROR, handler);
    return () => {
      ipcRenderer.removeListener(IPC_CHANNELS.MESSAGE_STREAM_ERROR, handler);
    };
  },

  // Providers
  providerList: () =>
    ipcRenderer.invoke(IPC_CHANNELS.PROVIDER_LIST),
  providerSaveKey: (providerId: string, key: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.PROVIDER_SAVE_KEY, providerId, key),
  providerDeleteKey: (providerId: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.PROVIDER_DELETE_KEY, providerId),
  providerHasKey: (providerId: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.PROVIDER_HAS_KEY, providerId),
  providerAddCustom: (provider: unknown) =>
    ipcRenderer.invoke(IPC_CHANNELS.PROVIDER_ADD_CUSTOM, provider),
  providerRemove: (providerId: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.PROVIDER_REMOVE, providerId),
  providerHealthCheck: (providerId: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.PROVIDER_HEALTH_CHECK, providerId),

  // Models
  modelListByProvider: (providerId: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.MODEL_LIST_BY_PROVIDER, providerId),

  // Auth
  authSetPin: (pin: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.AUTH_SET_PIN, pin),
  authSetPassword: (password: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.AUTH_SET_PASSWORD, password),
  authVerify: (credential: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.AUTH_VERIFY, credential),
  authHasCredentials: () =>
    ipcRenderer.invoke(IPC_CHANNELS.AUTH_HAS_CREDENTIALS),
  authClear: () =>
    ipcRenderer.invoke(IPC_CHANNELS.AUTH_CLEAR),
  authBiometricAvailable: () =>
    ipcRenderer.invoke(IPC_CHANNELS.AUTH_BIOMETRIC_AVAILABLE),
  authBiometricVerify: () =>
    ipcRenderer.invoke(IPC_CHANNELS.AUTH_BIOMETRIC_VERIFY),

  // Tokens
  tokenUsageGet: (params: unknown) =>
    ipcRenderer.invoke(IPC_CHANNELS.TOKEN_USAGE_GET, params),
  tokenBudgetGet: (providerId: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.TOKEN_BUDGET_GET, providerId),
  tokenBudgetSet: (providerId: string, limit: number, warning?: number) =>
    ipcRenderer.invoke(IPC_CHANNELS.TOKEN_BUDGET_SET, providerId, limit, warning),
  tokenExportCsv: () =>
    ipcRenderer.invoke(IPC_CHANNELS.TOKEN_EXPORT_CSV),

  // Settings
  settingsGet: (key: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.SETTINGS_GET, key),
  settingsSet: (key: string, value: unknown) =>
    ipcRenderer.invoke(IPC_CHANNELS.SETTINGS_SET, key, value),

  // Files
  fileSaveAttachment: (filePath: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.FILE_SAVE_ATTACHMENT, filePath),
  fileGetAttachment: (id: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.FILE_GET_ATTACHMENT, id),
  fileParseDocument: (dataUrl: string, mimeType: string, filename: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.FILE_PARSE_DOCUMENT, dataUrl, mimeType, filename),

  // Window controls
  windowMinimize: () => ipcRenderer.send(IPC_CHANNELS.WINDOW_MINIMIZE),
  windowMaximize: () => ipcRenderer.send(IPC_CHANNELS.WINDOW_MAXIMIZE),
  windowClose: () => ipcRenderer.send(IPC_CHANNELS.WINDOW_CLOSE),
  windowDevTools: () => ipcRenderer.send(IPC_CHANNELS.WINDOW_DEV_TOOLS),
  windowZoomIn: () => ipcRenderer.send(IPC_CHANNELS.WINDOW_ZOOM_IN),
  windowZoomOut: () => ipcRenderer.send(IPC_CHANNELS.WINDOW_ZOOM_OUT),
  windowZoomReset: () => ipcRenderer.send(IPC_CHANNELS.WINDOW_ZOOM_RESET),
  windowFullscreen: () => ipcRenderer.send(IPC_CHANNELS.WINDOW_FULLSCREEN),

  // Shell
  openExternal: (url: string) => ipcRenderer.send(IPC_CHANNELS.SHELL_OPEN_EXTERNAL, url),

  // TTS
  ttsSpeak: (params: { text: string; provider: string; gender: string }) =>
    ipcRenderer.invoke(IPC_CHANNELS.TTS_SPEAK, params),
  ttsStop: () =>
    ipcRenderer.invoke(IPC_CHANNELS.TTS_STOP),
  ttsExport: (params: { text: string; provider: string; gender: string }) =>
    ipcRenderer.invoke(IPC_CHANNELS.TTS_EXPORT, params),

  // Image Generation
  imageGenerate: (params: { prompt: string; provider: string }) =>
    ipcRenderer.invoke(IPC_CHANNELS.IMAGE_GENERATE, params),

  // App
  appGetVersion: () =>
    ipcRenderer.invoke(IPC_CHANNELS.APP_GET_VERSION),

  // Update
  updateCheck: () =>
    ipcRenderer.invoke(IPC_CHANNELS.UPDATE_CHECK),
  updateDownload: () =>
    ipcRenderer.invoke(IPC_CHANNELS.UPDATE_DOWNLOAD),
  updateInstall: () =>
    ipcRenderer.invoke(IPC_CHANNELS.UPDATE_INSTALL),
  onUpdateStatus: (callback: (status: unknown) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, status: unknown) => callback(status);
    ipcRenderer.on(IPC_CHANNELS.UPDATE_STATUS, handler);
    return () => {
      ipcRenderer.removeListener(IPC_CHANNELS.UPDATE_STATUS, handler);
    };
  },

  // Data Import/Export (Bulk)
  dataExportBulk: (request: unknown) =>
    ipcRenderer.invoke(IPC_CHANNELS.DATA_EXPORT_BULK, request),
  dataImportOpen: () =>
    ipcRenderer.invoke(IPC_CHANNELS.DATA_IMPORT_OPEN),
});
