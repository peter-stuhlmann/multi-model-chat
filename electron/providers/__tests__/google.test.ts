import { describe, it, expect } from 'vitest';
import { GoogleProvider } from '../google';

describe('GoogleProvider', () => {
  const provider = new GoogleProvider(
    { id: 'google', name: 'Google', type: 'google', baseUrl: 'https://generativelanguage.googleapis.com/v1beta' },
    [{ modelId: 'gemini-2.0-flash', name: 'Gemini 2.0 Flash' }]
  );

  it('formats messages for Gemini API', () => {
    const messages = [
      { role: 'user' as const, content: 'Hello' },
    ];
    const body = provider.buildRequestBody(messages, 'gemini-2.0-flash');
    expect(body.contents).toEqual([{ role: 'user', parts: [{ text: 'Hello' }] }]);
  });

  it('builds correct URL with model and key', () => {
    const url = provider.buildUrl('gemini-2.0-flash', 'test-key');
    expect(url).toContain('gemini-2.0-flash');
    expect(url).toContain('key=test-key');
    expect(url).toContain('streamGenerateContent');
  });
});
