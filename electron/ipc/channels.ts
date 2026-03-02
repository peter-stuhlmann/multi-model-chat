export const IPC_CHANNELS = {
  // Chat
  CHAT_CREATE: 'chat:create',
  CHAT_LIST: 'chat:list',
  CHAT_GET: 'chat:get',
  CHAT_DELETE: 'chat:delete',
  CHAT_UPDATE_TITLE: 'chat:updateTitle',
  CHAT_SEARCH: 'chat:search',
  CHAT_EXPORT: 'chat:export',

  // Messages
  MESSAGE_SEND: 'message:send',
  MESSAGE_STREAM: 'message:stream',
  MESSAGE_STREAM_CHUNK: 'message:stream:chunk',
  MESSAGE_STREAM_END: 'message:stream:end',
  MESSAGE_STREAM_ERROR: 'message:stream:error',
  MESSAGE_STREAM_ABORT: 'message:stream:abort',
  MESSAGE_LIST: 'message:list',

  // Providers
  PROVIDER_LIST: 'provider:list',
  PROVIDER_GET: 'provider:get',
  PROVIDER_SAVE_KEY: 'provider:saveKey',
  PROVIDER_DELETE_KEY: 'provider:deleteKey',
  PROVIDER_HAS_KEY: 'provider:hasKey',
  PROVIDER_ADD_CUSTOM: 'provider:addCustom',
  PROVIDER_REMOVE: 'provider:remove',
  PROVIDER_HEALTH_CHECK: 'provider:healthCheck',

  // Models
  MODEL_LIST: 'model:list',
  MODEL_LIST_BY_PROVIDER: 'model:listByProvider',

  // Auth
  AUTH_SET_PIN: 'auth:setPin',
  AUTH_SET_PASSWORD: 'auth:setPassword',
  AUTH_VERIFY: 'auth:verify',
  AUTH_HAS_CREDENTIALS: 'auth:hasCredentials',
  AUTH_CLEAR: 'auth:clear',
  AUTH_BIOMETRIC_AVAILABLE: 'auth:biometricAvailable',
  AUTH_BIOMETRIC_VERIFY: 'auth:biometricVerify',

  // Tokens
  TOKEN_USAGE_GET: 'token:usageGet',
  TOKEN_BUDGET_GET: 'token:budgetGet',
  TOKEN_BUDGET_SET: 'token:budgetSet',
  TOKEN_EXPORT_CSV: 'token:exportCsv',

  // Settings
  SETTINGS_GET: 'settings:get',
  SETTINGS_SET: 'settings:set',

  // Files
  FILE_SAVE_ATTACHMENT: 'file:saveAttachment',
  FILE_GET_ATTACHMENT: 'file:getAttachment',
  FILE_PARSE_DOCUMENT: 'file:parseDocument',

  // App
  APP_GET_VERSION: 'app:getVersion',
  APP_GET_PLATFORM: 'app:getPlatform',

  // Window controls
  WINDOW_MINIMIZE: 'window:minimize',
  WINDOW_MAXIMIZE: 'window:maximize',
  WINDOW_CLOSE: 'window:close',
  WINDOW_DEV_TOOLS: 'window:devTools',
  WINDOW_ZOOM_IN: 'window:zoomIn',
  WINDOW_ZOOM_OUT: 'window:zoomOut',
  WINDOW_ZOOM_RESET: 'window:zoomReset',
  WINDOW_FULLSCREEN: 'window:fullscreen',

  // Shell
  SHELL_OPEN_EXTERNAL: 'shell:openExternal',

  // TTS
  TTS_SPEAK: 'tts:speak',
  TTS_STOP: 'tts:stop',
  TTS_EXPORT: 'tts:export',

  // Image Generation
  IMAGE_GENERATE: 'image:generate',

  // Update
  UPDATE_CHECK: 'update:check',
  UPDATE_DOWNLOAD: 'update:download',
  UPDATE_INSTALL: 'update:install',
  UPDATE_STATUS: 'update:status',

  // Data Import/Export (Bulk)
  DATA_EXPORT_BULK: 'data:exportBulk',
  DATA_IMPORT_OPEN: 'data:importOpen',
} as const;

export type IPCChannel = typeof IPC_CHANNELS[keyof typeof IPC_CHANNELS];
