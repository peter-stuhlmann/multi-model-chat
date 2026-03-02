import React from 'react';
import styled from 'styled-components';
import { glassPanel } from '@/styles/glass';
import { useTranslation } from 'react-i18next';
import { SearchBar } from './SearchBar';
import { SearchResults } from './SearchResults';
import { ChatItem, TAG_COLORS, type ChatItemData } from './ChatItem';
import { ThemeToggle } from '@/components/shared/ThemeToggle';
import { useSearch } from '@/hooks/useSearch';
import { useUIStore } from '@/stores/uiStore';

interface SidebarProps {
  chats: ChatItemData[];
  activeChatId?: string;
  onNewChat: () => void;
  onSelectChat: (id: string) => void;
  onDeleteChat?: (id: string) => void;
  onRenameChat?: (id: string, title: string) => void;
  onAddTag?: (id: string, tag: string) => void;
  onRemoveTag?: (id: string, tag: string) => void;
  onSearch: (query: string) => void;
  onSettings?: () => void;
  onDashboard?: () => void;
  onMedia?: () => void;
  onLock?: () => void;
}

const SidebarContainer = styled.nav`
  ${glassPanel}
  width: 280px;
  height: 100%;
  display: flex;
  flex-direction: column;
  border-radius: 0;
  border-right: 1px solid ${({ theme }) => theme.glass.border};
  z-index: ${({ theme }) => theme.zIndex.sidebar};
`;

const TopSection = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.sm};
  padding: ${({ theme }) => theme.spacing.md};
`;

const NewChatButton = styled.button`
  ${glassPanel}
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: ${({ theme }) => theme.spacing.sm};
  padding: ${({ theme }) => `${theme.spacing.sm} ${theme.spacing.md}`};
  border-radius: ${({ theme }) => theme.borderRadius.md};
  cursor: pointer;
  color: ${({ theme }) => theme.colors.text};
  font-family: ${({ theme }) => theme.typography.fontFamily};
  font-size: ${({ theme }) => theme.typography.sizes.sm};
  font-weight: ${({ theme }) => theme.typography.weights.medium};
  transition: all ${({ theme }) => theme.transitions.fast};

  &:hover {
    background: ${({ theme }) => theme.glass.backgroundHover};
    transform: translateY(-1px);
  }

  &:active {
    transform: translateY(0);
  }

  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.colors.primary};
    outline-offset: 2px;
  }
`;

const TagFilterBar = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  padding: ${({ theme }) => `0 ${theme.spacing.md} ${theme.spacing.xs}`};
`;

const TagFilterChip = styled.button<{ $color: string; $active: boolean }>`
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 8px;
  border-radius: 9999px;
  border: 1px solid ${({ $color, $active }) => $active ? $color : 'transparent'};
  background: ${({ $color, $active }) => $active ? $color + '30' : $color + '15'};
  color: ${({ $color }) => $color};
  font-family: ${({ theme }) => theme.typography.fontFamily};
  font-size: 10px;
  font-weight: 600;
  cursor: pointer;
  transition: all 120ms;

  &:hover {
    background: ${({ $color }) => $color}30;
  }
`;

const ChatList = styled.div`
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  padding: ${({ theme }) => `0 ${theme.spacing.sm}`};
`;

const BottomSection = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: ${({ theme }) => theme.spacing.sm};
  padding: ${({ theme }) => theme.spacing.md};
  border-top: 1px solid ${({ theme }) => theme.glass.border};
`;

const IconButton = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: ${({ theme }) => theme.borderRadius.full};
  border: none;
  background: transparent;
  color: ${({ theme }) => theme.colors.textSecondary};
  cursor: pointer;
  transition: all ${({ theme }) => theme.transitions.fast};

  &:hover {
    background: ${({ theme }) => theme.glass.backgroundHover};
    color: ${({ theme }) => theme.colors.text};
  }

  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.colors.primary};
    outline-offset: 2px;
  }
`;


const DateGroupHeader = styled.div<{ $first?: boolean }>`
  padding: ${({ $first }) => $first ? '8px' : '18px'} ${({ theme }) => theme.spacing.md} 4px;
  font-size: ${({ theme }) => theme.typography.sizes.xs};
  color: ${({ theme }) => theme.colors.textMuted};
  font-weight: ${({ theme }) => theme.typography.weights.medium};
  text-transform: uppercase;
  letter-spacing: 0.5px;
  flex-shrink: 0;
`;

function groupChatsByDate(chats: ChatItemData[], t: (key: string) => string): { label: string; chats: ChatItemData[] }[] {
  const groups: Map<string, ChatItemData[]> = new Map();
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const yesterday = today - 86400000;

  for (const chat of chats) {
    const ts = chat.updatedAt || 0;
    const chatDate = new Date(ts);
    const chatDay = new Date(chatDate.getFullYear(), chatDate.getMonth(), chatDate.getDate()).getTime();

    let label: string;
    if (chatDay >= today) {
      label = t('sidebar.today');
    } else if (chatDay >= yesterday) {
      label = t('sidebar.yesterday');
    } else {
      const dd = String(chatDate.getDate()).padStart(2, '0');
      const mm = String(chatDate.getMonth() + 1).padStart(2, '0');
      const yyyy = chatDate.getFullYear();
      label = `${dd}.${mm}.${yyyy}`;
    }

    if (!groups.has(label)) groups.set(label, []);
    groups.get(label)!.push(chat);
  }

  return Array.from(groups.entries()).map(([label, chats]) => ({ label, chats }));
}

// Simple SVG icons
const PlusIcon: React.FC = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="12" y1="5" x2="12" y2="19" />
    <line x1="5" y1="12" x2="19" y2="12" />
  </svg>
);

const SettingsIcon: React.FC = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
  </svg>
);

const DashboardIcon: React.FC = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="3" width="7" height="7" />
    <rect x="14" y="3" width="7" height="7" />
    <rect x="14" y="14" width="7" height="7" />
    <rect x="3" y="14" width="7" height="7" />
  </svg>
);

const GalleryIcon: React.FC = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
    <circle cx="8.5" cy="8.5" r="1.5" />
    <polyline points="21 15 16 10 5 21" />
  </svg>
);

const LockIcon: React.FC = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
  </svg>
);

export const Sidebar: React.FC<SidebarProps> = ({
  chats,
  activeChatId,
  onNewChat,
  onSelectChat,
  onDeleteChat,
  onRenameChat,
  onAddTag,
  onRemoveTag,
  onSearch,
  onSettings,
  onDashboard,
  onMedia,
  onLock,
}) => {
  const { t } = useTranslation();
  const { query, setQuery, results } = useSearch();

  const handleSearch = (q: string) => {
    setQuery(q);
    onSearch(q);
  };

  const hasActiveSearch = query.trim().length >= 2;
  const activeTagFilter = useUIStore((s) => s.activeTagFilter);
  const setActiveTagFilter = useUIStore((s) => s.setActiveTagFilter);

  // Collect all used tags from chats
  const usedTags = Array.from(new Set(chats.flatMap((c) => c.tags || [])));

  // Filter chats by active tag
  const filteredChats = activeTagFilter
    ? chats.filter((c) => c.tags?.includes(activeTagFilter))
    : chats;

  return (
    <SidebarContainer aria-label={t('sidebar.chats')}>
      <TopSection>
        <NewChatButton onClick={onNewChat} aria-label={t('a11y.newChat')} type="button">
          <PlusIcon />
          {t('chat.newChat')}
        </NewChatButton>
        <SearchBar onSearch={handleSearch} />
      </TopSection>

      {usedTags.length > 0 && !hasActiveSearch && (
        <TagFilterBar>
          {usedTags.map((tag) => (
            <TagFilterChip
              key={tag}
              $color={TAG_COLORS[tag] || '#999'}
              $active={activeTagFilter === tag}
              onClick={() => setActiveTagFilter(activeTagFilter === tag ? null : tag)}
            >
              {tag}
            </TagFilterChip>
          ))}
        </TagFilterBar>
      )}

      {hasActiveSearch ? (
        <ChatList>
          <SearchResults
            results={results}
            query={query}
            onSelectResult={(chatId, messageId) => {
              if (messageId) {
                useUIStore.getState().setScrollTarget(messageId, query);
              }
              onSelectChat(chatId);
            }}
          />
        </ChatList>
      ) : (
        <ChatList>
          {groupChatsByDate(filteredChats, t).map((group, idx) => (
            <React.Fragment key={group.label}>
              <DateGroupHeader $first={idx === 0}>{group.label}</DateGroupHeader>
              {group.chats.map((chat) => (
                <ChatItem
                  key={chat.id}
                  chat={chat}
                  active={chat.id === activeChatId}
                  onClick={onSelectChat}
                  onDelete={onDeleteChat}
                  onRename={onRenameChat}
                  onAddTag={onAddTag}
                  onRemoveTag={onRemoveTag}
                />
              ))}
            </React.Fragment>
          ))}
        </ChatList>
      )}

      <BottomSection>
        <ThemeToggle />
        <IconButton aria-label={t('a11y.openSettings')} type="button" onClick={onSettings}>
          <SettingsIcon />
        </IconButton>
        <IconButton aria-label={t('a11y.openDashboard')} type="button" onClick={onDashboard}>
          <DashboardIcon />
        </IconButton>
        <IconButton aria-label={t('a11y.openMediaPool')} type="button" onClick={onMedia}>
          <GalleryIcon />
        </IconButton>
        <IconButton aria-label={t('a11y.lockApp')} type="button" onClick={onLock}>
          <LockIcon />
        </IconButton>
      </BottomSection>
    </SidebarContainer>
  );
};
