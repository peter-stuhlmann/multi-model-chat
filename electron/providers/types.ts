export interface StreamCallbacks {
  onChunk: (text: string) => void;
  onEnd: (fullText: string, usage: TokenUsage) => void;
  onError: (error: Error) => void;
}

export interface TokenUsage {
  inputTokens: number;
  outputTokens: number;
}

export interface ChatMessageAttachment {
  mimeType: string;
  dataUrl: string; // e.g. "data:image/png;base64,iVBOR..."
  filename?: string;
}

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
  attachments?: ChatMessageAttachment[];
}

export interface ProviderConfig {
  id: string;
  name: string;
  type: 'openai' | 'anthropic' | 'google' | 'groq' | 'ollama' | 'elevenlabs' | 'custom';
  baseUrl: string;
  apiVersion?: string;
  healthCheckUrl?: string;
  requiresApiKey?: boolean;
}

export interface HealthCheckResult {
  providerId: string;
  reachable: boolean;
  keyValid: boolean | null;
  latencyMs: number | null;
  error?: string;
  checkedAt: number;
}

export interface ModelConfig {
  modelId: string;
  name: string;
  contextWindow?: number;
  priceInput?: number;
  priceOutput?: number;
  supportsImageGen?: boolean;
}
