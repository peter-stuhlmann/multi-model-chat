import React, { useState } from 'react';
import styled, { keyframes } from 'styled-components';
import { useTranslation } from 'react-i18next';
import { GlassButton, GlassInput, GlassModal } from '@/components/ui';
import type { HealthCheckResult } from '@/types/electron';

export interface ProviderInfo {
  id: string;
  name: string;
  type: string;
  hasKey: boolean;
}

interface ProviderSettingsProps {
  providers: ProviderInfo[];
  onSaveKey: (providerId: string, key: string) => void;
  onDeleteKey: (providerId: string) => void;
  onAddCustom?: (provider: ProviderInfo) => void;
}

type HealthStatus = 'idle' | 'checking' | 'healthy' | 'degraded' | 'unreachable';

interface HealthState {
  status: HealthStatus;
  result?: HealthCheckResult;
}

const ProviderList = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.sm};
`;

const ProviderRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: ${({ theme }) => `${theme.spacing.sm} ${theme.spacing.md}`};
  border-radius: ${({ theme }) => theme.borderRadius.md};
  background: ${({ theme }) => theme.glass.background};
  border: 1px solid ${({ theme }) => theme.glass.border};
`;

const ProviderInfo_ = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.sm};
`;

const ProviderName = styled.span`
  font-weight: ${({ theme }) => theme.typography.weights.medium};
  color: ${({ theme }) => theme.colors.text};
`;

const ProviderType = styled.span`
  font-size: ${({ theme }) => theme.typography.sizes.xs};
  color: ${({ theme }) => theme.colors.textMuted};
`;

const KeyBadge = styled.span<{ $hasKey: boolean }>`
  font-size: ${({ theme }) => theme.typography.sizes.xs};
  padding: ${({ theme }) => `4px ${theme.spacing.sm}`};
  border-radius: ${({ theme }) => theme.borderRadius.full};
  background: ${({ $hasKey, theme }) =>
    $hasKey ? theme.colors.success + '30' : theme.colors.warning + '30'};
  color: ${({ $hasKey, theme }) =>
    $hasKey ? theme.colors.success : theme.colors.warning};
  font-weight: ${({ theme }) => theme.typography.weights.semibold};
  display: inline-flex;
  align-items: center;
  line-height: 1;
  white-space: nowrap;
`;

const ButtonGroup = styled.div`
  display: flex;
  gap: ${({ theme }) => theme.spacing.xs};
`;

const ModalActions = styled.div`
  display: flex;
  gap: ${({ theme }) => theme.spacing.sm};
  margin-top: ${({ theme }) => theme.spacing.md};
  justify-content: flex-end;
`;

const FormField = styled.div`
  margin-top: ${({ theme }) => theme.spacing.sm};
`;

const StyledSelect = styled.select`
  width: 100%;
  padding: ${({ theme }) => `${theme.spacing.sm} ${theme.spacing.md}`};
  border-radius: ${({ theme }) => theme.borderRadius.sm};
  border: 1px solid ${({ theme }) => theme.glass.border};
  background: ${({ theme }) => theme.glass.background};
  color: ${({ theme }) => theme.colors.text};
  font-family: ${({ theme }) => theme.typography.fontFamily};
  font-size: ${({ theme }) => theme.typography.sizes.sm};
  cursor: pointer;
  outline: none;

  &:focus-visible {
    border-color: ${({ theme }) => theme.colors.primary};
  }

  option {
    background: ${({ theme }) => theme.colors.surface};
    color: ${({ theme }) => theme.colors.text};
  }
`;

const FieldLabel = styled.label`
  display: block;
  font-size: ${({ theme }) => theme.typography.sizes.sm};
  color: ${({ theme }) => theme.colors.textSecondary};
  margin-bottom: 4px;
`;

const AddButton = styled.div`
  margin-top: ${({ theme }) => theme.spacing.sm};
`;

const pulse = keyframes`
  0%, 100% { opacity: 0.4; }
  50% { opacity: 1; }
`;

const StatusDot = styled.span<{ $status: HealthStatus }>`
  width: 8px;
  height: 8px;
  border-radius: 50%;
  display: inline-block;
  flex-shrink: 0;
  background: ${({ $status, theme }) => {
    switch ($status) {
      case 'healthy': return theme.colors.success;
      case 'degraded': return theme.colors.warning;
      case 'unreachable': return theme.colors.error;
      case 'checking': return theme.colors.textMuted;
      default: return theme.colors.textMuted + '60';
    }
  }};
  animation: ${({ $status }) => ($status === 'checking' ? pulse : 'none')} 1s ease-in-out infinite;
`;

const StatusLabel = styled.span`
  font-size: ${({ theme }) => theme.typography.sizes.xs};
  color: ${({ theme }) => theme.colors.textMuted};
`;

export const ProviderSettings: React.FC<ProviderSettingsProps> = ({
  providers,
  onSaveKey,
  onDeleteKey,
  onAddCustom,
}) => {
  const { t } = useTranslation();
  const [keyModalOpen, setKeyModalOpen] = useState(false);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [customModalOpen, setCustomModalOpen] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState<ProviderInfo | null>(null);
  const [keyValue, setKeyValue] = useState('');

  // Custom provider form state
  const [customName, setCustomName] = useState('');
  const [customBaseUrl, setCustomBaseUrl] = useState('');
  const [customType, setCustomType] = useState<string>('openai');
  const [customModelId, setCustomModelId] = useState('');
  const [customModelName, setCustomModelName] = useState('');
  const [customApiKey, setCustomApiKey] = useState('');
  const [customHealthCheckUrl, setCustomHealthCheckUrl] = useState('');

  // Health check state
  const [healthStates, setHealthStates] = useState<Record<string, HealthState>>({});

  const handleHealthCheck = async (providerId: string) => {
    setHealthStates((prev) => ({
      ...prev,
      [providerId]: { status: 'checking' },
    }));

    try {
      if (!window.electronAPI) return;
      const result = await window.electronAPI.providerHealthCheck(providerId);

      let status: HealthStatus = 'unreachable';
      if (result.reachable && result.keyValid === true) {
        status = 'healthy';
      } else if (result.reachable) {
        status = 'degraded';
      }

      setHealthStates((prev) => ({
        ...prev,
        [providerId]: { status, result },
      }));
    } catch {
      setHealthStates((prev) => ({
        ...prev,
        [providerId]: { status: 'unreachable' },
      }));
    }
  };

  const getStatusLabel = (providerId: string): string | null => {
    const state = healthStates[providerId];
    if (!state || state.status === 'idle') return null;
    if (state.status === 'checking') return t('settings.healthChecking');
    if (!state.result) return null;

    const { reachable, keyValid, latencyMs } = state.result;
    const parts: string[] = [];

    if (!reachable) {
      parts.push(t('settings.healthUnreachable'));
    } else {
      parts.push(t('settings.healthReachable'));
      if (keyValid === true) parts.push(t('settings.healthKeyValid'));
      else if (keyValid === false) parts.push(t('settings.healthKeyInvalid'));
      else parts.push(t('settings.healthKeyMissing'));
      if (latencyMs != null) parts.push(t('settings.healthLatency', { ms: latencyMs }));
    }

    return parts.join(' · ');
  };

  const handleAddKey = (provider: ProviderInfo) => {
    setSelectedProvider(provider);
    setKeyValue('');
    setKeyModalOpen(true);
  };

  const handleChangeKey = (provider: ProviderInfo) => {
    setSelectedProvider(provider);
    setConfirmModalOpen(true);
  };

  const handleConfirmChange = () => {
    setConfirmModalOpen(false);
    setKeyValue('');
    setKeyModalOpen(true);
  };

  const handleDeleteKey = (provider: ProviderInfo) => {
    setSelectedProvider(provider);
    setDeleteModalOpen(true);
  };

  const handleConfirmDelete = () => {
    if (selectedProvider) {
      onDeleteKey(selectedProvider.id);
    }
    setDeleteModalOpen(false);
    setSelectedProvider(null);
  };

  const handleSaveKey = () => {
    if (selectedProvider && keyValue.trim()) {
      onSaveKey(selectedProvider.id, keyValue.trim());
    }
    setKeyModalOpen(false);
    setKeyValue('');
    setSelectedProvider(null);
  };

  const closeAllModals = () => {
    setKeyModalOpen(false);
    setConfirmModalOpen(false);
    setDeleteModalOpen(false);
    setCustomModalOpen(false);
    setKeyValue('');
    setSelectedProvider(null);
  };

  const handleOpenCustomModal = () => {
    setCustomName('');
    setCustomBaseUrl('');
    setCustomType('openai');
    setCustomModelId('');
    setCustomModelName('');
    setCustomApiKey('');
    setCustomHealthCheckUrl('');
    setCustomModalOpen(true);
  };

  const handleSaveCustom = async () => {
    if (!customName.trim() || !customBaseUrl.trim() || !customModelId.trim()) return;

    const providerId = customName.trim().toLowerCase().replace(/\s+/g, '-');

    // Add provider via IPC
    if (window.electronAPI) {
      try {
        await window.electronAPI.providerAddCustom({
          name: customName.trim(),
          baseUrl: customBaseUrl.trim(),
          models: [{
            name: customModelName.trim() || customModelId.trim(),
            modelId: customModelId.trim(),
          }],
        });

        // Save API key if provided
        if (customApiKey.trim()) {
          await window.electronAPI.providerSaveKey(providerId, customApiKey.trim());
        }
      } catch {
        // Silent fail
      }
    }

    // Update local state
    const newProvider: ProviderInfo = {
      id: providerId,
      name: customName.trim(),
      type: customType,
      hasKey: !!customApiKey.trim(),
    };

    if (onAddCustom) {
      onAddCustom(newProvider);
    }

    setCustomModalOpen(false);
  };

  const customValid = customName.trim() && customBaseUrl.trim() && customModelId.trim();

  return (
    <>
      <ProviderList>
        {providers.map((provider) => {
          const healthState = healthStates[provider.id];
          const statusLabel = getStatusLabel(provider.id);

          return (
            <ProviderRow key={provider.id}>
              <ProviderInfo_>
                <StatusDot
                  $status={healthState?.status || 'idle'}
                  title={statusLabel || undefined}
                />
                <div>
                  <ProviderName>{provider.name}</ProviderName>
                  <ProviderType> ({provider.type})</ProviderType>
                  {statusLabel && (
                    <>
                      {' '}
                      <StatusLabel>{statusLabel}</StatusLabel>
                    </>
                  )}
                </div>
                {!provider.hasKey && (
                  <KeyBadge $hasKey={false}>
                    {t('settings.apiKeyNotSet')}
                  </KeyBadge>
                )}
              </ProviderInfo_>
              <ButtonGroup>
                <GlassButton
                  size="sm"
                  onClick={() => handleHealthCheck(provider.id)}
                  disabled={healthState?.status === 'checking'}
                >
                  {healthState?.status === 'checking'
                    ? t('settings.healthChecking')
                    : t('settings.healthCheck')}
                </GlassButton>
                {provider.hasKey ? (
                  <>
                    <GlassButton size="sm" onClick={() => handleChangeKey(provider)}>
                      {t('settings.apiKeyChange')}
                    </GlassButton>
                    <GlassButton
                      size="sm"
                      variant="danger"
                      onClick={() => handleDeleteKey(provider)}
                    >
                      {t('settings.apiKeyDelete')}
                    </GlassButton>
                  </>
                ) : (
                  <GlassButton size="sm" variant="primary" onClick={() => handleAddKey(provider)}>
                    {t('settings.apiKey')}
                  </GlassButton>
                )}
              </ButtonGroup>
            </ProviderRow>
          );
        })}
      </ProviderList>

      <AddButton>
        <GlassButton size="sm" onClick={handleOpenCustomModal}>
          + {t('settings.customProvider')}
        </GlassButton>
      </AddButton>

      {/* Key Input Modal */}
      <GlassModal
        open={keyModalOpen}
        onClose={closeAllModals}
        title={`${t('settings.apiKey')} - ${selectedProvider?.name || ''}`}
      >
        <GlassInput
          id="api-key-input"
          label={t('settings.apiKey')}
          type="password"
          value={keyValue}
          onChange={(e) => setKeyValue(e.target.value)}
          placeholder="sk-..."
        />
        <ModalActions>
          <GlassButton onClick={closeAllModals}>{t('app.cancel')}</GlassButton>
          <GlassButton variant="primary" onClick={handleSaveKey} disabled={!keyValue.trim()}>
            {t('app.save')}
          </GlassButton>
        </ModalActions>
      </GlassModal>

      {/* Confirm Change Modal */}
      <GlassModal
        open={confirmModalOpen}
        onClose={closeAllModals}
        title={t('settings.apiKeyChange')}
      >
        <p>{t('settings.apiKeyChangeConfirm')}</p>
        <ModalActions>
          <GlassButton onClick={closeAllModals}>{t('app.cancel')}</GlassButton>
          <GlassButton variant="primary" onClick={handleConfirmChange}>
            {t('app.confirm')}
          </GlassButton>
        </ModalActions>
      </GlassModal>

      {/* Confirm Delete Modal */}
      <GlassModal
        open={deleteModalOpen}
        onClose={closeAllModals}
        title={t('settings.apiKeyDelete')}
      >
        <p>{t('settings.apiKeyDeleteConfirm')}</p>
        <ModalActions>
          <GlassButton onClick={closeAllModals}>{t('app.cancel')}</GlassButton>
          <GlassButton variant="danger" onClick={handleConfirmDelete}>
            {t('app.delete')}
          </GlassButton>
        </ModalActions>
      </GlassModal>

      {/* Custom Provider Modal */}
      <GlassModal
        open={customModalOpen}
        onClose={closeAllModals}
        title={t('settings.customProvider')}
      >
        <GlassInput
          id="custom-name"
          label="Name"
          value={customName}
          onChange={(e) => setCustomName(e.target.value)}
          placeholder="My Provider"
        />
        <FormField>
          <GlassInput
            id="custom-base-url"
            label="Base URL (Endpoint)"
            value={customBaseUrl}
            onChange={(e) => setCustomBaseUrl(e.target.value)}
            placeholder="https://api.example.com/v1"
          />
        </FormField>
        <FormField>
          <FieldLabel htmlFor="custom-type">API-Typ</FieldLabel>
          <StyledSelect
            id="custom-type"
            value={customType}
            onChange={(e) => setCustomType(e.target.value)}
          >
            <option value="openai">OpenAI-kompatibel</option>
            <option value="anthropic">Anthropic</option>
            <option value="google">Google Gemini</option>
          </StyledSelect>
        </FormField>
        <FormField>
          <GlassInput
            id="custom-model-id"
            label="Model ID"
            value={customModelId}
            onChange={(e) => setCustomModelId(e.target.value)}
            placeholder="gpt-4o, claude-3-opus, etc."
          />
        </FormField>
        <FormField>
          <GlassInput
            id="custom-model-name"
            label="Model Name (optional)"
            value={customModelName}
            onChange={(e) => setCustomModelName(e.target.value)}
            placeholder="My Custom Model"
          />
        </FormField>
        <FormField>
          <GlassInput
            id="custom-api-key"
            label={t('settings.apiKey')}
            type="password"
            value={customApiKey}
            onChange={(e) => setCustomApiKey(e.target.value)}
            placeholder="sk-..."
          />
        </FormField>
        <FormField>
          <GlassInput
            id="custom-health-check-url"
            label={t('settings.healthCheckUrl')}
            value={customHealthCheckUrl}
            onChange={(e) => setCustomHealthCheckUrl(e.target.value)}
            placeholder="https://api.example.com/health"
          />
        </FormField>
        <ModalActions>
          <GlassButton onClick={closeAllModals}>{t('app.cancel')}</GlassButton>
          <GlassButton variant="primary" onClick={handleSaveCustom} disabled={!customValid}>
            {t('app.save')}
          </GlassButton>
        </ModalActions>
      </GlassModal>
    </>
  );
};

ProviderSettings.displayName = 'ProviderSettings';
