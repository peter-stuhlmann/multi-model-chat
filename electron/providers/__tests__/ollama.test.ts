import { describe, it, expect } from 'vitest';
import { OllamaProvider } from '../ollama';

describe('OllamaProvider', () => {
  const provider = new OllamaProvider(
    { id: 'ollama', name: 'Ollama', type: 'ollama', baseUrl: 'http://localhost:11434/api' },
    [{ modelId: 'llama3', name: 'Llama 3' }]
  );

  describe('buildRequestBody', () => {
    it('formats messages for Ollama API', () => {
      const messages = [
        { role: 'system' as const, content: 'You are helpful.' },
        { role: 'user' as const, content: 'Hello' },
      ];
      const body = provider.buildRequestBody(messages, 'llama3');
      expect(body.model).toBe('llama3');
      expect(body.stream).toBe(true);
      expect(body.messages).toEqual([
        { role: 'system', content: 'You are helpful.' },
        { role: 'user', content: 'Hello' },
      ]);
    });

    it('extracts base64 images from attachments', () => {
      const messages = [
        {
          role: 'user' as const,
          content: 'What is this?',
          attachments: [
            {
              id: '1',
              filename: 'photo.png',
              mimeType: 'image/png',
              dataUrl: 'data:image/png;base64,iVBORw0KGgo=',
              size: 100,
            },
          ],
        },
      ];
      const body = provider.buildRequestBody(messages, 'llama3');
      const msg = (body.messages as any[])[0];
      expect(msg.images).toEqual(['iVBORw0KGgo=']);
    });

    it('ignores non-image attachments', () => {
      const messages = [
        {
          role: 'user' as const,
          content: 'Read this',
          attachments: [
            {
              id: '1',
              filename: 'doc.pdf',
              mimeType: 'application/pdf',
              dataUrl: 'data:application/pdf;base64,JVBERi0=',
              size: 200,
            },
          ],
        },
      ];
      const body = provider.buildRequestBody(messages, 'llama3');
      const msg = (body.messages as any[])[0];
      expect(msg.images).toEqual([]);
    });

    it('omits images key when no attachments', () => {
      const messages = [{ role: 'user' as const, content: 'Hello' }];
      const body = provider.buildRequestBody(messages, 'llama3');
      const msg = (body.messages as any[])[0];
      expect(msg.images).toBeUndefined();
    });
  });

  describe('buildHeaders', () => {
    it('returns Content-Type only (no auth)', () => {
      const headers = provider.buildHeaders();
      expect(headers['Content-Type']).toBe('application/json');
      expect(Object.keys(headers)).toHaveLength(1);
    });
  });

  describe('buildUrl', () => {
    it('appends /chat to baseUrl', () => {
      const url = provider.buildUrl();
      expect(url).toBe('http://localhost:11434/api/chat');
    });
  });

  describe('abort', () => {
    it('does not throw when no request is in progress', () => {
      expect(() => provider.abort()).not.toThrow();
    });
  });
});
