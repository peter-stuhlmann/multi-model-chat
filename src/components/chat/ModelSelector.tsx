import React, { useState, useEffect } from 'react';
import styled from 'styled-components';
import { glassPanel } from '@/styles/glass';
import { useTranslation } from 'react-i18next';
import { useSettingsStore } from '@/stores/settingsStore';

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
  padding: ${({ theme }) => `${theme.spacing.xs} ${theme.spacing.md}`};
`;

const SelectWrapper = styled.div`
  ${glassPanel}
  display: inline-flex;
  align-items: center;
  border-radius: ${({ theme }) => theme.borderRadius.md};
  padding: 0;
  overflow: hidden;
`;

const StyledSelect = styled.select`
  background: transparent;
  border: none;
  outline: none;
  color: ${({ theme }) => theme.colors.text};
  font-family: ${({ theme }) => theme.typography.fontFamily};
  font-size: ${({ theme }) => theme.typography.sizes.sm};
  padding: ${({ theme }) => `${theme.spacing.xs} ${theme.spacing.sm}`};
  cursor: pointer;
  min-width: 180px;

  option, optgroup {
    background: ${({ theme }) => theme.colors.surface};
    color: ${({ theme }) => theme.colors.text};
  }

  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.colors.primary};
    outline-offset: -2px;
  }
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

  const [providers, setProviders] = useState<ProviderGroup[]>([]);

  useEffect(() => {
    async function loadProviders() {
      if (!window.electronAPI) {
        // Fallback for dev/test mode
        setProviders([
          {
            id: 'openai', name: 'OpenAI', hasKey: false,
            models: [
              { modelId: 'gpt-4o', name: 'GPT-4o' },
              { modelId: 'gpt-4-turbo', name: 'GPT-4 Turbo' },
              { modelId: 'gpt-3.5-turbo', name: 'GPT-3.5 Turbo' },
            ],
          },
          {
            id: 'anthropic', name: 'Anthropic', hasKey: false,
            models: [
              { modelId: 'claude-opus-4-6', name: 'Claude Opus 4.6' },
              { modelId: 'claude-sonnet-4-6', name: 'Claude Sonnet 4.6' },
              { modelId: 'claude-haiku-4-5-20251001', name: 'Claude Haiku 4.5' },
            ],
          },
          {
            id: 'google', name: 'Google', hasKey: false,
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

  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const [providerId, modelId] = e.target.value.split(':');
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

  return (
    <SelectorRow>
      <SelectWrapper>
        <StyledSelect
          value={currentValue}
          onChange={handleChange}
          aria-label={t('chat.model')}
        >
          {providers.map((provider) => (
            <optgroup
              key={provider.id}
              label={`${provider.name}${provider.hasKey ? '' : ' (no key)'}`}
            >
              {provider.models.map((model) => (
                <option
                  key={`${provider.id}:${model.modelId}`}
                  value={`${provider.id}:${model.modelId}`}
                >
                  {model.name}
                </option>
              ))}
            </optgroup>
          ))}
        </StyledSelect>
      </SelectWrapper>
      {needsKey && (
        <KeyHint>{t('settings.apiKeyNotSet')}</KeyHint>
      )}
    </SelectorRow>
  );
};
