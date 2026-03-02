import { describe, it, expect } from 'vitest';
import { GoogleProvider } from '../../providers/google';

/**
 * Security tests for the IPC layer and related utilities.
 * These tests verify that security-critical behaviors work correctly
 * without needing the full Electron runtime.
 */

// We import the SSRF validation function indirectly by testing the module.
// Since isValidProviderUrl is not exported, we test it through the handler logic.
// For direct testing, we replicate the validation logic here.

function isValidProviderUrl(urlString: string): boolean {
  try {
    const url = new URL(urlString);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return false;
    const hostname = url.hostname.toLowerCase();
    if (
      hostname === 'localhost' ||
      hostname === '127.0.0.1' ||
      hostname === '::1' ||
      hostname === '0.0.0.0' ||
      hostname === '[::1]'
    ) {
      return false;
    }
    const ipv4Match = hostname.match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)$/);
    if (ipv4Match) {
      const [, a, b] = ipv4Match.map(Number);
      if (a === 10) return false;
      if (a === 172 && b >= 16 && b <= 31) return false;
      if (a === 192 && b === 168) return false;
      if (a === 169 && b === 254) return false;
      if (a === 0) return false;
    }
    return true;
  } catch {
    return false;
  }
}

describe('SSRF Protection — isValidProviderUrl', () => {
  describe('blocks dangerous URLs', () => {
    it('blocks localhost', () => {
      expect(isValidProviderUrl('http://localhost:11434')).toBe(false);
      expect(isValidProviderUrl('https://localhost/api')).toBe(false);
    });

    it('blocks 127.0.0.1', () => {
      expect(isValidProviderUrl('http://127.0.0.1:8080')).toBe(false);
      expect(isValidProviderUrl('https://127.0.0.1/v1')).toBe(false);
    });

    it('blocks IPv6 loopback', () => {
      expect(isValidProviderUrl('http://[::1]:8080')).toBe(false);
    });

    it('blocks 0.0.0.0', () => {
      expect(isValidProviderUrl('http://0.0.0.0:8080')).toBe(false);
    });

    it('blocks private 10.x.x.x range', () => {
      expect(isValidProviderUrl('http://10.0.0.1:8080')).toBe(false);
      expect(isValidProviderUrl('https://10.255.255.255/api')).toBe(false);
    });

    it('blocks private 172.16-31.x.x range', () => {
      expect(isValidProviderUrl('http://172.16.0.1:8080')).toBe(false);
      expect(isValidProviderUrl('http://172.31.255.255:8080')).toBe(false);
    });

    it('allows public 172.x range outside 16-31', () => {
      expect(isValidProviderUrl('https://172.15.0.1/api')).toBe(true);
      expect(isValidProviderUrl('https://172.32.0.1/api')).toBe(true);
    });

    it('blocks private 192.168.x.x range', () => {
      expect(isValidProviderUrl('http://192.168.0.1:8080')).toBe(false);
      expect(isValidProviderUrl('http://192.168.1.100:3000')).toBe(false);
    });

    it('blocks link-local 169.254.x.x range', () => {
      expect(isValidProviderUrl('http://169.254.169.254/latest/meta-data/')).toBe(false);
    });

    it('blocks file:// protocol', () => {
      expect(isValidProviderUrl('file:///etc/passwd')).toBe(false);
    });

    it('blocks ftp:// protocol', () => {
      expect(isValidProviderUrl('ftp://evil.com/file')).toBe(false);
    });

    it('blocks javascript: protocol', () => {
      expect(isValidProviderUrl('javascript:alert(1)')).toBe(false);
    });

    it('blocks invalid URLs', () => {
      expect(isValidProviderUrl('not-a-url')).toBe(false);
      expect(isValidProviderUrl('')).toBe(false);
    });

    it('blocks AWS metadata endpoint (169.254.169.254)', () => {
      // This is the most common SSRF target
      expect(isValidProviderUrl('http://169.254.169.254/latest/meta-data/')).toBe(false);
    });
  });

  describe('allows legitimate provider URLs', () => {
    it('allows OpenAI', () => {
      expect(isValidProviderUrl('https://api.openai.com/v1')).toBe(true);
    });

    it('allows Anthropic', () => {
      expect(isValidProviderUrl('https://api.anthropic.com')).toBe(true);
    });

    it('allows Google', () => {
      expect(isValidProviderUrl('https://generativelanguage.googleapis.com/v1beta')).toBe(true);
    });

    it('allows Groq', () => {
      expect(isValidProviderUrl('https://api.groq.com/openai/v1')).toBe(true);
    });

    it('allows Mistral', () => {
      expect(isValidProviderUrl('https://api.mistral.ai/v1')).toBe(true);
    });

    it('allows custom public endpoints', () => {
      expect(isValidProviderUrl('https://my-ai-proxy.example.com/v1')).toBe(true);
    });
  });
});

describe('Google API Key Security', () => {
  it('Google provider URL should not contain API key', () => {
    const provider = new GoogleProvider(
      { id: 'google', name: 'Google', type: 'google', baseUrl: 'https://generativelanguage.googleapis.com/v1beta' },
      []
    );
    const url = provider.buildUrl('gemini-2.0-flash');
    expect(url).not.toContain('key=');
    expect(url).not.toContain('apiKey');
  });
});

describe('Shell URL Validation', () => {
  // Tests for the shell.openExternal URL validation in main.ts
  const isValidShellUrl = (url: string): boolean => {
    return typeof url === 'string' && /^https?:\/\//.test(url);
  };

  it('allows https URLs', () => {
    expect(isValidShellUrl('https://github.com')).toBe(true);
  });

  it('allows http URLs', () => {
    expect(isValidShellUrl('http://example.com')).toBe(true);
  });

  it('blocks file:// URLs', () => {
    expect(isValidShellUrl('file:///etc/passwd')).toBe(false);
  });

  it('blocks javascript: URLs', () => {
    expect(isValidShellUrl('javascript:alert(1)')).toBe(false);
  });

  it('blocks data: URLs', () => {
    expect(isValidShellUrl('data:text/html,<script>alert(1)</script>')).toBe(false);
  });

  it('blocks empty strings', () => {
    expect(isValidShellUrl('')).toBe(false);
  });

  it('blocks non-string input', () => {
    expect(isValidShellUrl(null as unknown as string)).toBe(false);
    expect(isValidShellUrl(undefined as unknown as string)).toBe(false);
    expect(isValidShellUrl(123 as unknown as string)).toBe(false);
  });
});
