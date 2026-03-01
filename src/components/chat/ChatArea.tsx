import React, { useRef, useEffect } from 'react';
import styled from 'styled-components';
import { useTranslation } from 'react-i18next';
import { MessageBubble } from './MessageBubble';
import { ChatInput } from './ChatInput';
import { TypingIndicator } from './TypingIndicator';
import { ModelSelector } from './ModelSelector';
import { ContextBar } from './ContextBar';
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
}

interface ChatAreaProps {
  messages: Message[];
  isLoading?: boolean;
  streamingContent?: string;
  onSend: (content: string, files?: File[]) => void;
  onAbort?: () => void;
  onSummarize?: () => void;
  isRecording?: boolean;
  onToggleRecording?: () => void;
  voiceTranscript?: string;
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

export const ChatArea: React.FC<ChatAreaProps> = ({
  messages,
  isLoading = false,
  streamingContent,
  onSend,
  onAbort,
  onSummarize,
  isRecording = false,
  onToggleRecording,
  voiceTranscript,
}) => {
  const { t } = useTranslation();
  const messageListRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    const el = messageListRef.current;
    if (el) {
      el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
    }
  }, [messages, streamingContent, isLoading]);

  const hasMessages = messages.length > 0;

  return (
    <Container>
      <ModelSelector />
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
          {messages.map((msg) => (
            <MessageBubble
              key={msg.id}
              role={msg.role}
              content={msg.content}
              tokensInput={msg.tokensInput}
              tokensOutput={msg.tokensOutput}
              cost={msg.cost}
              createdAt={msg.createdAt}
              modelId={msg.modelId}
              attachments={msg.attachments}
            />
          ))}
          {streamingContent && (
            <MessageBubble role="assistant" content={streamingContent} />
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
      />
    </Container>
  );
};
