import { describe, it, expect } from 'vitest';
import { OpenAIProvider } from '../openai';

describe('OpenAIProvider', () => {
  const provider = new OpenAIProvider(
    { id: 'openai', name: 'OpenAI', type: 'openai', baseUrl: 'https://api.openai.com/v1' },
    [{ modelId: 'gpt-4o', name: 'GPT-4o' }]
  );

  it('formats messages for OpenAI API', () => {
    const messages = [
      { role: 'system' as const, content: 'You are helpful.' },
      { role: 'user' as const, content: 'Hello' },
    ];
    const body = provider.buildRequestBody(messages, 'gpt-4o');
    expect(body.model).toBe('gpt-4o');
    expect(body.messages).toEqual(messages);
    expect(body.stream).toBe(true);
  });

  it('builds correct headers', () => {
    const headers = provider.buildHeaders('sk-test-key');
    expect(headers['Authorization']).toBe('Bearer sk-test-key');
    expect(headers['Content-Type']).toBe('application/json');
  });

  it('builds correct URL', () => {
    const url = provider.buildUrl();
    expect(url).toBe('https://api.openai.com/v1/chat/completions');
  });
});
