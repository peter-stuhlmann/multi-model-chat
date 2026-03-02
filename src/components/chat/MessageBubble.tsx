import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import styled, { css, keyframes } from 'styled-components';
import { useTranslation } from 'react-i18next';
import { glassPanel } from '@/styles/glass';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkBreaks from 'remark-breaks';
import rehypeHighlight from 'rehype-highlight';
import type { MessageAttachment } from '@/stores/chatStore';
import { useSettingsStore } from '@/stores/settingsStore';
import { formatCurrency, getMinorUnitValue, getMajorUnitValue, getMinorThreshold } from '@/utils/currency';
import { Lightbox } from './Lightbox';

interface MessageBubbleProps {
  role: 'user' | 'assistant' | 'system';
  content: string;
  tokensInput?: number;
  tokensOutput?: number;
  cost?: number;
  createdAt?: number;
  modelId?: string;
  messageId?: string;
  attachments?: MessageAttachment[];
  systemPromptTokens?: number;
  highlightTerm?: string | null;
  onFork?: (messageId: string) => void;
  onSpeak?: (text: string) => void;
  isSpeaking?: boolean;
  onStopSpeaking?: () => void;
  onExportAudio?: (text: string) => void;
  isExportingAudio?: boolean;
  canExportAudio?: boolean;
  isGeneratingImage?: boolean;
}

const BubbleWrapper = styled.div<{ $role: string }>`
  display: flex;
  justify-content: ${({ $role }) => ($role === 'user' ? 'flex-end' : 'flex-start')};
  padding: ${({ theme }) => `${theme.spacing.xs} ${theme.spacing.md}`};
  width: 100%;
`;

const Bubble = styled.div<{ $role: string }>`
  ${glassPanel}
  max-width: 75%;
  padding: ${({ theme }) => `${theme.spacing.sm} ${theme.spacing.md}`};
  border-radius: ${({ theme }) => theme.borderRadius.lg};
  word-wrap: break-word;
  overflow-wrap: break-word;
  user-select: text;
  --highlight-bg: ${({ theme }) => theme.colors.warning}60;

  ${({ $role, theme }) =>
    $role === 'user'
      ? css`
          background: ${theme.colors.primary};
          color: white;
          border-bottom-right-radius: ${theme.spacing.xs};
        `
      : css`
          background: ${theme.glass.background};
          color: ${theme.colors.text};
          border-bottom-left-radius: ${theme.spacing.xs};
        `}

  /* Markdown styles */
  p {
    margin: 0 0 ${({ theme }) => theme.spacing.xs};
    &:last-child {
      margin-bottom: 0;
    }
  }

  pre {
    position: relative;
    background: rgba(0, 0, 0, 0.1);
    border-radius: ${({ theme }) => theme.borderRadius.sm};
    padding: ${({ theme }) => theme.spacing.sm};
    overflow-x: auto;
    margin: ${({ theme }) => `${theme.spacing.xs} 0`};
  }

  code {
    font-family: 'Fira Code', 'Cascadia Code', 'Consolas', monospace;
    font-size: ${({ theme }) => theme.typography.sizes.sm};
  }

  ul, ol {
    padding-left: ${({ theme }) => theme.spacing.lg};
    margin: ${({ theme }) => `${theme.spacing.xs} 0`};
  }

  table {
    border-collapse: collapse;
    width: 100%;
    margin: ${({ theme }) => `${theme.spacing.xs} 0`};
  }

  th, td {
    border: 1px solid ${({ theme }) => theme.colors.border};
    padding: ${({ theme }) => theme.spacing.xs};
    text-align: left;
  }

  blockquote {
    border-left: 3px solid ${({ theme }) => theme.colors.primary};
    padding-left: ${({ theme }) => theme.spacing.sm};
    margin: ${({ theme }) => `${theme.spacing.xs} 0`};
    opacity: 0.8;
  }

  a {
    color: ${({ $role, theme }) => ($role === 'user' ? 'white' : theme.colors.primary)};
    text-decoration: underline;
  }
`;

const AttachmentGrid = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: ${({ theme }) => theme.spacing.xs};
`;

const ThumbButton = styled.button`
  position: relative;
  display: block;
  padding: 0;
  border: 2px solid transparent;
  border-radius: ${({ theme }) => theme.borderRadius.sm};
  background: transparent;
  cursor: pointer;
  overflow: hidden;
  transition: border-color ${({ theme }) => theme.transitions.fast},
              transform ${({ theme }) => theme.transitions.fast};

  &:hover {
    border-color: rgba(255, 255, 255, 0.5);
    transform: scale(1.04);
  }

  &:focus-visible {
    outline: 2px solid white;
    outline-offset: 2px;
  }
`;

const ThumbImage = styled.img`
  display: block;
  width: 120px;
  height: 120px;
  object-fit: cover;
  border-radius: ${({ theme }) => theme.borderRadius.sm};
`;

const FileThumb = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  border-radius: ${({ theme }) => theme.borderRadius.sm};
  background: rgba(0, 0, 0, 0.1);
  font-size: ${({ theme }) => theme.typography.sizes.xs};
  color: inherit;
`;

const MetaRow = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.sm};
  margin-top: ${({ theme }) => theme.spacing.xs};
  font-size: ${({ theme }) => theme.typography.sizes.xs};
  color: inherit;
  opacity: 0.7;
`;

const TokenBadge = styled.div`
  display: flex;
  gap: ${({ theme }) => theme.spacing.sm};
`;

const ModelBadge = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 1px 6px;
  border-radius: ${({ theme }) => theme.borderRadius.sm};
  background: rgba(255, 255, 255, 0.1);
  font-size: ${({ theme }) => theme.typography.sizes.xs};
  font-weight: ${({ theme }) => theme.typography.weights.medium};
`;

const tooltipFadeIn = keyframes`
  from {
    opacity: 0;
    transform: translateX(-50%) translateY(4px) scale(0.95);
  }
  to {
    opacity: 1;
    transform: translateX(-50%) translateY(0) scale(1);
  }
`;

const CostWrapper = styled.span`
  cursor: default;
`;

const ForkButton = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 1px 6px;
  border: none;
  border-radius: ${({ theme }) => theme.borderRadius.sm};
  background: transparent;
  color: inherit;
  cursor: pointer;
  font-size: ${({ theme }) => theme.typography.sizes.xs};
  font-family: ${({ theme }) => theme.typography.fontFamily};
  opacity: 0;
  transition: opacity 150ms, background 150ms;
  margin-inline-start: auto;

  ${Bubble}:hover & {
    opacity: 0.6;
  }

  &:hover {
    background: rgba(255, 255, 255, 0.15);
    opacity: 1 !important;
  }
`;

const SpeakButton = styled.button<{ $active?: boolean }>`
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 1px 6px;
  border: none;
  border-radius: ${({ theme }) => theme.borderRadius.sm};
  background: transparent;
  color: inherit;
  cursor: pointer;
  font-size: ${({ theme }) => theme.typography.sizes.xs};
  font-family: ${({ theme }) => theme.typography.fontFamily};
  opacity: ${({ $active }) => ($active ? '1' : '0')};
  transition: opacity 150ms, background 150ms;

  ${Bubble}:hover & {
    opacity: ${({ $active }) => ($active ? '1' : '0.6')};
  }

  &:hover {
    background: rgba(255, 255, 255, 0.15);
    opacity: 1 !important;
  }
`;

const SaveAudioButton = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 1px 6px;
  border: none;
  border-radius: ${({ theme }) => theme.borderRadius.sm};
  background: transparent;
  color: inherit;
  cursor: pointer;
  font-size: ${({ theme }) => theme.typography.sizes.xs};
  font-family: ${({ theme }) => theme.typography.fontFamily};
  opacity: 0;
  transition: opacity 150ms, background 150ms;

  ${Bubble}:hover & {
    opacity: 0.6;
  }

  &:hover {
    background: rgba(255, 255, 255, 0.15);
    opacity: 1 !important;
  }

  &:disabled {
    cursor: not-allowed;
    opacity: 0;

    ${Bubble}:hover & {
      opacity: 0.3;
    }
  }
`;

const shimmer = keyframes`
  0% { background-position: -200% 0; }
  100% { background-position: 200% 0; }
`;

const ImageSkeleton = styled.div`
  width: 256px;
  height: 256px;
  border-radius: ${({ theme }) => theme.borderRadius.md};
  background: linear-gradient(
    90deg,
    ${({ theme }) => theme.glass.background} 25%,
    ${({ theme }) => theme.glass.backgroundHover} 50%,
    ${({ theme }) => theme.glass.background} 75%
  );
  background-size: 200% 100%;
  animation: ${shimmer} 1.5s ease-in-out infinite;
`;

/* BubbleWrapper hover activates ForkButton visibility via adjacent MetaRow */

const CostTooltip = styled.span<{ $top: number; $left: number }>`
  position: fixed;
  top: ${({ $top }) => $top}px;
  left: ${({ $left }) => $left}px;
  transform: translateX(-50%);
  white-space: nowrap;
  padding: ${({ theme }) => `6px ${theme.spacing.sm}`};
  border-radius: ${({ theme }) => theme.borderRadius.md};
  background: ${({ theme }) => theme.glass.background};
  color: ${({ theme }) => theme.colors.text};
  font-size: ${({ theme }) => theme.typography.sizes.xs};
  font-weight: ${({ theme }) => theme.typography.weights.medium};
  border: 1px solid ${({ theme }) => theme.glass.border};
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.25);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  pointer-events: none;
  z-index: 9999;
  animation: ${tooltipFadeIn} 0.18s ease forwards;

  &::after {
    content: '';
    position: absolute;
    top: 100%;
    left: 50%;
    transform: translateX(-50%);
    border: 5px solid transparent;
    border-top-color: ${({ theme }) => theme.glass.border};
  }
`;

const CopyButton = styled.button<{ $copied?: boolean }>`
  position: absolute;
  top: ${({ theme }) => theme.spacing.xs};
  right: ${({ theme }) => theme.spacing.xs};
  background: ${({ $copied }) => ($copied ? 'rgba(39, 174, 96, 0.3)' : 'rgba(255, 255, 255, 0.15)')};
  border: none;
  border-radius: ${({ theme }) => theme.borderRadius.sm};
  color: ${({ $copied }) => ($copied ? '#2ecc71' : 'inherit')};
  cursor: pointer;
  padding: 2px 6px;
  font-size: ${({ theme }) => theme.typography.sizes.xs};
  opacity: 0;
  transition: opacity ${({ theme }) => theme.transitions.fast},
              background 0.2s ease, color 0.2s ease;

  pre:hover & {
    opacity: 1;
  }

  ${({ $copied }) => $copied && 'opacity: 1;'}

  &:hover {
    background: ${({ $copied }) => ($copied ? 'rgba(39, 174, 96, 0.4)' : 'rgba(255, 255, 255, 0.25)')};
  }
`;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const CodeBlockWrapper = ({ children, node, ...rest }: any) => {
  const preRef = useRef<HTMLPreElement>(null);
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(() => {
    const code = preRef.current?.querySelector('code');
    const text = code?.textContent || preRef.current?.textContent || '';
    if (!text) return;

    // Fallback copy method that works reliably in Electron
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand('copy');
    document.body.removeChild(textarea);

    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, []);

  return (
    <pre {...(rest as React.HTMLAttributes<HTMLPreElement>)} ref={preRef}>
      <CopyButton onClick={handleCopy} type="button" aria-label="Copy code" $copied={copied}>
        {copied ? '✓ Copied' : 'Copy'}
      </CopyButton>
      {children}
    </pre>
  );
};

export const MessageBubble: React.FC<MessageBubbleProps> = ({
  role,
  content,
  tokensInput,
  tokensOutput,
  cost,
  createdAt,
  modelId,
  messageId,
  attachments,
  systemPromptTokens,
  highlightTerm,
  onFork,
  onSpeak,
  isSpeaking = false,
  onStopSpeaking,
  onExportAudio,
  isExportingAudio = false,
  canExportAudio = false,
  isGeneratingImage = false,
}) => {
  const { t } = useTranslation();
  const tooltipId = useId();
  const currency = useSettingsStore((s) => s.currency);
  const isImageGeneration = attachments?.some((a) => a.generated) ?? false;
  const hasTokenInfo = role === 'assistant' && !isImageGeneration && (tokensInput !== undefined || tokensOutput !== undefined);
  const isEstimated = role === 'assistant' && content.includes('[abgebrochen]');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [tooltipPos, setTooltipPos] = useState<{ top: number; left: number } | null>(null);
  const costRef = useRef<HTMLSpanElement>(null);
  const bubbleRef = useRef<HTMLDivElement>(null);

  const hasCostTooltip = cost !== undefined && cost > 0;
  const showMajorScale = cost !== undefined && cost > getMinorThreshold(currency);
  const messagesPerMinor = cost && cost > 0 ? getMinorUnitValue(currency) / cost : 0;
  const messagesPerMajor = cost && cost > 0 ? getMajorUnitValue(currency) / cost : 0;

  const showTooltip = useCallback(() => {
    if (!costRef.current) return;
    const rect = costRef.current.getBoundingClientRect();
    setTooltipPos({ top: rect.top - 8, left: rect.left + rect.width / 2 });
  }, []);

  const hideTooltip = useCallback(() => setTooltipPos(null), []);

  const imageAttachments = attachments?.filter((a) => a.mimeType.startsWith('image/')) ?? [];

  // Search term highlighting via DOM manipulation
  useEffect(() => {
    if (!bubbleRef.current) return;

    // Remove previous highlights
    bubbleRef.current.querySelectorAll('mark[data-search-highlight]').forEach((m) => {
      const parent = m.parentNode;
      if (parent) {
        parent.replaceChild(document.createTextNode(m.textContent || ''), m);
        parent.normalize();
      }
    });

    if (!highlightTerm) return;

    const term = highlightTerm.toLowerCase();
    const walker = document.createTreeWalker(
      bubbleRef.current,
      NodeFilter.SHOW_TEXT,
      null,
    );

    const matches: { node: Text; index: number }[] = [];
    let textNode: Text | null;
    while ((textNode = walker.nextNode() as Text | null)) {
      const idx = textNode.textContent?.toLowerCase().indexOf(term) ?? -1;
      if (idx !== -1) matches.push({ node: textNode, index: idx });
    }

    // Apply highlights in reverse order to not invalidate positions
    for (let i = matches.length - 1; i >= 0; i--) {
      const { node, index } = matches[i];
      const range = document.createRange();
      range.setStart(node, index);
      range.setEnd(node, index + highlightTerm.length);
      const mark = document.createElement('mark');
      mark.setAttribute('data-search-highlight', 'true');
      mark.style.background = 'var(--highlight-bg, rgba(243, 156, 18, 0.4))';
      mark.style.color = 'inherit';
      mark.style.borderRadius = '2px';
      mark.style.padding = '0 1px';
      range.surroundContents(mark);
    }
  }, [highlightTerm, content]);

  return (
    <BubbleWrapper $role={role}>
      <Bubble $role={role} ref={bubbleRef}>
        {attachments && attachments.length > 0 && (
          <AttachmentGrid>
            {attachments.map((att) => {
              const isImage = att.mimeType.startsWith('image/');
              if (isImage) {
                const imgIndex = imageAttachments.findIndex((a) => a.id === att.id);
                return (
                  <ThumbButton
                    key={att.id}
                    type="button"
                    aria-label={att.filename}
                    onClick={() => setLightboxIndex(imgIndex)}
                  >
                    <ThumbImage src={att.dataUrl} alt={att.filename} />
                  </ThumbButton>
                );
              }
              return (
                <FileThumb key={att.id} title={att.extractedText ? `${att.filename} (${t('chat.documentParsed')})` : att.filename}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    {att.extractedText ? (
                      <>
                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                        <polyline points="14 2 14 8 20 8" />
                        <line x1="8" y1="13" x2="16" y2="13" />
                        <line x1="8" y1="17" x2="13" y2="17" />
                      </>
                    ) : (
                      <>
                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                        <polyline points="14 2 14 8 20 8" />
                      </>
                    )}
                  </svg>
                  {att.filename}
                </FileThumb>
              );
            })}
          </AttachmentGrid>
        )}
        {isGeneratingImage && !content && (!attachments || attachments.length === 0) && (
          <ImageSkeleton />
        )}
        {content && (
          <Markdown
            remarkPlugins={role === 'user' ? [remarkGfm, remarkBreaks] : [remarkGfm]}
            rehypePlugins={[rehypeHighlight]}
            components={{
              pre: CodeBlockWrapper,
            }}
          >
            {content}
          </Markdown>
        )}
        {(createdAt || hasTokenInfo || modelId) && (
          <MetaRow>
            {modelId && role === 'assistant' && (
              <ModelBadge>{modelId}</ModelBadge>
            )}
            {createdAt && (
              <span>
                {new Date(createdAt).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' })}
                {' '}
                {new Date(createdAt).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
              </span>
            )}
            {hasTokenInfo && (
              <TokenBadge>
                {systemPromptTokens !== undefined && systemPromptTokens > 0 && (
                  <span title={t('chat.systemPromptTokensTooltip')}>Sys: ~{systemPromptTokens}</span>
                )}
                {tokensInput !== undefined && tokensInput > 0 && (
                  <span>{isEstimated ? '~' : ''}In: {tokensInput}</span>
                )}
                {tokensOutput !== undefined && tokensOutput > 0 && (
                  <span>{isEstimated ? '~' : ''}Out: {tokensOutput}{isEstimated ? ' (geschätzt)' : ''}</span>
                )}
                {cost !== undefined && (
                  <CostWrapper
                    ref={costRef}
                    tabIndex={0}
                    aria-describedby={hasCostTooltip ? tooltipId : undefined}
                    onMouseEnter={showTooltip}
                    onMouseLeave={hideTooltip}
                    onFocus={showTooltip}
                    onBlur={hideTooltip}
                  >
                    {isEstimated ? '~' : ''}{formatCurrency(cost, currency, 4)}
                  </CostWrapper>
                )}
              </TokenBadge>
            )}
            {role === 'assistant' && onSpeak && (
              <SpeakButton
                type="button"
                title={isSpeaking ? t('chat.stopReading') : t('chat.readAloud')}
                $active={isSpeaking}
                onClick={() => isSpeaking ? onStopSpeaking?.() : onSpeak(content)}
              >
                {isSpeaking ? (
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" stroke="none">
                    <rect x="6" y="6" width="12" height="12" rx="1" />
                  </svg>
                ) : (
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                    <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
                    <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                  </svg>
                )}
                {isSpeaking ? t('chat.stopReading') : t('chat.readAloud')}
              </SpeakButton>
            )}
            {onExportAudio && (
              <SaveAudioButton
                type="button"
                title={canExportAudio
                  ? (isExportingAudio ? t('chat.exportingAudio') : t('chat.saveAudio'))
                  : t('chat.saveAudioDisabled')
                }
                disabled={!canExportAudio || isExportingAudio}
                onClick={() => onExportAudio(content)}
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="7 10 12 15 17 10" />
                  <line x1="12" y1="15" x2="12" y2="3" />
                </svg>
                {isExportingAudio ? t('chat.exportingAudio') : t('chat.saveAudio')}
              </SaveAudioButton>
            )}
            {onFork && messageId && (
              <ForkButton
                type="button"
                title={t('chat.forkChat')}
                onClick={() => onFork(messageId)}
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="18" cy="18" r="3" />
                  <circle cx="6" cy="6" r="3" />
                  <circle cx="18" cy="6" r="3" />
                  <path d="M6 9v3a6 6 0 0 0 6 6h3" />
                  <path d="M18 9v6" />
                </svg>
                {t('chat.forkChat')}
              </ForkButton>
            )}
          </MetaRow>
        )}
      </Bubble>
      {lightboxIndex !== null && (
        <Lightbox
          attachments={imageAttachments}
          initialIndex={lightboxIndex}
          onClose={() => setLightboxIndex(null)}
        />
      )}
      {tooltipPos && hasCostTooltip && createPortal(
        <CostTooltip role="tooltip" id={tooltipId} $top={tooltipPos.top} $left={tooltipPos.left}>
          {showMajorScale
            ? t('chat.costTooltipMajor', {
                count: messagesPerMajor >= 1 ? Math.floor(messagesPerMajor) : messagesPerMajor.toFixed(2),
                unit: t(`currency.dollar${currency}`),
              } as Record<string, unknown>)
            : t('chat.costTooltipMinor', {
                count: messagesPerMinor >= 1 ? Math.floor(messagesPerMinor) : messagesPerMinor.toFixed(2),
                unit: t(`currency.cent${currency}`),
              } as Record<string, unknown>)
          }
        </CostTooltip>,
        document.body
      )}
    </BubbleWrapper>
  );
};
