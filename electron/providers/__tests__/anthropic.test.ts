import { describe, it, expect } from 'vitest';
import { AnthropicProvider } from '../anthropic';

describe('AnthropicProvider', () => {
  const provider = new AnthropicProvider(
    { id: 'anthropic', name: 'Anthropic', type: 'anthropic', baseUrl: 'https://api.anthropic.com', apiVersion: '2023-06-01' },
    [{ modelId: 'claude-sonnet-4-6', name: 'Claude Sonnet 4.6' }]
  );

  it('formats messages for Anthropic API (extracts system message)', () => {
    const messages = [
      { role: 'system' as const, content: 'You are helpful.' },
      { role: 'user' as const, content: 'Hello' },
    ];
    const body = provider.buildRequestBody(messages, 'claude-sonnet-4-6');
    expect(body.model).toBe('claude-sonnet-4-6');
    expect(body.system).toBe('You are helpful.');
    expect(body.messages).toEqual([{ role: 'user', content: 'Hello' }]);
    expect(body.stream).toBe(true);
  });

  it('builds correct headers with anthropic-version', () => {
    const headers = provider.buildHeaders('sk-ant-test');
    expect(headers['x-api-key']).toBe('sk-ant-test');
    expect(headers['anthropic-version']).toBe('2023-06-01');
  });

  it('builds correct URL', () => {
    const url = provider.buildUrl();
    expect(url).toBe('https://api.anthropic.com/v1/messages');
  });
});
