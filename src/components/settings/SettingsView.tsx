import React, { useState } from 'react';
import styled from 'styled-components';
import { useTranslation } from 'react-i18next';
import { GlassCard, GlassButton } from '@/components/ui';
import { useSettingsStore, ThemeMode } from '@/stores/settingsStore';
import { LanguageSelector } from './LanguageSelector';
import { ProviderSettings, ProviderInfo } from './ProviderSettings';
import { LockSettings } from './LockSettings';

const HARDCODED_PROVIDERS: ProviderInfo[] = [
  { id: 'openai', name: 'OpenAI', type: 'openai', hasKey: false },
  { id: 'anthropic', name: 'Anthropic', type: 'anthropic', hasKey: false },
  { id: 'google', name: 'Google AI', type: 'google', hasKey: false },
  { id: 'mistral', name: 'Mistral', type: 'mistral', hasKey: false },
  { id: 'ollama', name: 'Ollama (Local)', type: 'ollama', hasKey: false },
];

const Container = styled.div`
  max-width: 700px;
  margin: 0 auto;
  padding: ${({ theme }) => theme.spacing.lg};
  overflow-y: auto;
  height: 100%;
`;

const Title = styled.h1`
  font-size: ${({ theme }) => theme.typography.sizes.h2};
  font-weight: ${({ theme }) => theme.typography.weights.bold};
  color: ${({ theme }) => theme.colors.text};
  margin: 0 0 ${({ theme }) => theme.spacing.lg};
`;

const SectionTitle = styled.h2`
  font-size: ${({ theme }) => theme.typography.sizes.lg};
  font-weight: ${({ theme }) => theme.typography.weights.semibold};
  color: ${({ theme }) => theme.colors.text};
  margin: 0 0 ${({ theme }) => theme.spacing.sm};
`;

const SectionCard = styled(GlassCard)`
  margin-bottom: ${({ theme }) => theme.spacing.md};
`;

const ThemeButtonGroup = styled.div`
  display: flex;
  gap: ${({ theme }) => theme.spacing.sm};
`;

const ToggleRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
`;

const ToggleLabel = styled.span`
  font-size: ${({ theme }) => theme.typography.sizes.md};
  color: ${({ theme }) => theme.colors.text};
`;

const Toggle = styled.button<{ $active: boolean }>`
  width: 48px;
  height: 26px;
  border-radius: 13px;
  border: 1px solid ${({ theme }) => theme.glass.border};
  background: ${({ $active, theme }) =>
    $active ? theme.colors.primary : theme.glass.background};
  position: relative;
  cursor: pointer;
  transition: all ${({ theme }) => theme.transitions.fast};
  padding: 0;

  &::after {
    content: '';
    position: absolute;
    top: 2px;
    left: ${({ $active }) => ($active ? '22px' : '2px')};
    width: 20px;
    height: 20px;
    border-radius: 50%;
    background: white;
    transition: left ${({ theme }) => theme.transitions.fast};
  }
`;

const DataButtonGroup = styled.div`
  display: flex;
  gap: ${({ theme }) => theme.spacing.sm};
`;

export const SettingsView: React.FC = () => {
  const { t } = useTranslation();
  const {
    theme,
    setTheme,
    threeBackground,
    setThreeBackground,
    voiceEnabled,
    setVoiceEnabled,
  } = useSettingsStore();

  const [providers, setProviders] = useState<ProviderInfo[]>(HARDCODED_PROVIDERS);

  const handleSaveKey = (providerId: string, _key: string) => {
    setProviders((prev) =>
      prev.map((p) => (p.id === providerId ? { ...p, hasKey: true } : p))
    );
    // In real app, would call IPC to save key securely
  };

  const handleDeleteKey = (providerId: string) => {
    setProviders((prev) =>
      prev.map((p) => (p.id === providerId ? { ...p, hasKey: false } : p))
    );
    // In real app, would call IPC to delete key
  };

  const themeButtons: { mode: ThemeMode; label: string }[] = [
    { mode: 'light', label: t('settings.themeLight') },
    { mode: 'dark', label: t('settings.themeDark') },
    { mode: 'system', label: t('settings.themeSystem') },
  ];

  return (
    <Container>
      <Title>{t('settings.title')}</Title>

      {/* Language Section */}
      <SectionCard>
        <SectionTitle>{t('settings.language')}</SectionTitle>
        <LanguageSelector />
      </SectionCard>

      {/* Theme Section */}
      <SectionCard>
        <SectionTitle>{t('settings.theme')}</SectionTitle>
        <ThemeButtonGroup>
          {themeButtons.map((btn) => (
            <GlassButton
              key={btn.mode}
              variant={theme === btn.mode ? 'primary' : 'secondary'}
              onClick={() => setTheme(btn.mode)}
            >
              {btn.label}
            </GlassButton>
          ))}
        </ThemeButtonGroup>
      </SectionCard>

      {/* AI Providers Section */}
      <SectionCard>
        <SectionTitle>{t('settings.providers')}</SectionTitle>
        <ProviderSettings
          providers={providers}
          onSaveKey={handleSaveKey}
          onDeleteKey={handleDeleteKey}
        />
      </SectionCard>

      {/* Lock Screen Section */}
      <SectionCard>
        <SectionTitle>{t('settings.lockScreen')}</SectionTitle>
        <LockSettings />
      </SectionCard>

      {/* 3D Background Section */}
      <SectionCard>
        <ToggleRow>
          <ToggleLabel>{t('settings.threeBackground')}</ToggleLabel>
          <Toggle
            $active={threeBackground}
            onClick={() => setThreeBackground(!threeBackground)}
            role="switch"
            aria-checked={threeBackground}
            aria-label={t('settings.threeBackground')}
          />
        </ToggleRow>
      </SectionCard>

      {/* Voice Section */}
      <SectionCard>
        <ToggleRow>
          <ToggleLabel>{t('settings.voice')}</ToggleLabel>
          <Toggle
            $active={voiceEnabled}
            onClick={() => setVoiceEnabled(!voiceEnabled)}
            role="switch"
            aria-checked={voiceEnabled}
            aria-label={t('settings.voice')}
          />
        </ToggleRow>
      </SectionCard>

      {/* Data Section */}
      <SectionCard>
        <SectionTitle>Data</SectionTitle>
        <DataButtonGroup>
          <GlassButton>{t('settings.dataExport')}</GlassButton>
          <GlassButton>{t('settings.dataImport')}</GlassButton>
        </DataButtonGroup>
      </SectionCard>
    </Container>
  );
};

SettingsView.displayName = 'SettingsView';
