import { describe, it, expect } from 'vitest';
import { buildPdfHtml } from '../exportHandlers';

const baseMsg = {
  role: 'user' as const,
  content: 'Hello world',
  createdAt: 1709312000000,
  tokensInput: 0,
  tokensOutput: 0,
  cost: 0,
};

describe('buildPdfHtml', () => {
  it('returns a full HTML document with DOCTYPE and charset', () => {
    const html = buildPdfHtml('Test Chat', []);
    expect(html).toContain('<!DOCTYPE html>');
    expect(html).toContain('<meta charset="utf-8"');
  });

  it('includes the chat title in the heading', () => {
    const html = buildPdfHtml('My Conversation', []);
    expect(html).toContain('My Conversation');
  });

  it('renders each message with role label and content', () => {
    const html = buildPdfHtml('Chat', [
      { ...baseMsg, role: 'user', content: 'First message' },
      { ...baseMsg, role: 'assistant', content: 'Second message' },
    ]);
    expect(html).toContain('User');
    expect(html).toContain('First message');
    expect(html).toContain('Assistant');
    expect(html).toContain('Second message');
  });

  it('shows token counts when non-zero', () => {
    const html = buildPdfHtml('Chat', [
      { ...baseMsg, tokensInput: 150, tokensOutput: 320 },
    ]);
    expect(html).toContain('150');
    expect(html).toContain('320');
  });

  it('shows cost when greater than zero', () => {
    const html = buildPdfHtml('Chat', [
      { ...baseMsg, cost: 0.0048 },
    ]);
    expect(html).toContain('0.004800');
  });

  it('shows model ID when present', () => {
    const html = buildPdfHtml('Chat', [
      { ...baseMsg, modelId: 'gpt-4o' },
    ]);
    expect(html).toContain('gpt-4o');
  });

  it('omits meta line when tokens, cost and model are all zero/empty', () => {
    const html = buildPdfHtml('Chat', [
      { ...baseMsg, tokensInput: 0, tokensOutput: 0, cost: 0 },
    ]);
    // The meta div should not appear
    expect(html).not.toContain('class="meta"');
  });

  it('escapes HTML in message content to prevent injection', () => {
    const html = buildPdfHtml('Chat', [
      { ...baseMsg, content: '<script>alert("xss")</script>' },
    ]);
    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;');
  });

  it('escapes HTML in the title', () => {
    const html = buildPdfHtml('<b>Evil</b>', []);
    expect(html).not.toContain('<b>Evil</b>');
    expect(html).toContain('&lt;b&gt;Evil&lt;/b&gt;');
  });

  it('applies distinct colors per role', () => {
    const html = buildPdfHtml('Chat', [
      { ...baseMsg, role: 'user' },
      { ...baseMsg, role: 'assistant' },
      { ...baseMsg, role: 'system' },
    ]);
    // Each role should have a different color applied
    expect(html).toContain('#7c6cf7');  // user
    expect(html).toContain('#00cec9');  // assistant
    expect(html).toContain('#888888');  // system
  });

  it('preserves newlines in content as <br> tags', () => {
    const html = buildPdfHtml('Chat', [
      { ...baseMsg, content: 'Line 1\nLine 2\nLine 3' },
    ]);
    expect(html).toContain('Line 1<br>Line 2<br>Line 3');
  });
});
