import React, { useState, useRef, useEffect, useCallback } from 'react';
import styled from 'styled-components';
import { useTranslation } from 'react-i18next';
import { glassPanel, glassCard } from '@/styles/glass';
import { useUIStore } from '@/stores/uiStore';
import { useHealthStore } from '@/stores/healthStore';
import { GlassSelect, GlassButton, type GlassSelectGroup } from '@/components/ui';
import { StatusDot } from '@/components/shared/StatusDot';
import { MessageBubble } from './MessageBubble';
import { TypingIndicator } from './TypingIndicator';

interface ProviderGroup {
  id: string;
  name: string;
  hasKey: boolean;
  models: { modelId: string; name: string; contextWindow?: number }[];
}

type Phase = 'idle' | 'streamingA' | 'streamingB' | 'done';

interface CompareViewProps {
  onBack: () => void;
}

const Container = styled.div`
  display: flex;
  flex-direction: column;
  height: 100%;
  width: 100%;
  overflow: hidden;
`;

const Header = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.sm};
  padding: ${({ theme }) => theme.spacing.md};
  border-bottom: 1px solid ${({ theme }) => theme.glass.border};
`;

const HeaderTitle = styled.h2`
  margin: 0;
  font-size: ${({ theme }) => theme.typography.sizes.md};
  font-weight: ${({ theme }) => theme.typography.weights.semibold};
  color: ${({ theme }) => theme.colors.text};
  flex: 1;
`;

const BackButton = styled.button`
  display: flex;
  align-items: center;
  gap: 4px;
  padding: ${({ theme }) => `${theme.spacing.xs} ${theme.spacing.sm}`};
  border: none;
  border-radius: ${({ theme }) => theme.borderRadius.md};
  background: transparent;
  color: ${({ theme }) => theme.colors.textSecondary};
  font-family: ${({ theme }) => theme.typography.fontFamily};
  font-size: ${({ theme }) => theme.typography.sizes.sm};
  cursor: pointer;
  transition: all ${({ theme }) => theme.transitions.fast};

  &:hover {
    background: ${({ theme }) => theme.glass.backgroundHover};
    color: ${({ theme }) => theme.colors.text};
  }
`;

const ModelRow = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: ${({ theme }) => theme.spacing.md};
  padding: ${({ theme }) => theme.spacing.md};
  border-bottom: 1px solid ${({ theme }) => theme.glass.border};
`;

const ModelLabel = styled.div`
  font-size: ${({ theme }) => theme.typography.sizes.xs};
  font-weight: ${({ theme }) => theme.typography.weights.semibold};
  color: ${({ theme }) => theme.colors.textMuted};
  text-transform: uppercase;
  letter-spacing: 0.5px;
  margin-bottom: ${({ theme }) => theme.spacing.xs};
`;

const SplitPane = styled.div`
  flex: 1;
  display: grid;
  grid-template-columns: 1fr 1fr;
  overflow: hidden;
`;

const ResponsePane = styled.div`
  display: flex;
  flex-direction: column;
  overflow-y: auto;
  padding: ${({ theme }) => theme.spacing.md};

  &:first-child {
    border-right: 1px solid ${({ theme }) => theme.glass.border};
  }
`;

const PaneHeader = styled.div`
  ${glassCard}
  padding: ${({ theme }) => `${theme.spacing.xs} ${theme.spacing.sm}`};
  margin-bottom: ${({ theme }) => theme.spacing.sm};
  font-size: ${({ theme }) => theme.typography.sizes.xs};
  font-weight: ${({ theme }) => theme.typography.weights.semibold};
  color: ${({ theme }) => theme.colors.textMuted};
  text-align: center;
`;

const EmptyPane = styled.div`
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  color: ${({ theme }) => theme.colors.textMuted};
  font-size: ${({ theme }) => theme.typography.sizes.sm};
  opacity: 0.6;
`;

const InputRow = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.sm};
  padding: ${({ theme }) => theme.spacing.md};
  border-top: 1px solid ${({ theme }) => theme.glass.border};
`;

const CompareInput = styled.input`
  ${glassPanel}
  flex: 1;
  padding: ${({ theme }) => `${theme.spacing.sm} ${theme.spacing.md}`};
  border-radius: ${({ theme }) => theme.borderRadius.md};
  color: ${({ theme }) => theme.colors.text};
  font-family: ${({ theme }) => theme.typography.fontFamily};
  font-size: ${({ theme }) => theme.typography.sizes.md};

  &::placeholder {
    color: ${({ theme }) => theme.colors.textMuted};
  }

  &:focus {
    outline: 2px solid ${({ theme }) => theme.colors.primary};
    outline-offset: -2px;
  }
`;

const UserMessageCard = styled.div`
  ${glassCard}
  padding: ${({ theme }) => theme.spacing.md};
  margin-bottom: ${({ theme }) => theme.spacing.md};
  border-left: 3px solid ${({ theme }) => theme.colors.primary};
  color: ${({ theme }) => theme.colors.text};
  font-size: ${({ theme }) => theme.typography.sizes.sm};
  word-break: break-word;
`;

export const CompareView: React.FC<CompareViewProps> = ({ onBack }) => {
  const { t } = useTranslation();
  const [providers, setProviders] = useState<ProviderGroup[]>([]);
  const [modelA, setModelA] = useState('');
  const [modelB, setModelB] = useState('');
  const [input, setInput] = useState('');
  const [userMessage, setUserMessage] = useState('');
  const [phase, setPhase] = useState<Phase>('idle');
  const [responseA, setResponseA] = useState('');
  const [responseB, setResponseB] = useState('');
  const [streamingA, setStreamingA] = useState('');
  const [streamingB, setStreamingB] = useState('');

  const phaseRef = useRef<Phase>('idle');
  const pendingMessageRef = useRef('');
  const modelBRef = useRef('');

  // Load providers (same logic as ModelSelector)
  useEffect(() => {
    async function loadProviders() {
      if (!window.electronAPI) {
        setProviders([
          {
            id: 'openai', name: 'OpenAI', hasKey: true,
            models: [
              { modelId: 'gpt-4o', name: 'GPT-4o' },
              { modelId: 'gpt-4-turbo', name: 'GPT-4 Turbo' },
              { modelId: 'gpt-3.5-turbo', name: 'GPT-3.5 Turbo' },
            ],
          },
          {
            id: 'anthropic', name: 'Anthropic', hasKey: true,
            models: [
              { modelId: 'claude-opus-4-6', name: 'Claude Opus 4.6' },
              { modelId: 'claude-sonnet-4-6', name: 'Claude Sonnet 4.6' },
              { modelId: 'claude-haiku-4-5-20251001', name: 'Claude Haiku 4.5' },
            ],
          },
          {
            id: 'google', name: 'Google', hasKey: true,
            models: [
              { modelId: 'gemini-2.0-flash', name: 'Gemini 2.0 Flash' },
              { modelId: 'gemini-1.5-pro', name: 'Gemini 1.5 Pro' },
            ],
          },
        ]);
        return;
      }

      try {
        const providerList = await window.electronAPI.providerList();
        const groups: ProviderGroup[] = [];
        for (const p of providerList) {
          const models = await window.electronAPI.modelListByProvider(p.id);
          groups.push({
            id: p.id,
            name: p.name,
            hasKey: p.hasKey,
            models: models.map((m) => ({
              modelId: m.modelId,
              name: m.name,
              contextWindow: m.contextWindow,
            })),
          });
        }
        setProviders(groups);
      } catch {
        // Silent fail
      }
    }

    loadProviders();
  }, []);

  // Start streaming Model B after Model A completes
  const startModelB = useCallback(() => {
    const [providerIdB, ...modelPartsB] = modelBRef.current.split(':');
    const modelIdB = modelPartsB.join(':');

    phaseRef.current = 'streamingB';
    setPhase('streamingB');

    const messages = [{ role: 'user' as const, content: pendingMessageRef.current }];
    window.electronAPI?.messageStream(providerIdB, modelIdB, messages);
  }, []);

  // Set up stream listeners for compare mode
  useEffect(() => {
    if (!window.electronAPI) return;

    const unsubChunk = window.electronAPI.onStreamChunk((chunk: string) => {
      if (phaseRef.current === 'streamingA') {
        setStreamingA((prev) => prev + chunk);
      } else if (phaseRef.current === 'streamingB') {
        setStreamingB((prev) => prev + chunk);
      }
    });

    const unsubEnd = window.electronAPI.onStreamEnd((data: unknown) => {
      const { fullText } = data as {
        fullText: string;
        usage: { inputTokens: number; outputTokens: number };
      };

      if (phaseRef.current === 'streamingA') {
        setResponseA(fullText);
        setStreamingA('');
        startModelB();
      } else if (phaseRef.current === 'streamingB') {
        setResponseB(fullText);
        setStreamingB('');
        phaseRef.current = 'done';
        setPhase('done');
        useUIStore.getState().setCompareActive(false);
      }
    });

    const unsubError = window.electronAPI.onStreamError((error: string) => {
      if (phaseRef.current === 'streamingA') {
        setResponseA(`**Error:** ${error}`);
        setStreamingA('');
        startModelB();
      } else if (phaseRef.current === 'streamingB') {
        setResponseB(`**Error:** ${error}`);
        setStreamingB('');
        phaseRef.current = 'done';
        setPhase('done');
        useUIStore.getState().setCompareActive(false);
      }
    });

    return () => {
      unsubChunk();
      unsubEnd();
      unsubError();
      // Ensure compareActive is reset on unmount
      useUIStore.getState().setCompareActive(false);
    };
  }, [startModelB]);

  const handleSend = useCallback(() => {
    if (!input.trim() || !modelA || !modelB) return;
    if (phase === 'streamingA' || phase === 'streamingB') return;

    // Reset state
    setResponseA('');
    setResponseB('');
    setStreamingA('');
    setStreamingB('');
    setUserMessage(input.trim());

    const [providerIdA, ...modelPartsA] = modelA.split(':');
    const modelIdA = modelPartsA.join(':');

    modelBRef.current = modelB;
    pendingMessageRef.current = input.trim();

    // Set compare active so useChat ignores stream events
    useUIStore.getState().setCompareActive(true);

    phaseRef.current = 'streamingA';
    setPhase('streamingA');

    setInput('');

    const messages = [{ role: 'user' as const, content: pendingMessageRef.current }];
    window.electronAPI?.messageStream(providerIdA, modelIdA, messages);
  }, [input, modelA, modelB, phase]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const healthStates = useHealthStore((s) => s.states);

  const groups: GlassSelectGroup[] = providers
    .filter((provider) => provider.hasKey)
    .map((provider) => {
      const providerHealth = healthStates[provider.id]?.status ?? 'idle';
      return {
        label: provider.name,
        options: provider.models.map((model) => ({
          value: `${provider.id}:${model.modelId}`,
          label: model.name,
          icon: <StatusDot $status={providerHealth} />,
        })),
      };
    });

  const getModelLabel = (value: string) => {
    for (const provider of providers) {
      for (const model of provider.models) {
        if (`${provider.id}:${model.modelId}` === value) {
          return model.name;
        }
      }
    }
    return value;
  };

  const isStreaming = phase === 'streamingA' || phase === 'streamingB';
  const canSend = input.trim().length > 0 && modelA && modelB && !isStreaming;

  return (
    <Container>
      <Header>
        <BackButton onClick={onBack} type="button">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="15 18 9 12 15 6" />
          </svg>
          {t('app.back')}
        </BackButton>
        <HeaderTitle>{t('chat.compareTitle')}</HeaderTitle>
      </Header>

      <ModelRow>
        <div>
          <ModelLabel>{t('chat.compareModelA')}</ModelLabel>
          <GlassSelect
            value={modelA}
            onChange={setModelA}
            groups={groups}
            aria-label={t('chat.compareModelA')}
          />
        </div>
        <div>
          <ModelLabel>{t('chat.compareModelB')}</ModelLabel>
          <GlassSelect
            value={modelB}
            onChange={setModelB}
            groups={groups}
            aria-label={t('chat.compareModelB')}
          />
        </div>
      </ModelRow>

      <SplitPane>
        <ResponsePane>
          <PaneHeader>{modelA ? getModelLabel(modelA) : t('chat.compareModelA')}</PaneHeader>
          {userMessage && <UserMessageCard>{userMessage}</UserMessageCard>}
          {responseA ? (
            <MessageBubble role="assistant" content={responseA} />
          ) : streamingA ? (
            <MessageBubble role="assistant" content={streamingA} />
          ) : phase === 'streamingA' ? (
            <TypingIndicator />
          ) : !userMessage ? (
            <EmptyPane>{t('chat.compareHint')}</EmptyPane>
          ) : null}
        </ResponsePane>
        <ResponsePane>
          <PaneHeader>{modelB ? getModelLabel(modelB) : t('chat.compareModelB')}</PaneHeader>
          {userMessage && <UserMessageCard>{userMessage}</UserMessageCard>}
          {responseB ? (
            <MessageBubble role="assistant" content={responseB} />
          ) : streamingB ? (
            <MessageBubble role="assistant" content={streamingB} />
          ) : phase === 'streamingB' ? (
            <TypingIndicator />
          ) : phase === 'streamingA' ? (
            <EmptyPane>{t('chat.compareWaiting')}</EmptyPane>
          ) : !userMessage ? (
            <EmptyPane>{t('chat.compareHint')}</EmptyPane>
          ) : null}
        </ResponsePane>
      </SplitPane>

      <InputRow>
        <CompareInput
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={t('chat.inputPlaceholder')}
          disabled={isStreaming}
        />
        <GlassButton onClick={handleSend} disabled={!canSend}>
          {t('chat.compareSend')}
        </GlassButton>
      </InputRow>
    </Container>
  );
};
