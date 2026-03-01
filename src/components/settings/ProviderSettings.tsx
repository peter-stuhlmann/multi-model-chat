import React, { useState } from 'react';
import styled from 'styled-components';
import { useTranslation } from 'react-i18next';
import { GlassButton, GlassInput, GlassModal } from '@/components/ui';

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
  padding: ${({ theme }) => `2px ${theme.spacing.sm}`};
  border-radius: ${({ theme }) => theme.borderRadius.full};
  background: ${({ $hasKey, theme }) =>
    $hasKey ? theme.colors.success + '20' : theme.colors.warning + '20'};
  color: ${({ $hasKey, theme }) =>
    $hasKey ? theme.colors.success : theme.colors.warning};
  font-weight: ${({ theme }) => theme.typography.weights.medium};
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

export const ProviderSettings: React.FC<ProviderSettingsProps> = ({
  providers,
  onSaveKey,
  onDeleteKey,
}) => {
  const { t } = useTranslation();
  const [keyModalOpen, setKeyModalOpen] = useState(false);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState<ProviderInfo | null>(null);
  const [keyValue, setKeyValue] = useState('');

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
    setKeyValue('');
    setSelectedProvider(null);
  };

  return (
    <>
      <ProviderList>
        {providers.map((provider) => (
          <ProviderRow key={provider.id}>
            <ProviderInfo_>
              <div>
                <ProviderName>{provider.name}</ProviderName>
                <ProviderType> ({provider.type})</ProviderType>
              </div>
              <KeyBadge $hasKey={provider.hasKey}>
                {provider.hasKey
                  ? t('settings.apiKeySet')
                  : t('settings.apiKeyNotSet')}
              </KeyBadge>
            </ProviderInfo_>
            <ButtonGroup>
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
        ))}
      </ProviderList>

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
    </>
  );
};

ProviderSettings.displayName = 'ProviderSettings';
