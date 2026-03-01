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
}

interface ProviderGroup {
  id: string;
  name: string;
  hasKey: boolean;
  models: ModelOption[];
}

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
  const healthStates = useHealthStore((s) => s.states);

  const [providers, setProviders] = useState<ProviderGroup[]>([]);

  useEffect(() => {
    async function loadProviders() {
      if (!window.electronAPI) {
        // Fallback for dev/test mode
        setProviders([
          {
            id: 'openai', name: 'OpenAI', hasKey: true,
            models: [
              { modelId: 'gpt-4o', name: 'GPT-4o' },
              { modelId: 'gpt-4-turbo', name: 'GPT-4 Turbo' },
              { modelId: 'gpt-3.5-turbo', name: 'GPT-3.5 Turbo' },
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
              { modelId: 'gemini-2.0-flash', name: 'Gemini 2.0 Flash' },
              { modelId: 'gemini-1.5-pro', name: 'Gemini 1.5 Pro' },
            ],
          },
        ]);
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
            })),
          });
        }

        setProviders(groups);

        // Set context window for the currently active model
        const { activeProviderId: pid, activeModelId: mid } = useSettingsStore.getState();
        const activeGroup = groups.find((g) => g.id === pid);
        const activeModel = activeGroup?.models.find((m) => m.modelId === mid);
        setActiveContextWindow(activeModel?.contextWindow ?? null);
      } catch {
        // Silent fail
      }
    }

    loadProviders();
  }, [setActiveContextWindow]);

  const handleChange = (value: string) => {
    const [providerId, ...modelParts] = value.split(':');
    const modelId = modelParts.join(':');
    if (providerId && modelId) {
      setActiveProvider(providerId, modelId);
      const group = providers.find((p) => p.id === providerId);
      const model = group?.models.find((m) => m.modelId === modelId);
      setActiveContextWindow(model?.contextWindow ?? null);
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
          icon: <StatusDot $status={providerHealth} />,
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
