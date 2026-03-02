import type { ProviderConfig, ModelConfig } from './types';
import { BaseProvider } from './base';
import { OpenAIProvider } from './openai';
import { AnthropicProvider } from './anthropic';
import { GoogleProvider } from './google';
import { OllamaProvider } from './ollama';

const BUILTIN_IDS = new Set(['openai', 'anthropic', 'google', 'groq', 'ollama', 'elevenlabs']);

interface ProviderDefinition {
  config: ProviderConfig;
  models: ModelConfig[];
}

const DEFAULT_PROVIDERS: ProviderDefinition[] = [
  {
    config: {
      id: 'openai',
      name: 'OpenAI',
      type: 'openai',
      baseUrl: 'https://api.openai.com/v1',
    },
    models: [
      {
        modelId: 'gpt-5.2',
        name: 'GPT-5.2',
        contextWindow: 256000,
        priceInput: 5.0,
        priceOutput: 20.0,
        supportsImageGen: true,
      },
      {
        modelId: 'gpt-4o',
        name: 'GPT-4o',
        contextWindow: 128000,
        priceInput: 2.5,
        priceOutput: 10.0,
        supportsImageGen: true,
      },
      {
        modelId: 'gpt-4o-mini',
        name: 'GPT-4o Mini',
        contextWindow: 128000,
        priceInput: 0.15,
        priceOutput: 0.6,
      },
      {
        modelId: 'gpt-4.1',
        name: 'GPT-4.1',
        contextWindow: 1047576,
        priceInput: 2.0,
        priceOutput: 8.0,
      },
      {
        modelId: 'gpt-4.1-mini',
        name: 'GPT-4.1 Mini',
        contextWindow: 1047576,
        priceInput: 0.4,
        priceOutput: 1.6,
      },
      {
        modelId: 'gpt-4.1-nano',
        name: 'GPT-4.1 Nano',
        contextWindow: 1047576,
        priceInput: 0.1,
        priceOutput: 0.4,
      },
      {
        modelId: 'o3',
        name: 'o3',
        contextWindow: 200000,
        priceInput: 10.0,
        priceOutput: 40.0,
      },
      {
        modelId: 'o3-mini',
        name: 'o3 Mini',
        contextWindow: 200000,
        priceInput: 1.1,
        priceOutput: 4.4,
      },
      {
        modelId: 'o4-mini',
        name: 'o4 Mini',
        contextWindow: 200000,
        priceInput: 1.1,
        priceOutput: 4.4,
      },
    ],
  },
  {
    config: {
      id: 'anthropic',
      name: 'Anthropic',
      type: 'anthropic',
      baseUrl: 'https://api.anthropic.com',
      apiVersion: '2023-06-01',
    },
    models: [
      {
        modelId: 'claude-opus-4-6',
        name: 'Claude Opus 4.6',
        contextWindow: 200000,
        priceInput: 15.0,
        priceOutput: 75.0,
      },
      {
        modelId: 'claude-sonnet-4-6',
        name: 'Claude Sonnet 4.6',
        contextWindow: 200000,
        priceInput: 3.0,
        priceOutput: 15.0,
      },
      {
        modelId: 'claude-haiku-4-5-20251001',
        name: 'Claude Haiku 4.5',
        contextWindow: 200000,
        priceInput: 0.8,
        priceOutput: 4.0,
      },
    ],
  },
  {
    config: {
      id: 'google',
      name: 'Google',
      type: 'google',
      baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    },
    models: [
      {
        modelId: 'gemini-2.5-pro',
        name: 'Gemini 2.5 Pro',
        contextWindow: 1048576,
        priceInput: 1.25,
        priceOutput: 10.0,
      },
      {
        modelId: 'gemini-2.5-flash',
        name: 'Gemini 2.5 Flash',
        contextWindow: 1048576,
        priceInput: 0.15,
        priceOutput: 0.6,
      },
      {
        modelId: 'gemini-2.0-flash',
        name: 'Gemini 2.0 Flash',
        contextWindow: 1048576,
        priceInput: 0.075,
        priceOutput: 0.3,
        supportsImageGen: true,
      },
      {
        modelId: 'gemini-1.5-pro',
        name: 'Gemini 1.5 Pro',
        contextWindow: 2097152,
        priceInput: 1.25,
        priceOutput: 5.0,
      },
    ],
  },
  {
    config: {
      id: 'groq',
      name: 'Groq',
      type: 'groq',
      baseUrl: 'https://api.groq.com/openai/v1',
    },
    models: [
      {
        modelId: 'llama-3.3-70b-versatile',
        name: 'Llama 3.3 70B Versatile',
        contextWindow: 128000,
        priceInput: 0.59,
        priceOutput: 0.79,
      },
      {
        modelId: 'llama-3.1-8b-instant',
        name: 'Llama 3.1 8B Instant',
        contextWindow: 131072,
        priceInput: 0.05,
        priceOutput: 0.08,
      },
      {
        modelId: 'deepseek-r1-distill-llama-70b',
        name: 'DeepSeek R1 Distill 70B',
        contextWindow: 128000,
        priceInput: 0.75,
        priceOutput: 0.99,
      },
      {
        modelId: 'mixtral-8x7b-32768',
        name: 'Mixtral 8x7B',
        contextWindow: 32768,
        priceInput: 0.24,
        priceOutput: 0.24,
      },
    ],
  },
  {
    config: {
      id: 'ollama',
      name: 'Ollama',
      type: 'ollama',
      baseUrl: 'http://localhost:11434/api',
      requiresApiKey: false,
    },
    models: [
      {
        modelId: 'llama3.2',
        name: 'Llama 3.2',
        contextWindow: 128000,
      },
      {
        modelId: 'mistral',
        name: 'Mistral',
        contextWindow: 32000,
      },
      {
        modelId: 'gemma2',
        name: 'Gemma 2',
        contextWindow: 8192,
      },
    ],
  },
  {
    config: {
      id: 'elevenlabs',
      name: 'ElevenLabs',
      type: 'elevenlabs',
      baseUrl: 'https://api.elevenlabs.io/v1',
    },
    models: [],
  },
];

function createProvider(definition: ProviderDefinition): BaseProvider {
  switch (definition.config.type) {
    case 'anthropic':
      return new AnthropicProvider(definition.config, definition.models);
    case 'google':
      return new GoogleProvider(definition.config, definition.models);
    case 'ollama':
      return new OllamaProvider(definition.config, definition.models);
    case 'elevenlabs':
      // ElevenLabs is TTS-only, no chat provider needed
      return new OpenAIProvider(definition.config, definition.models);
    case 'openai':
    case 'groq':
    case 'custom':
    default:
      // Groq and custom providers use OpenAI-compatible API
      return new OpenAIProvider(definition.config, definition.models);
  }
}

export class ProviderRegistry {
  private providers: Map<string, BaseProvider> = new Map();

  constructor() {
    for (const definition of DEFAULT_PROVIDERS) {
      this.providers.set(definition.config.id, createProvider(definition));
    }
  }

  getProvider(id: string): BaseProvider | undefined {
    return this.providers.get(id);
  }

  listProviders(): BaseProvider[] {
    return Array.from(this.providers.values());
  }

  addCustomProvider(config: ProviderConfig, models: ModelConfig[] = []): void {
    const provider = createProvider({ config, models });
    this.providers.set(config.id, provider);
  }

  removeProvider(id: string): void {
    if (BUILTIN_IDS.has(id)) {
      throw new Error(`Cannot remove built-in provider: ${id}`);
    }
    this.providers.delete(id);
  }
}
