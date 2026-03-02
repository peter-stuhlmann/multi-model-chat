import { BaseProvider } from './base';
import type { ChatMessage, StreamCallbacks, ProviderConfig, ModelConfig, TokenUsage } from './types';

export class AnthropicProvider extends BaseProvider {
  private abortController: AbortController | null = null;

  constructor(config: ProviderConfig, models: ModelConfig[]) {
    super(config, models);
  }

  buildRequestBody(messages: ChatMessage[], modelId: string): Record<string, unknown> {
    const systemMessage = messages.find((m) => m.role === 'system');
    const nonSystemMessages = messages
      .filter((m) => m.role !== 'system')
      .map((m) => {
        if (m.attachments?.length) {
          // Use content array format for messages with images (Anthropic vision)
          const content: unknown[] = m.attachments.map((a) => {
            // Strip "data:<mime>;base64," prefix to get raw base64
            const base64 = a.dataUrl.replace(/^data:[^;]+;base64,/, '');
            return {
              type: 'image',
              source: { type: 'base64', media_type: a.mimeType, data: base64 },
            };
          });
          if (m.content) {
            content.push({ type: 'text', text: m.content });
          }
          return { role: m.role, content };
        }
        return { role: m.role, content: m.content };
      });

    const body: Record<string, unknown> = {
      model: modelId,
      messages: nonSystemMessages,
      max_tokens: 4096,
      stream: true,
    };

    if (systemMessage) {
      body.system = systemMessage.content;
    }

    return body;
  }

  buildHeaders(apiKey: string): Record<string, string> {
    return {
      'x-api-key': apiKey,
      'anthropic-version': this.config.apiVersion || '2023-06-01',
      'Content-Type': 'application/json',
    };
  }

  buildUrl(): string {
    return `${this.config.baseUrl.replace(/\/+$/, '')}/v1/messages`;
  }

  async sendMessage(
    messages: ChatMessage[],
    modelId: string,
    apiKey: string,
    callbacks: StreamCallbacks
  ): Promise<void> {
    this.abortController = new AbortController();
    const timeout = setTimeout(() => this.abortController?.abort(), 30_000);
    let fullText = '';
    const usage: TokenUsage = { inputTokens: 0, outputTokens: 0 };

    try {
      const response = await fetch(this.buildUrl(), {
        method: 'POST',
        headers: this.buildHeaders(apiKey),
        body: JSON.stringify(this.buildRequestBody(messages, modelId)),
        signal: this.abortController.signal,
      });
      clearTimeout(timeout);

      if (!response.ok) {
        throw new Error(`Anthropic API error: ${response.status} ${response.statusText}`);
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error('No response body');
      }

      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed || !trimmed.startsWith('data: ')) continue;

          const data = trimmed.slice(6);

          try {
            const parsed = JSON.parse(data);

            // Handle different Anthropic SSE event types
            if (parsed.type === 'message_start' && parsed.message?.usage) {
              usage.inputTokens = parsed.message.usage.input_tokens || 0;
            }

            if (parsed.type === 'content_block_delta') {
              const delta = parsed.delta?.text;
              if (delta) {
                fullText += delta;
                callbacks.onChunk(delta);
              }
            }

            if (parsed.type === 'message_delta' && parsed.usage) {
              usage.outputTokens = parsed.usage.output_tokens || 0;
            }
          } catch {
            // Skip malformed JSON lines
          }
        }
      }

      callbacks.onEnd(fullText, usage);
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        callbacks.onEnd(fullText, usage);
      } else {
        callbacks.onError(error instanceof Error ? error : new Error(String(error)));
      }
    } finally {
      this.abortController = null;
    }
  }

  abort(): void {
    this.abortController?.abort();
  }
}
