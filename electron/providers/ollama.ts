import { BaseProvider } from './base';
import type { ChatMessage, StreamCallbacks, ProviderConfig, ModelConfig, TokenUsage } from './types';

export class OllamaProvider extends BaseProvider {
  private abortController: AbortController | null = null;

  constructor(config: ProviderConfig, models: ModelConfig[]) {
    super(config, models);
  }

  buildRequestBody(messages: ChatMessage[], modelId: string): Record<string, unknown> {
    return {
      model: modelId,
      messages: messages.map((m) => ({
        role: m.role,
        content: m.content,
        ...(m.attachments?.length
          ? {
              images: m.attachments
                .filter((a) => a.mimeType.startsWith('image/'))
                .map((a) => a.dataUrl.replace(/^data:[^;]+;base64,/, '')),
            }
          : {}),
      })),
      stream: true,
    };
  }

  buildHeaders(): Record<string, string> {
    return {
      'Content-Type': 'application/json',
    };
  }

  buildUrl(): string {
    return `${this.config.baseUrl.replace(/\/+$/, '')}/chat`;
  }

  async sendMessage(
    messages: ChatMessage[],
    modelId: string,
    _apiKey: string,
    callbacks: StreamCallbacks
  ): Promise<void> {
    this.abortController = new AbortController();
    const timeout = setTimeout(() => this.abortController?.abort(), 30_000);
    let fullText = '';
    const usage: TokenUsage = { inputTokens: 0, outputTokens: 0 };

    try {
      const response = await fetch(this.buildUrl(), {
        method: 'POST',
        headers: this.buildHeaders(),
        body: JSON.stringify(this.buildRequestBody(messages, modelId)),
        signal: this.abortController.signal,
      });
      clearTimeout(timeout);

      if (!response.ok) {
        throw new Error(`Ollama API error: ${response.status} ${response.statusText}`);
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
          if (!trimmed) continue;

          try {
            const parsed = JSON.parse(trimmed);

            // Ollama streams JSON objects, one per line
            if (parsed.message?.content) {
              fullText += parsed.message.content;
              callbacks.onChunk(parsed.message.content);
            }

            // Final message has done: true with usage stats
            if (parsed.done) {
              if (parsed.prompt_eval_count) {
                usage.inputTokens = parsed.prompt_eval_count;
              }
              if (parsed.eval_count) {
                usage.outputTokens = parsed.eval_count;
              }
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
