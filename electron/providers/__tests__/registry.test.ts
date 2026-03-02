import { describe, it, expect, beforeEach } from 'vitest';
import { ProviderRegistry } from '../registry';

describe('ProviderRegistry', () => {
  let registry: ProviderRegistry;

  beforeEach(() => {
    registry = new ProviderRegistry();
  });

  it('initializes with 5 default providers', () => {
    const providers = registry.listProviders();
    expect(providers).toHaveLength(5);
  });

  it('has OpenAI provider', () => {
    const openai = registry.getProvider('openai');
    expect(openai).toBeDefined();
    expect(openai!.config.name).toBe('OpenAI');
    expect(openai!.config.baseUrl).toContain('openai.com');
  });

  it('has Anthropic provider', () => {
    const anthropic = registry.getProvider('anthropic');
    expect(anthropic).toBeDefined();
    expect(anthropic!.config.name).toBe('Anthropic');
  });

  it('has Google provider', () => {
    const google = registry.getProvider('google');
    expect(google).toBeDefined();
    expect(google!.config.name).toBe('Google');
  });

  it('has Groq provider', () => {
    const groq = registry.getProvider('groq');
    expect(groq).toBeDefined();
    expect(groq!.config.name).toBe('Groq');
  });

  it('has Ollama provider', () => {
    const ollama = registry.getProvider('ollama');
    expect(ollama).toBeDefined();
    expect(ollama!.config.name).toBe('Ollama');
    expect(ollama!.config.requiresApiKey).toBe(false);
  });

  it('can add a custom provider', () => {
    registry.addCustomProvider({
      id: 'my-custom',
      name: 'My Custom LLM',
      type: 'custom',
      baseUrl: 'https://my-llm.example.com/v1',
    });
    expect(registry.getProvider('my-custom')).toBeDefined();
    expect(registry.listProviders()).toHaveLength(6);
  });

  it('can remove a custom provider', () => {
    registry.addCustomProvider({
      id: 'my-custom',
      name: 'My Custom LLM',
      type: 'custom',
      baseUrl: 'https://my-llm.example.com/v1',
    });
    registry.removeProvider('my-custom');
    expect(registry.getProvider('my-custom')).toBeUndefined();
  });

  it('cannot remove a built-in provider', () => {
    expect(() => registry.removeProvider('openai')).toThrow();
  });
});
