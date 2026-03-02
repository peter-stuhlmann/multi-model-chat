import React, { useState, useEffect, useCallback, useRef } from 'react';
import styled from 'styled-components';
import { useTranslation } from 'react-i18next';
import { glassPanel } from '@/styles/glass';

interface SystemPromptEditorProps {
  chatId: string | null;
  chatSystemPrompt?: string | null;
  globalSystemPrompt: string;
  onSaveChatPrompt: (chatId: string, prompt: string | null) => void;
}

const Wrapper = styled.div`
  position: relative;
`;

const ToggleButton = styled.button<{ $hasPrompt: boolean }>`
  display: flex;
  align-items: center;
  gap: 4px;
  padding: ${({ theme }) => `${theme.spacing.xs} ${theme.spacing.sm}`};
  border: 1px solid ${({ $hasPrompt, theme }) =>
    $hasPrompt ? theme.colors.primary + '60' : theme.glass.border};
  border-radius: ${({ theme }) => theme.borderRadius.md};
  background: ${({ $hasPrompt, theme }) =>
    $hasPrompt ? theme.colors.primary + '18' : theme.glass.background};
  color: ${({ $hasPrompt, theme }) =>
    $hasPrompt ? theme.colors.primary : theme.colors.textSecondary};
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

const Panel = styled.div`
  ${glassPanel}
  position: absolute;
  top: 100%;
  left: 0;
  margin-top: ${({ theme }) => theme.spacing.xs};
  padding: ${({ theme }) => theme.spacing.sm};
  border-radius: ${({ theme }) => theme.borderRadius.md};
  min-width: 320px;
  z-index: 50;
`;

const TextArea = styled.textarea`
  width: 100%;
  min-height: 60px;
  max-height: 150px;
  resize: vertical;
  border: 1px solid ${({ theme }) => theme.glass.border};
  border-radius: ${({ theme }) => theme.borderRadius.sm};
  background: ${({ theme }) => theme.glass.background};
  color: ${({ theme }) => theme.colors.text};
  font-family: ${({ theme }) => theme.typography.fontFamily};
  font-size: ${({ theme }) => theme.typography.sizes.sm};
  padding: ${({ theme }) => theme.spacing.sm};
  outline: none;
  line-height: 1.5;

  &:focus {
    border-color: ${({ theme }) => theme.colors.primary};
  }

  &::placeholder {
    color: ${({ theme }) => theme.colors.textMuted};
  }
`;

const Footer = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: ${({ theme }) => theme.spacing.xs};
`;

const Hint = styled.span`
  font-size: ${({ theme }) => theme.typography.sizes.xs};
  color: ${({ theme }) => theme.colors.textMuted};
`;

const ButtonRow = styled.div`
  display: flex;
  gap: ${({ theme }) => theme.spacing.xs};
`;

const SmallButton = styled.button<{ $variant?: 'danger' }>`
  padding: 3px 10px;
  border: 1px solid ${({ theme }) => theme.glass.border};
  border-radius: ${({ theme }) => theme.borderRadius.sm};
  background: ${({ $variant, theme }) =>
    $variant === 'danger' ? theme.colors.error + '18' : 'transparent'};
  color: ${({ $variant, theme }) =>
    $variant === 'danger' ? theme.colors.error : theme.colors.text};
  font-family: ${({ theme }) => theme.typography.fontFamily};
  font-size: ${({ theme }) => theme.typography.sizes.xs};
  cursor: pointer;
  transition: all ${({ theme }) => theme.transitions.fast};

  &:hover {
    background: ${({ $variant, theme }) =>
      $variant === 'danger' ? theme.colors.error + '30' : theme.glass.backgroundHover};
  }
`;

const SystemIcon = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 20h9" />
    <path d="M16.5 3.5a2.121 2.121 0 013 3L7 19l-4 1 1-4L16.5 3.5z" />
  </svg>
);

export const SystemPromptEditor: React.FC<SystemPromptEditorProps> = ({
  chatId,
  chatSystemPrompt,
  globalSystemPrompt,
  onSaveChatPrompt,
}) => {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const effectivePrompt = chatSystemPrompt || globalSystemPrompt;
  const isUsingGlobal = !chatSystemPrompt && !!globalSystemPrompt;
  const hasPrompt = !!effectivePrompt;

  useEffect(() => {
    setDraft(chatSystemPrompt || '');
  }, [chatId, chatSystemPrompt]);

  useEffect(() => {
    if (open) textareaRef.current?.focus();
  }, [open]);

  const handleSave = useCallback(() => {
    if (!chatId) return;
    const trimmed = draft.trim();
    onSaveChatPrompt(chatId, trimmed || null);
    setOpen(false);
  }, [chatId, draft, onSaveChatPrompt]);

  const handleClear = useCallback(() => {
    if (!chatId) return;
    setDraft('');
    onSaveChatPrompt(chatId, null);
    setOpen(false);
  }, [chatId, onSaveChatPrompt]);

  if (!chatId) return null;

  return (
    <Wrapper>
      <ToggleButton
        $hasPrompt={hasPrompt}
        onClick={() => setOpen((prev) => !prev)}
        title={t('chat.systemPrompt')}
      >
        <SystemIcon />
        {t('chat.systemPrompt')}
        {isUsingGlobal && <Hint>({t('chat.systemPromptGlobal')})</Hint>}
      </ToggleButton>

      {open && (
        <Panel>
          <TextArea
            ref={textareaRef}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={
              globalSystemPrompt
                ? `${t('chat.systemPromptGlobalFallback')}\n\n${globalSystemPrompt}`
                : t('chat.systemPromptPlaceholder')
            }
          />
          <Footer>
            <Hint>
              {draft.trim()
                ? t('chat.systemPromptChatSpecific')
                : globalSystemPrompt
                  ? t('chat.systemPromptUsingGlobal')
                  : t('chat.systemPromptNone')}
            </Hint>
            <ButtonRow>
              {chatSystemPrompt && (
                <SmallButton $variant="danger" onClick={handleClear}>
                  {t('chat.systemPromptClear')}
                </SmallButton>
              )}
              <SmallButton onClick={handleSave}>
                {t('app.save')}
              </SmallButton>
            </ButtonRow>
          </Footer>
        </Panel>
      )}
    </Wrapper>
  );
};
