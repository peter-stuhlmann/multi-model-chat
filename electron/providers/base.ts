import type { ChatMessage, StreamCallbacks, ProviderConfig, ModelConfig } from './types';

export abstract class BaseProvider {
  constructor(
    public readonly config: ProviderConfig,
    public readonly models: ModelConfig[]
  ) {}

  abstract sendMessage(
    messages: ChatMessage[],
    modelId: string,
    apiKey: string,
    callbacks: StreamCallbacks
  ): Promise<void>;

  abstract abort(): void;
}
