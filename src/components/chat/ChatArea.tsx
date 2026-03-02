import React, { useRef, useEffect, useState, useCallback } from 'react';
import styled, { keyframes } from 'styled-components';
import { useTranslation } from 'react-i18next';
import gsap from 'gsap';
import { MessageBubble } from './MessageBubble';
import { ChatInput } from './ChatInput';
import { TypingIndicator } from './TypingIndicator';
import { ModelSelector } from './ModelSelector';
import { ContextBar } from './ContextBar';
import { ExportButton } from './ExportButton';
import { SystemPromptEditor } from './SystemPromptEditor';
import { useUIStore } from '@/stores/uiStore';
import type { MessageAttachment } from '@/stores/chatStore';

interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  tokensInput?: number;
  tokensOutput?: number;
  cost?: number;
  createdAt?: number;
  modelId?: string;
  attachments?: MessageAttachment[];
  systemPromptTokens?: number;
}

interface ChatAreaProps {
  messages: Message[];
  isLoading?: boolean;
  streamingContent?: string;
  onSend: (content: string, files?: File[]) => void;
  onAbort?: () => void;
  onSummarize?: () => void;
  onExport?: (format: 'pdf' | 'csv' | 'json' | 'txt') => void;
  isExporting?: boolean;
  chatId?: string | null;
  chatSystemPrompt?: string | null;
  globalSystemPrompt?: string;
  onSaveChatPrompt?: (chatId: string, prompt: string | null) => void;
  onFork?: (messageId: string) => void;
  onCompare?: () => void;
  isRecording?: boolean;
  onToggleRecording?: () => void;
  voiceTranscript?: string;
  onSpeak?: (text: string) => void;
  isSpeaking?: boolean;
  onStopSpeaking?: () => void;
  onExportAudio?: (text: string) => void;
  isExportingAudio?: boolean;
  canExportAudio?: boolean;
  isGeneratingImage?: boolean;
}

const Container = styled.div`
  display: flex;
  flex-direction: column;
  height: 100%;
  width: 100%;
  overflow: hidden;
`;

const MessageList = styled.div`
  flex: 1;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  padding: ${({ theme }) => `${theme.spacing.md} 0`};
`;

const EmptyState = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: ${({ theme }) => theme.colors.textMuted};
  font-size: ${({ theme }) => theme.typography.sizes.lg};
  gap: ${({ theme }) => theme.spacing.md};
`;

const EmptyIcon = styled.div`
  font-size: 3rem;
  opacity: 0.3;
`;

const SrLiveRegion = styled.div`
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border-width: 0;
`;

const pulse = keyframes`
  0%, 100% { opacity: 0.4; }
  50% { opacity: 1; }
`;

const LoadMoreIndicator = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  padding: ${({ theme }) => theme.spacing.md};
  gap: ${({ theme }) => theme.spacing.sm};
  color: ${({ theme }) => theme.colors.textMuted};
  font-size: ${({ theme }) => theme.typography.sizes.sm};
`;

const LoadingDot = styled.span<{ $delay: number }>`
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: ${({ theme }) => theme.colors.textMuted};
  animation: ${pulse} 1.2s ease-in-out infinite;
  animation-delay: ${({ $delay }) => $delay}s;
`;

const HeaderRow = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.sm};
`;

const CompareButton = styled.button`
  display: flex;
  align-items: center;
  gap: 4px;
  padding: ${({ theme }) => `${theme.spacing.xs} ${theme.spacing.sm}`};
  border: 1px solid ${({ theme }) => theme.glass.border};
  border-radius: ${({ theme }) => theme.borderRadius.md};
  background: ${({ theme }) => theme.glass.background};
  color: ${({ theme }) => theme.colors.textSecondary};
  font-family: ${({ theme }) => theme.typography.fontFamily};
  font-size: ${({ theme }) => theme.typography.sizes.xs};
  cursor: pointer;
  transition: all ${({ theme }) => theme.transitions.fast};
  white-space: nowrap;

  &:hover {
    background: ${({ theme }) => theme.glass.backgroundHover};
    color: ${({ theme }) => theme.colors.text};
  }

  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.colors.primary};
    outline-offset: 2px;
  }
`;

const INITIAL_VISIBLE = 30;
const LOAD_MORE_BATCH = 30;

export const ChatArea: React.FC<ChatAreaProps> = ({
  messages,
  isLoading = false,
  streamingContent,
  onSend,
  onAbort,
  onSummarize,
  onExport,
  isExporting = false,
  chatId: chatIdProp = null,
  chatSystemPrompt,
  globalSystemPrompt = '',
  onSaveChatPrompt,
  onFork,
  onCompare,
  isRecording = false,
  onToggleRecording,
  voiceTranscript,
  onSpeak,
  isSpeaking = false,
  onStopSpeaking,
  onExportAudio,
  isExportingAudio = false,
  canExportAudio = false,
  isGeneratingImage = false,
}) => {
  const { t } = useTranslation();
  const messageListRef = useRef<HTMLDivElement>(null);
  const prevMsgCountRef = useRef(0);
  const prevLastMsgIdRef = useRef<string | undefined>();
  const isAnimatingRef = useRef(false);
  const activeChatId = useUIStore((s) => s.activeChatId);
  const prevChatIdRef = useRef<string | null>(null);
  const isLoadingMoreRef = useRef(false);

  // Lazy loading: only render the most recent N messages
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE);
  const hasMore = messages.length > visibleCount;
  const visibleMessages = hasMore ? messages.slice(-visibleCount) : messages;

  // Reset visible count on chat switch
  useEffect(() => {
    setVisibleCount(INITIAL_VISIBLE);
  }, [activeChatId]);

  // Load more when scrolling to top — preserve scroll position
  const handleScroll = useCallback(() => {
    const el = messageListRef.current;
    if (!el || isAnimatingRef.current || isLoadingMoreRef.current) return;

    if (el.scrollTop < 100 && hasMore) {
      isLoadingMoreRef.current = true;
      const prevScrollHeight = el.scrollHeight;

      setVisibleCount((prev) => prev + LOAD_MORE_BATCH);

      // Restore scroll position after React renders the new messages
      requestAnimationFrame(() => {
        const newScrollHeight = el.scrollHeight;
        el.scrollTop = newScrollHeight - prevScrollHeight;
        isLoadingMoreRef.current = false;
      });
    }
  }, [hasMore]);

  useEffect(() => {
    const el = messageListRef.current;
    if (!el) return;
    el.addEventListener('scroll', handleScroll, { passive: true });
    return () => el.removeEventListener('scroll', handleScroll);
  }, [handleScroll]);

  // Stagger fade-in animation on chat switch
  useEffect(() => {
    const el = messageListRef.current;
    const chatChanged = activeChatId !== prevChatIdRef.current;
    prevChatIdRef.current = activeChatId;

    if (!chatChanged || !el || messages.length === 0) return;

    const items = el.querySelectorAll('[data-message-id]');
    if (items.length === 0) return;

    isAnimatingRef.current = true;

    // Scroll to bottom first, then determine which messages are in the viewport
    el.scrollTo({ top: el.scrollHeight });

    const viewTop = el.scrollTop;
    const viewBottom = viewTop + el.clientHeight;

    const visibleItems: Element[] = [];
    items.forEach((item) => {
      const top = (item as HTMLElement).offsetTop;
      const bottom = top + (item as HTMLElement).offsetHeight;
      if (bottom >= viewTop && top <= viewBottom) {
        visibleItems.push(item);
      }
    });

    // Only hide & animate messages in the viewport; rest stays visible
    if (visibleItems.length === 0) {
      isAnimatingRef.current = false;
      return;
    }

    gsap.set(visibleItems, { opacity: 0 });

    gsap.to(visibleItems, {
      opacity: 1,
      duration: 0.3,
      stagger: 0.1,
      ease: 'power2.out',
      onComplete: () => {
        isAnimatingRef.current = false;
      },
    });
  }, [activeChatId, messages]);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    if (isAnimatingRef.current) return;

    const el = messageListRef.current;
    if (!el) return;

    const lastMsg = messages[messages.length - 1];
    const msgCount = messages.length;
    const lastMsgId = lastMsg?.id;

    const hasNewMessage = msgCount !== prevMsgCountRef.current || lastMsgId !== prevLastMsgIdRef.current;

    if (hasNewMessage || streamingContent || isLoading) {
      el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
    }

    prevMsgCountRef.current = msgCount;
    prevLastMsgIdRef.current = lastMsgId;
  }, [messages, streamingContent, isLoading]);

  // Scroll-to-message from search results
  const scrollToMessageId = useUIStore((s) => s.scrollToMessageId);
  const highlightTerm = useUIStore((s) => s.highlightTerm);
  const clearScrollTarget = useUIStore((s) => s.clearScrollTarget);

  useEffect(() => {
    if (!scrollToMessageId || !messageListRef.current) return;

    // If the target message is outside the visible window, expand it
    const targetIndex = messages.findIndex((m) => m.id === scrollToMessageId);
    if (targetIndex !== -1) {
      const needed = messages.length - targetIndex;
      if (needed > visibleCount) {
        setVisibleCount(needed);
        // Wait for render, then scroll
        requestAnimationFrame(() => {
          const el = messageListRef.current?.querySelector(
            `[data-message-id="${scrollToMessageId}"]`
          );
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
            setTimeout(() => clearScrollTarget(), 1500);
          } else {
            clearScrollTarget();
          }
        });
        return;
      }
    }

    const el = messageListRef.current.querySelector(
      `[data-message-id="${scrollToMessageId}"]`
    );
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setTimeout(() => clearScrollTarget(), 1500);
    } else {
      clearScrollTarget();
    }
  }, [scrollToMessageId, clearScrollTarget, messages, visibleCount]);

  const hasMessages = messages.length > 0;

  return (
    <Container>
      <HeaderRow>
        <ModelSelector />
        {onSaveChatPrompt && (
          <SystemPromptEditor
            chatId={chatIdProp}
            chatSystemPrompt={chatSystemPrompt}
            globalSystemPrompt={globalSystemPrompt}
            onSaveChatPrompt={onSaveChatPrompt}
          />
        )}
        {onCompare && (
          <CompareButton onClick={onCompare} type="button" title={t('chat.compare')}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2" y="3" width="8" height="18" rx="1" />
              <rect x="14" y="3" width="8" height="18" rx="1" />
            </svg>
            {t('chat.compare')}
          </CompareButton>
        )}
        {hasMessages && onExport && (
          <ExportButton onExport={onExport} disabled={isLoading} isExporting={isExporting} />
        )}
      </HeaderRow>
      {onSummarize && (
        <ContextBar
          messages={messages}
          isStreaming={isLoading}
          onSummarize={onSummarize}
        />
      )}
      <SrLiveRegion role="status" aria-live="polite" aria-atomic="true">
        {isLoading ? 'AI is generating a response...' : ''}
      </SrLiveRegion>
      {hasMessages ? (
        <MessageList ref={messageListRef}>
          {hasMore && (
            <LoadMoreIndicator>
              <LoadingDot $delay={0} />
              <LoadingDot $delay={0.2} />
              <LoadingDot $delay={0.4} />
            </LoadMoreIndicator>
          )}
          {visibleMessages.map((msg) => (
            <div key={msg.id} data-message-id={msg.id}>
              <MessageBubble
                role={msg.role}
                content={msg.content}
                tokensInput={msg.tokensInput}
                tokensOutput={msg.tokensOutput}
                cost={msg.cost}
                createdAt={msg.createdAt}
                modelId={msg.modelId}
                messageId={msg.id}
                attachments={msg.attachments}
                systemPromptTokens={msg.systemPromptTokens}
                highlightTerm={highlightTerm}
                onFork={onFork}
                onSpeak={onSpeak}
                isSpeaking={isSpeaking}
                onStopSpeaking={onStopSpeaking}
                onExportAudio={onExportAudio}
                isExportingAudio={isExportingAudio}
                canExportAudio={canExportAudio}
              />
            </div>
          ))}
          {streamingContent && (
            <MessageBubble role="assistant" content={streamingContent} />
          )}
          {isGeneratingImage && (
            <MessageBubble role="assistant" content="" isGeneratingImage />
          )}
          {isLoading && !streamingContent && <TypingIndicator />}
        </MessageList>
      ) : (
        <EmptyState>
          <EmptyIcon>
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
            </svg>
          </EmptyIcon>
          <span>{t('chat.startChat')}</span>
        </EmptyState>
      )}
      <ChatInput
        onSend={onSend}
        onAbort={onAbort}
        isRecording={isRecording}
        onToggleRecording={onToggleRecording}
        loading={isLoading}
        voiceTranscript={voiceTranscript}
        isGeneratingImage={isGeneratingImage}
      />
    </Container>
  );
};
