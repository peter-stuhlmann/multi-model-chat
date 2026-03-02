import { BaseProvider } from './base';
import type { ChatMessage, StreamCallbacks, ProviderConfig, ModelConfig, TokenUsage } from './types';

export class OpenAIProvider extends BaseProvider {
  private abortController: AbortController | null = null;

  constructor(config: ProviderConfig, models: ModelConfig[]) {
    super(config, models);
  }

  buildRequestBody(messages: ChatMessage[], modelId: string): Record<string, unknown> {
    return {
      model: modelId,
      messages: messages.map((m) => {
        if (m.attachments?.length) {
          // Use content array format for messages with images (OpenAI vision)
          const content: unknown[] = m.attachments.map((a) => ({
            type: 'image_url',
            image_url: { url: a.dataUrl },
          }));
          if (m.content) {
            content.push({ type: 'text', text: m.content });
          }
          return { role: m.role, content };
        }
        return { role: m.role, content: m.content };
      }),
      stream: true,
      stream_options: { include_usage: true },
    };
  }

  buildHeaders(apiKey: string): Record<string, string> {
    return {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    };
  }

  buildUrl(): string {
    const base = this.config.baseUrl.replace(/\/+$/, '');
    if (base.endsWith('/chat/completions')) return base;
    return `${base}/chat/completions`;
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
      // Uses Electron's net.fetch at runtime
      const response = await fetch(this.buildUrl(), {
        method: 'POST',
        headers: this.buildHeaders(apiKey),
        body: JSON.stringify(this.buildRequestBody(messages, modelId)),
        signal: this.abortController.signal,
      });
      clearTimeout(timeout);

      if (!response.ok) {
        const body = await response.text().catch(() => '');
        let detail = '';
        try {
          const parsed = JSON.parse(body);
          detail = parsed?.error?.message || parsed?.message || body;
        } catch {
          detail = body;
        }
        throw new Error(
          `OpenAI API error: ${response.status} ${response.statusText}${detail ? ` — ${detail}` : ''}`
        );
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
          if (data === '[DONE]') continue;

          try {
            const parsed = JSON.parse(data);
            const delta = parsed.choices?.[0]?.delta?.content;
            if (delta) {
              fullText += delta;
              callbacks.onChunk(delta);
            }

            // Extract usage if present (on final chunk)
            if (parsed.usage) {
              usage.inputTokens = parsed.usage.prompt_tokens || 0;
              usage.outputTokens = parsed.usage.completion_tokens || 0;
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
