export type UpdateStatus =
  | { status: 'checking' }
  | { status: 'available'; version: string }
  | { status: 'not-available' }
  | { status: 'downloading'; percent: number }
  | { status: 'downloaded'; version: string }
  | { status: 'error'; message: string };

export interface ElectronAPI {
  platform: string;

  // Chat
  chatCreate: (providerId: string, modelId: string, title?: string) => Promise<ChatData>;
  chatList: () => Promise<ChatData[]>;
  chatGet: (id: string) => Promise<ChatData | null>;
  chatDelete: (id: string) => Promise<void>;
  chatUpdateTitle: (id: string, title: string) => Promise<void>;
  chatSearch: (query: string) => Promise<SearchResult[]>;
  chatExport: (request: {
    chat: { id: string; title: string | null };
    messages: Array<{
      role: 'user' | 'assistant' | 'system';
      content: string;
      createdAt: number;
      modelId?: string;
      tokensInput: number;
      tokensOutput: number;
      cost: number;
    }>;
    format: 'pdf' | 'csv' | 'json' | 'txt';
  }) => Promise<{ success: boolean; filePath?: string; canceled?: boolean }>;

  // Messages
  messageSend: (chatId: string, content: string, attachmentPaths?: string[]) => Promise<void>;
  messageList: (chatId: string) => Promise<MessageData[]>;
  messageStream: (providerId: string, modelId: string, messages: ChatMessageData[]) => Promise<{ started: boolean }>;
  messageStreamAbort: () => Promise<{ aborted: boolean }>;
  onStreamChunk: (callback: (chunk: string) => void) => () => void;
  onStreamEnd: (callback: (data: StreamEndData) => void) => () => void;
  onStreamError: (callback: (error: string) => void) => () => void;

  // Providers
  providerList: () => Promise<ProviderData[]>;
  providerSaveKey: (providerId: string, key: string) => Promise<void>;
  providerDeleteKey: (providerId: string) => Promise<void>;
  providerHasKey: (providerId: string) => Promise<boolean>;
  providerAddCustom: (provider: CustomProviderInput) => Promise<ProviderData>;
  providerRemove: (providerId: string) => Promise<void>;
  providerHealthCheck: (providerId: string) => Promise<HealthCheckResult>;

  // Models
  modelListByProvider: (providerId: string) => Promise<ModelData[]>;

  // Auth
  authSetPin: (pin: string) => Promise<void>;
  authSetPassword: (password: string) => Promise<void>;
  authVerify: (credential: string) => Promise<boolean>;
  authHasCredentials: () => Promise<boolean>;
  authClear: () => Promise<void>;
  authBiometricAvailable: () => Promise<boolean>;
  authBiometricVerify: () => Promise<boolean>;

  // Tokens
  tokenUsageGet: (params: TokenUsageParams) => Promise<TokenUsageData[]>;
  tokenBudgetGet: (providerId: string) => Promise<BudgetData | null>;
  tokenBudgetSet: (providerId: string, limit: number, warning?: number) => Promise<void>;
  tokenExportCsv: () => Promise<string>;

  // Settings
  settingsGet: (key: string) => Promise<unknown>;
  settingsSet: (key: string, value: unknown) => Promise<void>;

  // Files
  fileSaveAttachment: (filePath: string) => Promise<AttachmentData>;
  fileGetAttachment: (id: string) => Promise<string>;
  fileParseDocument: (dataUrl: string, mimeType: string, filename: string) => Promise<ParseDocumentResult>;

  // Window controls
  windowMinimize: () => void;
  windowMaximize: () => void;
  windowClose: () => void;
  windowDevTools: () => void;
  windowZoomIn: () => void;
  windowZoomOut: () => void;
  windowZoomReset: () => void;
  windowFullscreen: () => void;

  // Shell
  openExternal: (url: string) => void;

  // TTS
  ttsSpeak: (params: { text: string; provider: string; gender: string }) =>
    Promise<{ audio: string }>;
  ttsStop: () => Promise<{ stopped: boolean }>;
  ttsExport: (params: { text: string; provider: string; gender: string }) =>
    Promise<{ success: boolean; filePath?: string; canceled?: boolean; error?: string }>;

  // Image Generation
  imageGenerate: (params: { prompt: string; provider: string }) =>
    Promise<{ success: boolean; image?: string; error?: string }>;

  // App
  appGetVersion: () => Promise<string>;

  // Update
  updateCheck: () => Promise<{ success: boolean }>;
  updateDownload: () => Promise<{ success: boolean }>;
  updateInstall: () => Promise<{ success: boolean }>;
  onUpdateStatus: (callback: (status: UpdateStatus) => void) => () => void;

  // Data Import/Export (Bulk)
  dataExportBulk: (request: {
    chats: Array<{
      chat: { id: string; title: string | null };
      messages: Array<{
        role: string;
        content: string;
        createdAt: number;
        modelId?: string;
        tokensInput: number;
        tokensOutput: number;
        cost: number;
      }>;
    }>;
  }) => Promise<{ success: boolean; filePath?: string; canceled?: boolean; error?: string; count?: number }>;

  dataImportOpen: () => Promise<{
    success: boolean;
    canceled?: boolean;
    chats: Array<{
      chat: { id: string; title: string; exportedAt: string };
      messages: Array<{
        role: string;
        content: string;
        createdAt: string | number;
        modelId?: string;
        tokensInput: number;
        tokensOutput: number;
        cost: number;
      }>;
    }>;
    errors: string[];
  }>;
}

export interface ChatData {
  id: string;
  title: string | null;
  providerId: string | null;
  modelId: string | null;
  createdAt: number;
  updatedAt: number;
}

export interface MessageData {
  id: string;
  chatId: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  tokensInput: number;
  tokensOutput: number;
  cost: number;
  createdAt: number;
  attachments?: AttachmentData[];
}

export interface ProviderData {
  id: string;
  name: string;
  type: 'openai' | 'anthropic' | 'google' | 'groq' | 'ollama' | 'custom';
  baseUrl: string;
  apiVersion?: string;
  isActive: boolean;
  hasKey: boolean;
}

export interface ModelData {
  id: string;
  providerId: string;
  name: string;
  modelId: string;
  contextWindow?: number;
  priceInput?: number;
  priceOutput?: number;
  supportsImageGen?: boolean;
  capabilities?: { vision?: boolean; streaming?: boolean };
}

export interface CustomProviderInput {
  name: string;
  baseUrl: string;
  apiVersion?: string;
  models: Omit<ModelData, 'id' | 'providerId'>[];
}

export interface SearchResult {
  chatId: string;
  chatTitle: string;
  messageId: string;
  content: string;
  highlight: string;
}

export interface TokenUsageParams {
  providerId?: string;
  modelId?: string;
  startDate?: string;
  endDate?: string;
}

export interface TokenUsageData {
  providerId: string;
  modelId: string;
  date: string;
  tokensInput: number;
  tokensOutput: number;
  cost: number;
}

export interface BudgetData {
  providerId: string;
  monthlyLimit: number;
  warningThreshold: number;
  currentUsage: number;
}

export interface AttachmentData {
  id: string;
  filename: string;
  mimeType: string;
  size: number;
  path: string;
}

export interface ChatMessageData {
  role: 'user' | 'assistant' | 'system';
  content: string;
  attachments?: { mimeType: string; dataUrl: string; filename?: string }[];
}

export interface StreamEndData {
  fullText: string;
  usage: { inputTokens: number; outputTokens: number };
}

export interface ParseDocumentResult {
  success: boolean;
  text?: string;
  pageCount?: number;
  wordCount?: number;
  error?: string;
}

export interface HealthCheckResult {
  providerId: string;
  reachable: boolean;
  keyValid: boolean | null;
  latencyMs: number | null;
  error?: string;
  checkedAt: number;
}

declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}
