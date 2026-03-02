import React from 'react';
import styled, { css, keyframes } from 'styled-components';
import { useTranslation } from 'react-i18next';
import { useSettingsStore } from '@/stores/settingsStore';

interface ContextBarProps {
  messages: { role: string; tokensInput?: number; tokensOutput?: number }[];
  isStreaming: boolean;
  isSummarizing?: boolean;
  onSummarize: () => void;
}

const Bar = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.sm};
  padding: ${({ theme }) => `2px ${theme.spacing.md}`};
  font-size: ${({ theme }) => theme.typography.sizes.xs};
  color: ${({ theme }) => theme.colors.textMuted};
  min-height: 24px;
`;

const ProgressTrack = styled.div`
  flex: 1;
  height: 4px;
  border-radius: 2px;
  background: ${({ theme }) => theme.glass.background};
  border: 1px solid ${({ theme }) => theme.glass.border};
  overflow: hidden;
  min-width: 60px;
`;

const ProgressFill = styled.div<{ $percent: number }>`
  height: 100%;
  border-radius: 2px;
  width: ${({ $percent }) => Math.min($percent, 100)}%;
  transition: width ${({ theme }) => theme.transitions.normal},
              background ${({ theme }) => theme.transitions.normal};
  background: ${({ $percent, theme }) =>
    $percent > 90
      ? theme.colors.error
      : $percent > 70
        ? theme.colors.warning
        : theme.colors.primary};
`;

const Label = styled.span`
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
`;

const spin = keyframes`
  to { transform: rotate(360deg); }
`;

const Spinner = styled.span`
  display: inline-block;
  width: 12px;
  height: 12px;
  border: 1.5px solid ${({ theme }) => theme.colors.textMuted};
  border-top-color: ${({ theme }) => theme.colors.primary};
  border-radius: 50%;
  animation: ${spin} 0.6s linear infinite;
`;

const SummarizeButton = styled.button<{ $loading?: boolean }>`
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 8px;
  border: 1px solid ${({ theme }) => theme.glass.border};
  border-radius: ${({ theme }) => theme.borderRadius.sm};
  background: ${({ theme }) => theme.glass.background};
  color: ${({ theme }) => theme.colors.textSecondary};
  font-size: ${({ theme }) => theme.typography.sizes.xs};
  font-family: ${({ theme }) => theme.typography.fontFamily};
  cursor: pointer;
  white-space: nowrap;
  transition: all ${({ theme }) => theme.transitions.fast};

  &:hover:not(:disabled) {
    color: ${({ theme }) => theme.colors.text};
    border-color: ${({ theme }) => theme.colors.primary};
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  ${({ $loading }) =>
    $loading &&
    css`
      pointer-events: none;
    `}
`;

const CountdownLabel = styled.span`
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
  color: ${({ theme }) => theme.colors.textMuted};
  opacity: 0.8;
`;

function formatTokenCount(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(0)}k`;
  return String(n);
}

export const ContextBar: React.FC<ContextBarProps> = ({
  messages,
  isStreaming,
  onSummarize,
}) => {
  const { t } = useTranslation();
  const contextWindow = useSettingsStore((s) => s.activeContextWindow);
  const autoSummarize = useSettingsStore((s) => s.autoSummarize);

  if (!contextWindow) return null;

  // Find the last assistant message with token info
  const assistantMsgs = messages.filter((m) => m.role === 'assistant' && m.tokensInput && m.tokensInput > 0);
  const lastAssistant = assistantMsgs[assistantMsgs.length - 1];
  const usedTokens = lastAssistant
    ? (lastAssistant.tokensInput ?? 0) + (lastAssistant.tokensOutput ?? 0)
    : 0;
  const percent = contextWindow > 0 ? (usedTokens / contextWindow) * 100 : 0;

  const hasMessages = messages.length > 0;
  const isSummarizing = isStreaming; // during summarization, streaming is active

  // Auto-summarize countdown
  const autoThreshold = contextWindow * 0.8;
  const tokensUntilAuto = Math.max(0, Math.round(autoThreshold - usedTokens));
  const showCountdown = autoSummarize && usedTokens > 0 && tokensUntilAuto > 0;

  return (
    <Bar>
      <Label>
        {t('chat.contextUsage')}: {usedTokens > 0 ? formatTokenCount(usedTokens) : '–'} / {formatTokenCount(contextWindow)}
        {usedTokens > 0 && ` (${Math.round(percent)}%)`}
      </Label>
      <ProgressTrack>
        <ProgressFill $percent={percent} />
      </ProgressTrack>
      {showCountdown && (
        <CountdownLabel title={t('chat.autoSummarizeCountdownTooltip')}>
          Auto in ~{formatTokenCount(tokensUntilAuto)}
        </CountdownLabel>
      )}
      {hasMessages && (
        <SummarizeButton
          onClick={onSummarize}
          disabled={isStreaming || messages.length < 2}
          $loading={isSummarizing}
          title={t('chat.summarizeContext')}
        >
          {isSummarizing ? (
            <>
              <Spinner />
              {t('chat.summarizing')}
            </>
          ) : (
            <>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="4 14 10 14 10 20" />
                <polyline points="20 10 14 10 14 4" />
                <line x1="14" y1="10" x2="21" y2="3" />
                <line x1="3" y1="21" x2="10" y2="14" />
              </svg>
              {t('chat.summarizeContext')}
            </>
          )}
        </SummarizeButton>
      )}
    </Bar>
  );
};
