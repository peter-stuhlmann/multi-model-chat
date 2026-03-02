import React, { useState, useEffect, useRef, useCallback } from 'react';
import styled from 'styled-components';
import { useTranslation } from 'react-i18next';
import { v4 as uuidv4 } from 'uuid';
import { GlassCard, GlassButton } from '@/components/ui';
import { useSettingsStore, type ThemeMode, type TtsProvider, type TtsGender } from '@/stores/settingsStore';
import { useTokenStore } from '@/stores/tokenStore';
import { useChatStore } from '@/stores/chatStore';
import { useToastStore } from '@/stores/toastStore';
import { LanguageSelector } from './LanguageSelector';
import { ProviderSettings, ProviderInfo } from './ProviderSettings';
import { LockSettings } from './LockSettings';
import { CurrencyTabSelector } from './CurrencyTabSelector';
import { ExportModal } from './ExportModal';
import { UpdateBanner } from './UpdateBanner';

const FALLBACK_PROVIDERS: ProviderInfo[] = [
  { id: 'openai', name: 'OpenAI', type: 'openai', hasKey: false },
  { id: 'anthropic', name: 'Anthropic', type: 'anthropic', hasKey: false },
  { id: 'google', name: 'Google', type: 'google', hasKey: false },
  { id: 'groq', name: 'Groq', type: 'groq', hasKey: false },
  { id: 'elevenlabs', name: 'ElevenLabs', type: 'elevenlabs', hasKey: false },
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

const ToggleHint = styled.p`
  font-size: ${({ theme }) => theme.typography.sizes.xs};
  color: ${({ theme }) => theme.colors.textMuted};
  margin: ${({ theme }) => `${theme.spacing.xs} 0 0`};
  line-height: 1.4;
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

const StyledTextArea = styled.textarea`
  width: 100%;
  min-height: 80px;
  max-height: 200px;
  resize: vertical;
  padding: ${({ theme }) => `${theme.spacing.sm} ${theme.spacing.md}`};
  border-radius: ${({ theme }) => theme.borderRadius.sm};
  border: 1px solid ${({ theme }) => theme.glass.border};
  background: ${({ theme }) => theme.glass.background};
  color: ${({ theme }) => theme.colors.text};
  font-family: ${({ theme }) => theme.typography.fontFamily};
  font-size: ${({ theme }) => theme.typography.sizes.sm};
  line-height: 1.5;
  outline: none;

  &:focus-visible {
    border-color: ${({ theme }) => theme.colors.primary};
  }

  &::placeholder {
    color: ${({ theme }) => theme.colors.textMuted};
  }
`;

const DataButtonGroup = styled.div`
  display: flex;
  gap: ${({ theme }) => theme.spacing.sm};
`;

const BudgetList = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.sm};
`;

const BudgetRow = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.sm};
`;

const BudgetProviderName = styled.span`
  min-width: 90px;
  font-size: ${({ theme }) => theme.typography.sizes.sm};
  font-weight: ${({ theme }) => theme.typography.weights.medium};
  color: ${({ theme }) => theme.colors.text};
  text-transform: capitalize;
`;

const BudgetInput = styled.input`
  flex: 1;
  padding: ${({ theme }) => `${theme.spacing.xs} ${theme.spacing.sm}`};
  border-radius: ${({ theme }) => theme.borderRadius.sm};
  border: 1px solid ${({ theme }) => theme.glass.border};
  background: ${({ theme }) => theme.glass.background};
  color: ${({ theme }) => theme.colors.text};
  font-family: ${({ theme }) => theme.typography.fontFamily};
  font-size: ${({ theme }) => theme.typography.sizes.sm};
  font-variant-numeric: tabular-nums;
  outline: none;
  width: 100px;

  &:focus-visible {
    border-color: ${({ theme }) => theme.colors.primary};
  }

  &::placeholder {
    color: ${({ theme }) => theme.colors.textMuted};
  }
`;

const BudgetInputLabel = styled.span`
  font-size: ${({ theme }) => theme.typography.sizes.xs};
  color: ${({ theme }) => theme.colors.textMuted};
  white-space: nowrap;
`;

interface AudioDevice {
  deviceId: string;
  label: string;
}

export const SettingsView: React.FC = () => {
  const { t } = useTranslation();
  const {
    theme,
    setTheme,
    threeBackground,
    setThreeBackground,
    voiceEnabled,
    setVoiceEnabled,
    microphoneDeviceId,
    setMicrophoneDeviceId,
    autoTitle,
    setAutoTitle,
    autoSummarize,
    setAutoSummarize,
    globalSystemPrompt,
    setGlobalSystemPrompt,
  } = useSettingsStore();

  const ttsProvider = useSettingsStore((s) => s.ttsProvider);
  const setTtsProvider = useSettingsStore((s) => s.setTtsProvider);
  const ttsGender = useSettingsStore((s) => s.ttsGender);
  const setTtsGender = useSettingsStore((s) => s.setTtsGender);
  const autoReadAloud = useSettingsStore((s) => s.autoReadAloud);
  const setAutoReadAloud = useSettingsStore((s) => s.setAutoReadAloud);

  const { budgets, updateBudget } = useTokenStore();
  const [providers, setProviders] = useState<ProviderInfo[]>(FALLBACK_PROVIDERS);
  const [audioDevices, setAudioDevices] = useState<AudioDevice[]>([]);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load providers from IPC
  useEffect(() => {
    async function loadProviders() {
      if (!window.electronAPI) return;
      try {
        const list = await window.electronAPI.providerList();
        setProviders(
          list.map((p) => ({
            id: p.id,
            name: p.name,
            type: p.type,
            hasKey: p.hasKey,
          }))
        );
      } catch {
        // Fallback to static list
      }
    }
    loadProviders();
  }, []);

  useEffect(() => {
    async function loadDevices() {
      try {
        await navigator.mediaDevices.getUserMedia({ audio: true }).then((s) =>
          s.getTracks().forEach((t) => t.stop())
        );
        const devices = await navigator.mediaDevices.enumerateDevices();
        setAudioDevices(
          devices
            .filter((d) => d.kind === 'audioinput')
            .map((d, i) => ({
              deviceId: d.deviceId,
              label: d.label || `${t('settings.microphone')} ${i + 1}`,
            }))
        );
      } catch {
        // Permission denied or no devices
      }
    }
    loadDevices();
  }, [t]);

  const hasOpenAIKey = providers.some((p: any) => p.id === 'openai' && p.hasKey);
  const hasElevenLabsKey = providers.some((p: any) => p.id === 'elevenlabs' && p.hasKey);
  const hasGroqKey = providers.some((p: any) => p.id === 'groq' && p.hasKey);
  const hasGoogleKey = providers.some((p: any) => p.id === 'google' && p.hasKey);

  const handleSaveKey = async (providerId: string, key: string) => {
    if (window.electronAPI) {
      try {
        await window.electronAPI.providerSaveKey(providerId, key);
      } catch {
        // Silent fail
      }
    }
    setProviders((prev) =>
      prev.map((p) => (p.id === providerId ? { ...p, hasKey: true } : p))
    );
  };

  const handleDeleteKey = async (providerId: string) => {
    if (window.electronAPI) {
      try {
        await window.electronAPI.providerDeleteKey(providerId);
      } catch {
        // Silent fail
      }
    }
    setProviders((prev) =>
      prev.map((p) => (p.id === providerId ? { ...p, hasKey: false } : p))
    );
  };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const processImportedChats = useCallback((validChats: any[], errorFiles: string[]) => {
    const store = useChatStore.getState();
    let importedCount = 0;

    const newChats = [...store.chats];
    const newMessages = [...store.messages];

    for (const data of validChats) {
      const newChatId = uuidv4();
      newChats.unshift({
        id: newChatId,
        title: data.chat?.title || null,
        providerId: null,
        modelId: null,
        updatedAt: Date.now(),
      });

      if (Array.isArray(data.messages)) {
        for (const m of data.messages) {
          newMessages.push({
            id: uuidv4(),
            chatId: newChatId,
            role: m.role || 'user',
            content: m.content || '',
            tokensInput: m.tokensInput ?? 0,
            tokensOutput: m.tokensOutput ?? 0,
            cost: m.cost ?? 0,
            createdAt: typeof m.createdAt === 'string'
              ? new Date(m.createdAt).getTime()
              : (m.createdAt || Date.now()),
            modelId: m.modelId || undefined,
          });
        }
      }
      importedCount++;
    }

    store.setChats(newChats);
    store.setMessages(newMessages);

    if (importedCount > 0) {
      useToastStore.getState().addToast({
        type: 'success',
        message: t('settings.importSuccess', { count: importedCount }),
      });
    }
    if (errorFiles.length > 0) {
      useToastStore.getState().addToast({
        type: 'error',
        message: t('settings.importFailed', { count: errorFiles.length }),
      });
    }
  }, [t]);

  const handleImport = useCallback(async () => {
    if (window.electronAPI?.dataImportOpen) {
      const result = await window.electronAPI.dataImportOpen();
      if (result.canceled) return;
      processImportedChats(result.chats, result.errors);
    } else {
      // Web fallback — trigger hidden file input
      fileInputRef.current?.click();
    }
  }, [processImportedChats]);

  const handleFileInputChange = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const validChats: unknown[] = [];
    const errors: string[] = [];

    for (const file of Array.from(files)) {
      try {
        const text = await file.text();
        const data = JSON.parse(text);
        if (
          data.chat &&
          typeof data.chat === 'object' &&
          Array.isArray(data.messages) &&
          data.messages.every((m: Record<string, unknown>) =>
            typeof m.role === 'string' && typeof m.content === 'string'
          )
        ) {
          validChats.push(data);
        } else {
          errors.push(file.name);
        }
      } catch {
        errors.push(file.name);
      }
    }

    processImportedChats(validChats, errors);
    // Reset input so the same file can be selected again
    e.target.value = '';
  }, [processImportedChats]);

  const themeButtons: { mode: ThemeMode; label: string }[] = [
    { mode: 'light', label: t('settings.themeLight') },
    { mode: 'dark', label: t('settings.themeDark') },
    { mode: 'system', label: t('settings.themeSystem') },
  ];

  return (
    <Container>
      <Title>{t('settings.title')}</Title>

      <UpdateBanner />

      {/* Language Section */}
      <SectionCard>
        <SectionTitle>{t('settings.language')}</SectionTitle>
        <LanguageSelector />
      </SectionCard>

      {/* Currency Section */}
      <SectionCard>
        <SectionTitle>{t('currency.title')}</SectionTitle>
        <CurrencyTabSelector />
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
          onAddCustom={(newProvider) => {
            setProviders((prev) => [...prev, newProvider]);
          }}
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

      {/* Auto Title Section */}
      <SectionCard>
        <ToggleRow>
          <ToggleLabel>{t('settings.autoTitle')}</ToggleLabel>
          <Toggle
            $active={autoTitle}
            onClick={() => setAutoTitle(!autoTitle)}
            role="switch"
            aria-checked={autoTitle}
            aria-label={t('settings.autoTitle')}
          />
        </ToggleRow>
        <ToggleHint>
          {autoTitle ? t('settings.autoTitleOnHint') : t('settings.autoTitleOffHint')}
        </ToggleHint>
      </SectionCard>

      {/* Auto Summarize Section */}
      <SectionCard>
        <ToggleRow>
          <ToggleLabel>{t('settings.autoSummarize')}</ToggleLabel>
          <Toggle
            $active={autoSummarize}
            onClick={() => setAutoSummarize(!autoSummarize)}
            role="switch"
            aria-checked={autoSummarize}
            aria-label={t('settings.autoSummarize')}
          />
        </ToggleRow>
        <ToggleHint>
          {autoSummarize ? t('settings.autoSummarizeOnHint') : t('settings.autoSummarizeOffHint')}
        </ToggleHint>
      </SectionCard>

      {/* System Prompt Section */}
      <SectionCard>
        <SectionTitle>{t('settings.globalSystemPrompt')}</SectionTitle>
        <StyledTextArea
          value={globalSystemPrompt}
          onChange={(e) => setGlobalSystemPrompt(e.target.value)}
          placeholder={t('settings.globalSystemPromptPlaceholder')}
          aria-label={t('settings.globalSystemPrompt')}
          rows={4}
        />
        <ToggleHint>{t('settings.globalSystemPromptHint')}</ToggleHint>
      </SectionCard>

      {/* Voice Section */}
      <SectionCard>
        <SectionTitle>{t('settings.voice')}</SectionTitle>
        <ToggleRow>
          <ToggleLabel>{t('settings.voiceEnabled')}</ToggleLabel>
          <Toggle
            $active={voiceEnabled}
            onClick={() => setVoiceEnabled(!voiceEnabled)}
            role="switch"
            aria-checked={voiceEnabled}
            aria-label={t('settings.voice')}
          />
        </ToggleRow>
        {voiceEnabled && audioDevices.length > 0 && (
          <>
            <SectionTitle style={{ marginTop: '12px', fontSize: '0.875rem' }}>
              {t('settings.microphone')}
            </SectionTitle>
            <StyledSelect
              value={microphoneDeviceId}
              onChange={(e) => setMicrophoneDeviceId(e.target.value)}
              aria-label={t('settings.microphone')}
            >
              <option value="">{t('settings.micDefault')}</option>
              {audioDevices.map((d) => (
                <option key={d.deviceId} value={d.deviceId}>
                  {d.label}
                </option>
              ))}
            </StyledSelect>
          </>
        )}

        {/* TTS Provider Selection */}
        <SectionTitle style={{ marginTop: '12px', fontSize: '0.875rem' }}>
          {t('settings.ttsProvider')}
        </SectionTitle>
        <StyledSelect
          value={ttsProvider}
          onChange={(e) => setTtsProvider(e.target.value as TtsProvider)}
          aria-label={t('settings.ttsProvider')}
        >
          <option value="auto">{t('settings.ttsProviderAuto')}</option>
          <option value="openai" disabled={!hasOpenAIKey}>OpenAI{!hasOpenAIKey ? ` — ${t('settings.ttsRequiresKey')}` : ''}</option>
          <option value="elevenlabs" disabled={!hasElevenLabsKey}>ElevenLabs{!hasElevenLabsKey ? ` — ${t('settings.ttsRequiresKey')}` : ''}</option>
          <option value="groq" disabled={!hasGroqKey}>Groq{!hasGroqKey ? ` — ${t('settings.ttsRequiresKey')}` : ''}</option>
          <option value="google" disabled={!hasGoogleKey}>Google{!hasGoogleKey ? ` — ${t('settings.ttsRequiresKey')}` : ''}</option>
        </StyledSelect>

        {/* Gender Selection (only when not auto) */}
        {ttsProvider !== 'auto' && (
          <>
            <SectionTitle style={{ marginTop: '12px', fontSize: '0.875rem' }}>
              {t('settings.ttsGender')}
            </SectionTitle>
            <StyledSelect
              value={ttsGender}
              onChange={(e) => setTtsGender(e.target.value as TtsGender)}
              aria-label={t('settings.ttsGender')}
            >
              <option value="female">{t('settings.ttsGenderFemale')}</option>
              <option value="male">{t('settings.ttsGenderMale')}</option>
            </StyledSelect>
          </>
        )}

        {/* Auto Read Aloud */}
        <div style={{ marginTop: '12px' }}>
          <ToggleRow>
            <ToggleLabel>{t('settings.autoReadAloud')}</ToggleLabel>
            <Toggle
              $active={autoReadAloud}
              onClick={() => setAutoReadAloud(!autoReadAloud)}
              role="switch"
              aria-checked={autoReadAloud}
              aria-label={t('settings.autoReadAloud')}
            />
          </ToggleRow>
          <ToggleHint>
            {autoReadAloud ? t('settings.autoReadAloudOnHint') : t('settings.autoReadAloudOffHint')}
          </ToggleHint>
        </div>
      </SectionCard>

      {/* Budget Section */}
      <SectionCard>
        <SectionTitle>{t('settings.budgetPerProvider')}</SectionTitle>
        <BudgetList>
          {providers.map((provider) => {
            const budget = budgets.find((b) => b.providerId === provider.id);
            return (
              <BudgetRow key={provider.id}>
                <BudgetProviderName>{provider.name}</BudgetProviderName>
                <BudgetInputLabel>{t('settings.budgetMonthlyLimit')}</BudgetInputLabel>
                <BudgetInput
                  type="number"
                  min="0"
                  step="1"
                  placeholder="0"
                  value={budget?.monthlyLimit || ''}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value);
                    updateBudget(provider.id, {
                      monthlyLimit: isNaN(val) ? 0 : val,
                    });
                  }}
                  aria-label={`${provider.name} ${t('settings.budgetMonthlyLimit')}`}
                />
                <BudgetInputLabel>{t('settings.budgetWarningAt')}</BudgetInputLabel>
                <BudgetInput
                  type="number"
                  min="0"
                  max="100"
                  step="5"
                  placeholder="80"
                  value={budget ? Math.round(budget.warningThreshold * 100) : ''}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value);
                    updateBudget(provider.id, {
                      warningThreshold: isNaN(val) ? 0.8 : val / 100,
                    });
                  }}
                  aria-label={`${provider.name} ${t('settings.budgetWarningAt')}`}
                  style={{ width: '70px' }}
                />
              </BudgetRow>
            );
          })}
        </BudgetList>
      </SectionCard>

      {/* Data Section */}
      <SectionCard>
        <SectionTitle>{t('settings.dataSection')}</SectionTitle>
        <DataButtonGroup>
          <GlassButton onClick={() => setExportModalOpen(true)}>
            {t('settings.dataExport')}
          </GlassButton>
          <GlassButton onClick={handleImport}>
            {t('settings.dataImport')}
          </GlassButton>
        </DataButtonGroup>
        <input
          ref={fileInputRef}
          type="file"
          accept=".json"
          multiple
          style={{ display: 'none' }}
          onChange={handleFileInputChange}
        />
      </SectionCard>

      <ExportModal open={exportModalOpen} onClose={() => setExportModalOpen(false)} />
    </Container>
  );
};

SettingsView.displayName = 'SettingsView';
