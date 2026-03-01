import React, { useEffect } from 'react';
import { ThemeProvider } from 'styled-components';
import { I18nextProvider, useTranslation } from 'react-i18next';
import { GlobalStyles } from '@/styles/GlobalStyles';
import { useTheme } from '@/hooks/useTheme';
import { useChat } from '@/hooks/useChat';
import { useUIStore } from '@/stores/uiStore';
import { useSettingsStore } from '@/stores/settingsStore';
import { isRTL } from '@/i18n';
import i18n from '@/i18n';
import { AppLayout } from '@/components/layout/AppLayout';
import { Sidebar } from '@/components/sidebar/Sidebar';
import { ChatArea } from '@/components/chat/ChatArea';

// Placeholder views for settings and dashboard
const SettingsPlaceholder: React.FC = () => {
  const { t } = useTranslation();
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', fontSize: '1.25rem', opacity: 0.5 }}>
      {t('settings.title')}
    </div>
  );
};

const DashboardPlaceholder: React.FC = () => {
  const { t } = useTranslation();
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', fontSize: '1.25rem', opacity: 0.5 }}>
      {t('dashboard.title')}
    </div>
  );
};

type View = 'chat' | 'settings' | 'dashboard';

const AppContent: React.FC = () => {
  const { theme } = useTheme();
  const language = useSettingsStore((s) => s.language);
  const { i18n: i18nInstance } = useTranslation();
  const {
    chats,
    activeMessages,
    isStreaming,
    streamingContent,
    createChat,
    sendMessage,
    selectChat,
  } = useChat();
  const activeChatId = useUIStore((s) => s.activeChatId);
  const searchQuery = useUIStore((s) => s.searchQuery);
  const setSearchQuery = useUIStore((s) => s.setSearchQuery);

  // Simple view state: default to chat
  const [view, setView] = React.useState<View>('chat');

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
    }));

  const handleNewChat = () => {
    createChat();
    setView('chat');
  };

  const handleSelectChat = (id: string) => {
    selectChat(id);
    setView('chat');
  };

  // Render the main view
  const renderMainView = () => {
    if (view === 'settings') return <SettingsPlaceholder />;
    if (view === 'dashboard') return <DashboardPlaceholder />;

    return (
      <ChatArea
        messages={activeMessages.map((m) => ({
          id: m.id,
          role: m.role,
          content: m.content,
          tokensInput: m.tokensInput,
          tokensOutput: m.tokensOutput,
          cost: m.cost,
        }))}
        isLoading={isStreaming}
        streamingContent={streamingContent}
        onSend={sendMessage}
      />
    );
  };

  return (
    <ThemeProvider theme={theme}>
      <GlobalStyles />
      <AppLayout>
        <Sidebar
          chats={filteredChats}
          activeChatId={activeChatId || undefined}
          onNewChat={handleNewChat}
          onSelectChat={handleSelectChat}
          onSearch={setSearchQuery}
        />
        {renderMainView()}
      </AppLayout>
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
