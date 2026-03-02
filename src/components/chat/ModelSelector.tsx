import React, { useState, useEffect } from 'react';
import styled from 'styled-components';
import { useTranslation } from 'react-i18next';
import { useSettingsStore } from '@/stores/settingsStore';
import { useHealthStore } from '@/stores/healthStore';
import { GlassSelect, type GlassSelectGroup } from '@/components/ui';
import { StatusDot } from '@/components/shared/StatusDot';

interface ModelOption {
  modelId: string;
  name: string;
  contextWindow?: number;
  supportsImageGen?: boolean;
}

interface ProviderGroup {
  id: string;
  name: string;
  hasKey: boolean;
  models: ModelOption[];
}

const ImageGenBadge = styled.span`
  display: inline-flex;
  align-items: center;
  color: ${({ theme }) => theme.colors.primary};
  opacity: 0.7;
  flex-shrink: 0;
`;

const ImageGenIcon: React.FC = () => (
  <ImageGenBadge title="Image Generation">
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
      <circle cx="8.5" cy="8.5" r="1.5" />
      <polyline points="21 15 16 10 5 21" />
    </svg>
  </ImageGenBadge>
);

const SelectorRow = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.sm};
  padding: ${({ theme }) => theme.spacing.md};
`;

const KeyHint = styled.span`
  font-size: ${({ theme }) => theme.typography.sizes.xs};
  color: ${({ theme }) => theme.colors.warning};
`;

export const ModelSelector: React.FC = () => {
  const { t } = useTranslation();
  const activeProviderId = useSettingsStore((s) => s.activeProviderId);
  const activeModelId = useSettingsStore((s) => s.activeModelId);
  const setActiveProvider = useSettingsStore((s) => s.setActiveProvider);
  const setActiveContextWindow = useSettingsStore((s) => s.setActiveContextWindow);
  const setActiveModelSupportsImageGen = useSettingsStore((s) => s.setActiveModelSupportsImageGen);
  const healthStates = useHealthStore((s) => s.states);

  const [providers, setProviders] = useState<ProviderGroup[]>([]);

  useEffect(() => {
    async function loadProviders() {
      if (!window.electronAPI) {
        // Fallback for dev/test mode
        const fallback: ProviderGroup[] = [
          {
            id: 'openai', name: 'OpenAI', hasKey: true,
            models: [
              { modelId: 'gpt-5.2', name: 'GPT-5.2', supportsImageGen: true },
              { modelId: 'gpt-4o', name: 'GPT-4o', supportsImageGen: true },
              { modelId: 'gpt-4o-mini', name: 'GPT-4o Mini' },
              { modelId: 'gpt-4.1', name: 'GPT-4.1' },
              { modelId: 'gpt-4.1-mini', name: 'GPT-4.1 Mini' },
              { modelId: 'gpt-4.1-nano', name: 'GPT-4.1 Nano' },
              { modelId: 'o3', name: 'o3' },
              { modelId: 'o3-mini', name: 'o3 Mini' },
              { modelId: 'o4-mini', name: 'o4 Mini' },
            ],
          },
          {
            id: 'anthropic', name: 'Anthropic', hasKey: true,
            models: [
              { modelId: 'claude-opus-4-6', name: 'Claude Opus 4.6' },
              { modelId: 'claude-sonnet-4-6', name: 'Claude Sonnet 4.6' },
              { modelId: 'claude-haiku-4-5-20251001', name: 'Claude Haiku 4.5' },
            ],
          },
          {
            id: 'google', name: 'Google', hasKey: true,
            models: [
              { modelId: 'gemini-2.5-pro', name: 'Gemini 2.5 Pro' },
              { modelId: 'gemini-2.5-flash', name: 'Gemini 2.5 Flash' },
              { modelId: 'gemini-2.0-flash', name: 'Gemini 2.0 Flash', supportsImageGen: true },
              { modelId: 'gemini-1.5-pro', name: 'Gemini 1.5 Pro' },
            ],
          },
        ];
        setProviders(fallback);
        const { activeProviderId: pid, activeModelId: mid } = useSettingsStore.getState();
        const fbGroup = fallback.find((g) => g.id === pid);
        const fbModel = fbGroup?.models.find((m) => m.modelId === mid);
        setActiveModelSupportsImageGen(fbModel?.supportsImageGen ?? false);
        return;
      }

      try {
        const providerList = await window.electronAPI.providerList();
        const groups: ProviderGroup[] = [];

        for (const p of providerList) {
          const models = await window.electronAPI.modelListByProvider(p.id);
          groups.push({
            id: p.id,
            name: p.name,
            hasKey: p.hasKey,
            models: models.map((m) => ({
              modelId: m.modelId,
              name: m.name,
              contextWindow: m.contextWindow,
              supportsImageGen: m.supportsImageGen,
            })),
          });
        }

        setProviders(groups);

        // Set context window for the currently active model
        const { activeProviderId: pid, activeModelId: mid } = useSettingsStore.getState();
        const activeGroup = groups.find((g) => g.id === pid);
        const activeModel = activeGroup?.models.find((m) => m.modelId === mid);
        setActiveContextWindow(activeModel?.contextWindow ?? null);
        setActiveModelSupportsImageGen(activeModel?.supportsImageGen ?? false);
      } catch {
        // Silent fail
      }
    }

    loadProviders();
  }, [setActiveContextWindow, setActiveModelSupportsImageGen]);

  const handleChange = (value: string) => {
    const [providerId, ...modelParts] = value.split(':');
    const modelId = modelParts.join(':');
    if (providerId && modelId) {
      setActiveProvider(providerId, modelId);
      const group = providers.find((p) => p.id === providerId);
      const model = group?.models.find((m) => m.modelId === modelId);
      setActiveContextWindow(model?.contextWindow ?? null);
      setActiveModelSupportsImageGen(model?.supportsImageGen ?? false);
    }
  };

  const currentValue = `${activeProviderId}:${activeModelId}`;
  const activeProviderData = providers.find((p) => p.id === activeProviderId);
  const needsKey = activeProviderData && !activeProviderData.hasKey;

  // Build groups for GlassSelect — only show providers with an API key
  const groups: GlassSelectGroup[] = providers
    .filter((provider) => provider.hasKey)
    .map((provider) => {
      const providerHealth = healthStates[provider.id]?.status ?? 'idle';
      return {
        label: provider.name,
        options: provider.models.map((model) => ({
          value: `${provider.id}:${model.modelId}`,
          label: model.name,
          icon: <><StatusDot $status={providerHealth} />{model.supportsImageGen && <ImageGenIcon />}</>,
        })),
      };
    });

  return (
    <SelectorRow>
      <GlassSelect
        value={currentValue}
        onChange={handleChange}
        groups={groups}
        aria-label={t('chat.model')}
      />
      {needsKey && <KeyHint>{t('settings.apiKeyNotSet')}</KeyHint>}
    </SelectorRow>
  );
};
