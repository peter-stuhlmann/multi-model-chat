import React, { useEffect, useCallback, useState } from 'react';
import styled from 'styled-components';
import { ThemeProvider } from 'styled-components';
import { I18nextProvider, useTranslation } from 'react-i18next';
import { GlobalStyles } from '@/styles/GlobalStyles';
import { useTheme } from '@/hooks/useTheme';
import { useChat } from '@/hooks/useChat';
import { useVoice } from '@/hooks/useVoice';
import { useConnectivity } from '@/hooks/useConnectivity';
import { useUIStore } from '@/stores/uiStore';
import { useSettingsStore } from '@/stores/settingsStore';
import { isRTL } from '@/i18n';
import { verifyCredential } from '@/utils/crypto';
import { useHealthStore } from '@/stores/healthStore';
import i18n from '@/i18n';
import { AppLayout } from '@/components/layout/AppLayout';
import { Sidebar } from '@/components/sidebar/Sidebar';
import { ChatArea } from '@/components/chat/ChatArea';
import { SettingsView } from '@/components/settings/SettingsView';
import { DashboardView } from '@/components/dashboard/DashboardView';
import { AboutView } from '@/components/about/AboutView';
import { CompareView } from '@/components/chat/CompareView';
import { MediaPoolView } from '@/components/media/MediaPoolView';
import { LockScreen } from '@/components/lock/LockScreen';
import { GlassModal, GlassButton, ToastContainer, ShortcutsModal } from '@/components/ui';

type View = 'chat' | 'settings' | 'dashboard' | 'about' | 'compare' | 'media';

const ConfirmText = styled.p`
  font-size: ${({ theme }) => theme.typography.sizes.md};
  color: ${({ theme }) => theme.colors.text};
  margin: 0 0 ${({ theme }) => theme.spacing.lg};
  line-height: 1.5;
`;

const ConfirmActions = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: ${({ theme }) => theme.spacing.sm};
`;

const AppContent: React.FC = () => {
  const { theme } = useTheme();
  const language = useSettingsStore((s) => s.language);
  const { t, i18n: i18nInstance } = useTranslation();
  const {
    chats,
    activeMessages,
    isStreaming,
    streamingContent,
    createChat,
    forkChat,
    sendMessage,
    selectChat,
    renameChat,
    setChatSystemPrompt,
    addTag,
    removeTag,
    deleteChat,
    abortStream,
    summarizeContext,
    exportChat,
    isExporting,
    setSpeakRef,
    isGeneratingImage,
  } = useChat();
  const { isListening, transcript, startListening, stopListening, speak, isSpeaking, stopSpeaking, exportAudio, isExportingAudio, canExportAudio } = useVoice();
  useConnectivity();

  // Connect speak function to useChat's ref for auto-read-aloud
  useEffect(() => {
    setSpeakRef(speak);
    return () => setSpeakRef(null);
  }, [speak, setSpeakRef]);
  const activeChatId = useUIStore((s) => s.activeChatId);
  const isLocked = useUIStore((s) => s.isLocked);
  const searchQuery = useUIStore((s) => s.searchQuery);
  const setSearchQuery = useUIStore((s) => s.setSearchQuery);
  const lockScreen = useSettingsStore((s) => s.lockScreen);

  // Simple view state: default to chat
  const [view, setView] = React.useState<View>('chat');
  const [lockError, setLockError] = React.useState<string | undefined>();
  const [deleteChatId, setDeleteChatId] = useState<string | null>(null);
  const [showShortcuts, setShowShortcuts] = useState(false);

  const handleUnlock = async (credential: string) => {
    if (!credential.length) {
      setLockError(t('lock.wrongCredential'));
      return;
    }

    const { credentialHash, masterPasswordHash } = lockScreen;

    // If no hashes stored yet (legacy/first-time), accept any non-empty credential
    if (!credentialHash) {
      useUIStore.getState().setLocked(false);
      setLockError(undefined);
      return;
    }

    const [matchCredential, matchMaster] = await Promise.all([
      verifyCredential(credential, credentialHash),
      masterPasswordHash ? verifyCredential(credential, masterPasswordHash) : Promise.resolve(false),
    ]);

    if (matchCredential || matchMaster) {
      useUIStore.getState().setLocked(false);
      setLockError(undefined);
    } else {
      setLockError(t('lock.wrongCredential'));
    }
  };

  // Auto health-check on mount + 60s interval
  useEffect(() => {
    async function runHealthChecks() {
      if (!window.electronAPI) return;
      try {
        const providers = await window.electronAPI.providerList();
        useHealthStore.getState().checkAllProviders(providers.map((p) => p.id));
      } catch {
        // Silent fail
      }
    }
    runHealthChecks();
    const interval = setInterval(runHealthChecks, 60_000);
    return () => clearInterval(interval);
  }, []);

  // Update html lang and dir attributes
  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = isRTL(language) ? 'rtl' : 'ltr';
  }, [language]);

  // Sync i18n language
  useEffect(() => {
    if (i18nInstance.language !== language) {
      i18nInstance.changeLanguage(language);
    }
  }, [language, i18nInstance]);

  // Global keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (isLocked) return;
      const ctrl = e.ctrlKey || e.metaKey;

      // Ctrl+N → New chat
      if (ctrl && e.key === 'n') {
        e.preventDefault();
        handleNewChat();
        return;
      }
      // Ctrl+, → Settings
      if (ctrl && e.key === ',') {
        e.preventDefault();
        setView('settings');
        return;
      }
      // Ctrl+/ → Shortcuts help
      if (ctrl && e.key === '/') {
        e.preventDefault();
        setShowShortcuts((prev) => !prev);
        return;
      }
      // Ctrl+K → Focus search
      if (ctrl && e.key === 'k') {
        e.preventDefault();
        const searchInput = document.querySelector<HTMLInputElement>('[data-search-input]');
        searchInput?.focus();
        return;
      }
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [isLocked]); // eslint-disable-line react-hooks/exhaustive-deps

  // Filter chats by search query
  const filteredChats = chats
    .filter((c) => {
      if (!searchQuery) return true;
      return (c.title || '').toLowerCase().includes(searchQuery.toLowerCase());
    })
    .map((c) => ({
      id: c.id,
      title: c.title || 'New Chat',
      updatedAt: c.updatedAt,
      tags: c.tags,
    }));

  const handleNewChat = () => {
    createChat();
    setView('chat');
  };

  const handleSelectChat = (id: string) => {
    selectChat(id);
    setView('chat');
  };

  const handleToggleRecording = useCallback(() => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  }, [isListening, startListening, stopListening]);

  const handleDeleteRequest = useCallback((id: string) => {
    setDeleteChatId(id);
  }, []);

  const handleDeleteConfirm = useCallback(() => {
    if (deleteChatId) {
      deleteChat(deleteChatId);
      setDeleteChatId(null);
    }
  }, [deleteChatId, deleteChat]);

  // Render the main view
  const renderMainView = () => {
    if (view === 'settings') return <SettingsView />;
    if (view === 'dashboard') return <DashboardView />;
    if (view === 'about') return <AboutView />;
    if (view === 'compare') return <CompareView onBack={() => setView('chat')} />;
    if (view === 'media') return <MediaPoolView />;

    const activeChat = chats.find((c) => c.id === activeChatId);
    const globalSystemPrompt = useSettingsStore.getState().globalSystemPrompt;

    return (
      <ChatArea
        messages={activeMessages.map((m) => ({
          id: m.id,
          role: m.role,
          content: m.content,
          tokensInput: m.tokensInput,
          tokensOutput: m.tokensOutput,
          cost: m.cost,
          createdAt: m.createdAt,
          modelId: m.modelId,
          attachments: m.attachments,
        }))}
        isLoading={isStreaming}
        streamingContent={streamingContent}
        onSend={sendMessage}
        onAbort={abortStream}
        onSummarize={summarizeContext}
        onExport={exportChat}
        isExporting={isExporting}
        chatId={activeChatId}
        chatSystemPrompt={activeChat?.systemPrompt}
        globalSystemPrompt={globalSystemPrompt}
        onSaveChatPrompt={setChatSystemPrompt}
        onFork={forkChat}
        onCompare={() => setView('compare')}
        isRecording={isListening}
        onToggleRecording={handleToggleRecording}
        voiceTranscript={transcript}
        onSpeak={speak}
        isSpeaking={isSpeaking}
        onStopSpeaking={stopSpeaking}
        onExportAudio={exportAudio}
        isExportingAudio={isExportingAudio}
        canExportAudio={canExportAudio}
        isGeneratingImage={isGeneratingImage}
      />
    );
  };

  return (
    <ThemeProvider theme={theme}>
      <GlobalStyles />
      <AppLayout onAbout={() => setView('about')} onMedia={() => setView('media')}>
        <Sidebar
          chats={filteredChats}
          activeChatId={activeChatId || undefined}
          onNewChat={handleNewChat}
          onSelectChat={handleSelectChat}
          onDeleteChat={handleDeleteRequest}
          onRenameChat={renameChat}
          onAddTag={addTag}
          onRemoveTag={removeTag}
          onSearch={setSearchQuery}
          onSettings={() => setView('settings')}
          onDashboard={() => setView('dashboard')}
          onMedia={() => setView('media')}
          onLock={() => useUIStore.getState().setLocked(true)}
        />
        {renderMainView()}
      </AppLayout>
      <GlassModal
        open={deleteChatId !== null}
        onClose={() => setDeleteChatId(null)}
        title={t('chat.deleteChat')}
      >
        <ConfirmText>{t('chat.deleteChatConfirm')}</ConfirmText>
        <ConfirmActions>
          <GlassButton size="sm" onClick={() => setDeleteChatId(null)}>
            {t('app.cancel')}
          </GlassButton>
          <GlassButton size="sm" variant="danger" onClick={handleDeleteConfirm}>
            {t('app.delete')}
          </GlassButton>
        </ConfirmActions>
      </GlassModal>
      {isLocked && (
        <LockScreen
          method={lockScreen.method}
          onUnlock={handleUnlock}
          error={lockError}
        />
      )}
      <ShortcutsModal open={showShortcuts} onClose={() => setShowShortcuts(false)} />
      <ToastContainer />
    </ThemeProvider>
  );
};

const App: React.FC = () => {
  return (
    <I18nextProvider i18n={i18n}>
      <AppContent />
    </I18nextProvider>
  );
};

export default App;
