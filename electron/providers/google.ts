import { BaseProvider } from './base';
import type { ChatMessage, StreamCallbacks, ProviderConfig, ModelConfig, TokenUsage } from './types';

export class GoogleProvider extends BaseProvider {
  private abortController: AbortController | null = null;

  constructor(config: ProviderConfig, models: ModelConfig[]) {
    super(config, models);
  }

  buildRequestBody(messages: ChatMessage[], _modelId: string): Record<string, unknown> {
    const systemMessage = messages.find((m) => m.role === 'system');
    const nonSystemMessages = messages.filter((m) => m.role !== 'system');

    const contents = nonSystemMessages.map((m) => {
      const parts: unknown[] = [];
      if (m.attachments?.length) {
        for (const a of m.attachments) {
          // Strip "data:<mime>;base64," prefix to get raw base64
          const base64 = a.dataUrl.replace(/^data:[^;]+;base64,/, '');
          parts.push({ inline_data: { mime_type: a.mimeType, data: base64 } });
        }
      }
      if (m.content) {
        parts.push({ text: m.content });
      }
      return { role: m.role === 'assistant' ? 'model' : 'user', parts };
    });

    const body: Record<string, unknown> = { contents };

    if (systemMessage) {
      body.systemInstruction = { parts: [{ text: systemMessage.content }] };
    }

    return body;
  }

  buildUrl(modelId: string): string {
    return `${this.config.baseUrl.replace(/\/+$/, '')}/models/${modelId}:streamGenerateContent?alt=sse`;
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
      const response = await fetch(this.buildUrl(modelId), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify(this.buildRequestBody(messages, modelId)),
        signal: this.abortController.signal,
      });
      clearTimeout(timeout);

      if (!response.ok) {
        throw new Error(`Google API error: ${response.status} ${response.statusText}`);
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

            // Extract text from Gemini response format
            const text = parsed.candidates?.[0]?.content?.parts?.[0]?.text;
            if (text) {
              fullText += text;
              callbacks.onChunk(text);
            }

            // Extract usage metadata
            if (parsed.usageMetadata) {
              usage.inputTokens = parsed.usageMetadata.promptTokenCount || 0;
              usage.outputTokens = parsed.usageMetadata.candidatesTokenCount || 0;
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
