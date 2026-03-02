import type { ProviderConfig, HealthCheckResult } from './types';

const HEALTH_CHECK_TIMEOUT_MS = 10_000;

export function getHealthCheckUrl(config: ProviderConfig, apiKey: string | null): string {
  if (config.healthCheckUrl) {
    return config.healthCheckUrl;
  }

  switch (config.type) {
    case 'anthropic':
      return `${config.baseUrl}/v1/messages`;
    case 'google':
      return apiKey
        ? `${config.baseUrl}/models?key=${apiKey}`
        : `${config.baseUrl}/models`;
    case 'ollama':
      return `${config.baseUrl}/tags`;
    case 'elevenlabs':
      return `${config.baseUrl}/voices`;
    case 'openai':
    case 'groq':
    case 'custom':
    default:
      return `${config.baseUrl}/models`;
  }
}

function buildHeaders(config: ProviderConfig, apiKey: string | null): Record<string, string> {
  if (!apiKey) return {};

  switch (config.type) {
    case 'anthropic':
      return {
        'x-api-key': apiKey,
        'anthropic-version': config.apiVersion || '2023-06-01',
      };
    case 'google':
      return {};
    case 'elevenlabs':
      return { 'xi-api-key': apiKey || '' };
    case 'openai':
    case 'groq':
    case 'custom':
    default:
      return { 'Authorization': `Bearer ${apiKey}` };
  }
}

function interpretKeyValidity(
  status: number,
  config: ProviderConfig,
  apiKey: string | null
): boolean | null {
  if (!apiKey) return null;
  if (status === 200) return true;
  if (status === 401 || status === 403) return false;
  if (status === 405 && config.type === 'anthropic') return true;
  return null;
}

export async function checkProviderHealth(
  config: ProviderConfig,
  apiKey: string | null
): Promise<HealthCheckResult> {
  const url = getHealthCheckUrl(config, apiKey);
  const headers = buildHeaders(config, apiKey);
  const start = Date.now();

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), HEALTH_CHECK_TIMEOUT_MS);

    const response = await fetch(url, {
      method: 'GET',
      headers,
      signal: controller.signal,
    });

    clearTimeout(timeout);

    return {
      providerId: config.id,
      reachable: true,
      keyValid: interpretKeyValidity(response.status, config, apiKey),
      latencyMs: Date.now() - start,
      checkedAt: Date.now(),
    };
  } catch (error) {
    return {
      providerId: config.id,
      reachable: false,
      keyValid: null,
      latencyMs: null,
      error: error instanceof Error ? error.message : String(error),
      checkedAt: Date.now(),
    };
  }
}
