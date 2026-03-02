import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { checkProviderHealth, getHealthCheckUrl } from '../healthCheck';
import type { ProviderConfig } from '../types';

const mockFetch = vi.fn();

describe('getHealthCheckUrl', () => {
  it('returns /models for openai type', () => {
    const config: ProviderConfig = {
      id: 'openai', name: 'OpenAI', type: 'openai',
      baseUrl: 'https://api.openai.com/v1',
    };
    expect(getHealthCheckUrl(config, 'sk-test')).toBe('https://api.openai.com/v1/models');
  });

  it('returns /models for groq type', () => {
    const config: ProviderConfig = {
      id: 'groq', name: 'Groq', type: 'groq',
      baseUrl: 'https://api.groq.com/openai/v1',
    };
    expect(getHealthCheckUrl(config, 'gsk-test')).toBe('https://api.groq.com/openai/v1/models');
  });

  it('returns /v1/messages for anthropic type', () => {
    const config: ProviderConfig = {
      id: 'anthropic', name: 'Anthropic', type: 'anthropic',
      baseUrl: 'https://api.anthropic.com',
    };
    expect(getHealthCheckUrl(config, 'sk-ant-test')).toBe('https://api.anthropic.com/v1/messages');
  });

  it('returns /models for google type (key in header, not URL)', () => {
    const config: ProviderConfig = {
      id: 'google', name: 'Google', type: 'google',
      baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    };
    const url = getHealthCheckUrl(config, 'AIza-test');
    expect(url).toBe('https://generativelanguage.googleapis.com/v1beta/models');
    expect(url).not.toContain('key=');
  });

  it('returns /models for google when no key', () => {
    const config: ProviderConfig = {
      id: 'google', name: 'Google', type: 'google',
      baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    };
    expect(getHealthCheckUrl(config, null))
      .toBe('https://generativelanguage.googleapis.com/v1beta/models');
  });

  it('uses custom healthCheckUrl if provided', () => {
    const config: ProviderConfig = {
      id: 'custom1', name: 'Custom', type: 'custom',
      baseUrl: 'https://my-llm.example.com/v1',
      healthCheckUrl: 'https://my-llm.example.com/health',
    };
    expect(getHealthCheckUrl(config, 'key123'))
      .toBe('https://my-llm.example.com/health');
  });

  it('falls back to /models for custom type without healthCheckUrl', () => {
    const config: ProviderConfig = {
      id: 'custom2', name: 'Custom', type: 'custom',
      baseUrl: 'https://my-llm.example.com/v1',
    };
    expect(getHealthCheckUrl(config, 'key123'))
      .toBe('https://my-llm.example.com/v1/models');
  });
});

describe('checkProviderHealth', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', mockFetch);
    mockFetch.mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  const openaiConfig: ProviderConfig = {
    id: 'openai', name: 'OpenAI', type: 'openai',
    baseUrl: 'https://api.openai.com/v1',
  };

  it('returns reachable=true and keyValid=true on 200', async () => {
    mockFetch.mockResolvedValue({ ok: true, status: 200 });
    const result = await checkProviderHealth(openaiConfig, 'sk-valid');
    expect(result.providerId).toBe('openai');
    expect(result.reachable).toBe(true);
    expect(result.keyValid).toBe(true);
    expect(result.latencyMs).toBeGreaterThanOrEqual(0);
    expect(result.checkedAt).toBeGreaterThan(0);
  });

  it('returns reachable=true and keyValid=false on 401', async () => {
    mockFetch.mockResolvedValue({ ok: false, status: 401 });
    const result = await checkProviderHealth(openaiConfig, 'sk-invalid');
    expect(result.reachable).toBe(true);
    expect(result.keyValid).toBe(false);
  });

  it('returns reachable=true and keyValid=false on 403', async () => {
    mockFetch.mockResolvedValue({ ok: false, status: 403 });
    const result = await checkProviderHealth(openaiConfig, 'sk-invalid');
    expect(result.reachable).toBe(true);
    expect(result.keyValid).toBe(false);
  });

  it('returns reachable=false on network error', async () => {
    mockFetch.mockRejectedValue(new Error('fetch failed'));
    const result = await checkProviderHealth(openaiConfig, 'sk-test');
    expect(result.reachable).toBe(false);
    expect(result.keyValid).toBe(null);
    expect(result.latencyMs).toBe(null);
    expect(result.error).toContain('fetch failed');
  });

  it('returns keyValid=null when no key provided', async () => {
    mockFetch.mockResolvedValue({ ok: false, status: 401 });
    const result = await checkProviderHealth(openaiConfig, null);
    expect(result.reachable).toBe(true);
    expect(result.keyValid).toBe(null);
  });

  it('treats 405 as keyValid=true for anthropic', async () => {
    const anthropicConfig: ProviderConfig = {
      id: 'anthropic', name: 'Anthropic', type: 'anthropic',
      baseUrl: 'https://api.anthropic.com',
    };
    mockFetch.mockResolvedValue({ ok: false, status: 405 });
    const result = await checkProviderHealth(anthropicConfig, 'sk-ant-valid');
    expect(result.reachable).toBe(true);
    expect(result.keyValid).toBe(true);
  });

  it('returns keyValid=null on 429 (rate limited)', async () => {
    mockFetch.mockResolvedValue({ ok: false, status: 429 });
    const result = await checkProviderHealth(openaiConfig, 'sk-test');
    expect(result.reachable).toBe(true);
    expect(result.keyValid).toBe(null);
  });

  it('returns keyValid=null on 500 (server error)', async () => {
    mockFetch.mockResolvedValue({ ok: false, status: 500 });
    const result = await checkProviderHealth(openaiConfig, 'sk-test');
    expect(result.reachable).toBe(true);
    expect(result.keyValid).toBe(null);
  });

  it('sends correct headers for openai type', async () => {
    mockFetch.mockResolvedValue({ ok: true, status: 200 });
    await checkProviderHealth(openaiConfig, 'sk-test');
    expect(mockFetch).toHaveBeenCalledWith(
      'https://api.openai.com/v1/models',
      expect.objectContaining({
        method: 'GET',
        headers: expect.objectContaining({
          'Authorization': 'Bearer sk-test',
        }),
      })
    );
  });

  it('sends correct headers for anthropic type', async () => {
    const config: ProviderConfig = {
      id: 'anthropic', name: 'Anthropic', type: 'anthropic',
      baseUrl: 'https://api.anthropic.com', apiVersion: '2023-06-01',
    };
    mockFetch.mockResolvedValue({ ok: false, status: 405 });
    await checkProviderHealth(config, 'sk-ant-test');
    expect(mockFetch).toHaveBeenCalledWith(
      'https://api.anthropic.com/v1/messages',
      expect.objectContaining({
        headers: expect.objectContaining({
          'x-api-key': 'sk-ant-test',
          'anthropic-version': '2023-06-01',
        }),
      })
    );
  });

  it('sends x-goog-api-key header for google type (not in URL)', async () => {
    const config: ProviderConfig = {
      id: 'google', name: 'Google', type: 'google',
      baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    };
    mockFetch.mockResolvedValue({ ok: true, status: 200 });
    await checkProviderHealth(config, 'AIza-test');
    const callArgs = mockFetch.mock.calls[0];
    expect(callArgs[0]).not.toContain('key=');
    expect(callArgs[1].headers).toHaveProperty('x-goog-api-key', 'AIza-test');
  });

  it('uses AbortSignal for timeout', async () => {
    mockFetch.mockResolvedValue({ ok: true, status: 200 });
    await checkProviderHealth(openaiConfig, 'sk-test');
    const callArgs = mockFetch.mock.calls[0];
    expect(callArgs[1].signal).toBeDefined();
  });
});
