import React from 'react';
import styled from 'styled-components';
import { glassPanel } from '@/styles/glass';
import { useTranslation } from 'react-i18next';

interface ModelOption {
  id: string;
  name: string;
}

interface ProviderGroup {
  providerId: string;
  providerName: string;
  models: ModelOption[];
}

interface ModelSelectorProps {
  providers: ProviderGroup[];
  selectedModel: string | null;
  onSelect: (modelId: string, providerId: string) => void;
}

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
  min-width: 160px;

  option, optgroup {
    background: ${({ theme }) => theme.colors.surface};
    color: ${({ theme }) => theme.colors.text};
  }

  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.colors.primary};
    outline-offset: -2px;
  }
`;

export const ModelSelector: React.FC<ModelSelectorProps> = ({
  providers,
  selectedModel,
  onSelect,
}) => {
  const { t } = useTranslation();

  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value;
    // value format: "providerId:modelId"
    const [providerId, modelId] = value.split(':');
    if (providerId && modelId) {
      onSelect(modelId, providerId);
    }
  };

  const currentValue = providers.reduce<string | undefined>((found, provider) => {
    if (found) return found;
    const model = provider.models.find((m) => m.id === selectedModel);
    if (model) return `${provider.providerId}:${model.id}`;
    return undefined;
  }, undefined);

  return (
    <SelectWrapper>
      <StyledSelect
        value={currentValue || ''}
        onChange={handleChange}
        aria-label={t('chat.model')}
      >
        {!currentValue && (
          <option value="" disabled>
            {t('chat.model')}
          </option>
        )}
        {providers.map((provider) => (
          <optgroup key={provider.providerId} label={provider.providerName}>
            {provider.models.map((model) => (
              <option key={model.id} value={`${provider.providerId}:${model.id}`}>
                {model.name}
              </option>
            ))}
          </optgroup>
        ))}
      </StyledSelect>
    </SelectWrapper>
  );
};
