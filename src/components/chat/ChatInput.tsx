import React, { useState, useRef, useCallback, useEffect } from 'react';
import styled from 'styled-components';
import { glassPanel } from '@/styles/glass';
import { useTranslation } from 'react-i18next';
import { AttachButton } from './AttachButton';
import { AttachmentPreview } from './AttachmentPreview';
import { VoiceButton } from './VoiceButton';
import { useSettingsStore } from '@/stores/settingsStore';

interface ChatInputProps {
  onSend: (content: string, files?: File[]) => void;
  onAbort?: () => void;
  isRecording?: boolean;
  onToggleRecording?: () => void;
  disabled?: boolean;
  loading?: boolean;
  voiceTranscript?: string;
  isGeneratingImage?: boolean;
}

const Wrapper = styled.div`
  display: flex;
  flex-direction: column;
  margin: ${({ theme }) => `0 ${theme.spacing.md} ${theme.spacing.md}`};
  gap: 0;
`;

const InputBar = styled.div`
  ${glassPanel}
  display: flex;
  align-items: flex-end;
  gap: ${({ theme }) => theme.spacing.sm};
  padding: ${({ theme }) => `${theme.spacing.sm} ${theme.spacing.md}`};
  border-radius: ${({ theme }) => theme.borderRadius.lg};

  @media (max-width: 360px) {
    flex-wrap: wrap;
    gap: ${({ theme }) => theme.spacing.xs};
  }
`;

const TextArea = styled.textarea`
  flex: 1;
  resize: none;
  border: none;
  outline: none;
  background: transparent;
  color: ${({ theme }) => theme.colors.text};
  font-family: ${({ theme }) => theme.typography.fontFamily};
  font-size: ${({ theme }) => theme.typography.sizes.md};
  line-height: 1.5;
  max-height: calc(1.5em * 5 + 16px);
  overflow-y: auto;
  padding: ${({ theme }) => theme.spacing.xs};

  &::placeholder {
    color: ${({ theme }) => theme.colors.textMuted};
  }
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
  flex-shrink: 0;

  &:hover:not(:disabled) {
    background: ${({ theme }) => theme.glass.backgroundHover};
    color: ${({ theme }) => theme.colors.text};
  }

  &:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }

  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.colors.primary};
    outline-offset: 2px;
  }
`;

const SendButton = styled(IconButton)<{ $imageMode?: boolean }>`
  background: ${({ theme, $imageMode }) => $imageMode ? theme.colors.accent || '#e67e22' : theme.colors.primary};
  color: white;

  &:hover:not(:disabled) {
    background: ${({ theme, $imageMode }) => $imageMode ? (theme.colors.accent || '#e67e22') : theme.colors.primaryHover};
    opacity: ${({ $imageMode }) => $imageMode ? 0.85 : 1};
    color: white;
  }
`;

const ImageToggle = styled(IconButton)<{ $active: boolean }>`
  background: ${({ theme, $active }) => $active ? (theme.colors.accent || '#e67e22') : 'transparent'};
  color: ${({ $active }) => $active ? 'white' : 'inherit'};
  border: 1px solid ${({ theme, $active }) => $active ? (theme.colors.accent || '#e67e22') : 'transparent'};
  transform: ${({ $active }) => $active ? 'scale(1.1)' : 'scale(1)'};

  &:hover:not(:disabled) {
    background: ${({ theme, $active }) => $active ? (theme.colors.accent || '#e67e22') : theme.glass.backgroundHover};
    opacity: ${({ $active }) => $active ? 0.85 : 1};
    color: ${({ theme, $active }) => $active ? 'white' : theme.colors.text};
  }
`;

const SendIcon: React.FC = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="22" y1="2" x2="11" y2="13" />
    <polygon points="22 2 15 22 11 13 2 9 22 2" />
  </svg>
);

const ImageIcon: React.FC = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
    <circle cx="8.5" cy="8.5" r="1.5" />
    <polyline points="21 15 16 10 5 21" />
  </svg>
);

const StopIcon: React.FC = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
    <rect x="6" y="6" width="12" height="12" rx="2" />
  </svg>
);

const StopButton = styled(IconButton)`
  background: ${({ theme }) => theme.colors.error};
  color: white;

  &:hover:not(:disabled) {
    background: ${({ theme }) => theme.colors.error};
    opacity: 0.85;
    color: white;
  }
`;

export const ChatInput: React.FC<ChatInputProps> = ({
  onSend,
  onAbort,
  isRecording = false,
  onToggleRecording,
  disabled = false,
  loading = false,
  voiceTranscript,
  isGeneratingImage = false,
}) => {
  const { t } = useTranslation();
  const voiceEnabled = useSettingsStore((s) => s.voiceEnabled);
  const supportsImageGen = useSettingsStore((s) => s.activeModelSupportsImageGen);
  const [value, setValue] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [imageMode, setImageMode] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const lastTranscriptRef = useRef('');

  // Auto-disable image mode when switching to a model that doesn't support it
  useEffect(() => {
    if (!supportsImageGen) setImageMode(false);
  }, [supportsImageGen]);

  const adjustHeight = useCallback(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = 'auto';
      textarea.style.height = `${textarea.scrollHeight}px`;
    }
  }, []);

  useEffect(() => {
    adjustHeight();
  }, [value, adjustHeight]);

  // Keep focus on textarea — refocus after AI response finishes
  useEffect(() => {
    if (!loading && !disabled) {
      textareaRef.current?.focus();
    }
  }, [loading, disabled]);

  // Insert voice transcript into text area
  useEffect(() => {
    if (voiceTranscript && voiceTranscript !== lastTranscriptRef.current) {
      lastTranscriptRef.current = voiceTranscript;
      setValue((prev) => (prev ? prev + ' ' + voiceTranscript : voiceTranscript));
    }
  }, [voiceTranscript]);

  const handleSend = useCallback(() => {
    const trimmed = value.trim();
    const hasContent = trimmed.length > 0 || files.length > 0;
    if (hasContent) {
      const message = imageMode && trimmed ? `/image ${trimmed}` : trimmed;
      onSend(message, files.length > 0 ? files : undefined);
      setValue('');
      setFiles([]);
    }
  }, [value, files, onSend, imageMode]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        handleSend();
      }
    },
    [handleSend]
  );

  const handleTranscript = useCallback((text: string) => {
    setValue((prev) => (prev ? prev + ' ' + text : text));
  }, []);

  const handleAttach = useCallback((newFiles: File[]) => {
    setFiles((prev) => [...prev, ...newFiles]);
  }, []);

  const handleRemoveFile = useCallback((index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const isEmpty = value.trim().length === 0 && files.length === 0;

  return (
    <Wrapper>
      <AttachmentPreview files={files} onRemove={handleRemoveFile} />
      <InputBar>
        <AttachButton
          onAttach={handleAttach}
          disabled={disabled || loading}
        />

        {supportsImageGen && (
          <ImageToggle
            type="button"
            $active={imageMode}
            title={imageMode ? t('chat.imageModeOff') : t('chat.generateImage')}
            disabled={disabled || loading || isGeneratingImage}
            onClick={() => setImageMode((prev) => !prev)}
          >
            <ImageIcon />
          </ImageToggle>
        )}

        <TextArea
          ref={textareaRef}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={imageMode ? t('chat.imagePromptPlaceholder') : t('chat.inputPlaceholder')}
          aria-label={imageMode ? t('chat.imagePromptPlaceholder') : t('chat.inputPlaceholder')}
          rows={1}
          disabled={disabled || loading}
        />

        {voiceEnabled && (
          <VoiceButton
            onTranscript={handleTranscript}
            isRecording={isRecording}
            onClick={onToggleRecording}
            disabled={disabled || loading}
          />
        )}

        {loading && onAbort ? (
          <StopButton
            type="button"
            aria-label={t('chat.stop')}
            onClick={onAbort}
          >
            <StopIcon />
          </StopButton>
        ) : (
          <SendButton
            type="button"
            $imageMode={imageMode}
            aria-label={imageMode ? t('chat.generateImage') : t('chat.send')}
            onClick={handleSend}
            disabled={isEmpty || disabled || loading}
          >
            {imageMode ? <ImageIcon /> : <SendIcon />}
          </SendButton>
        )}
      </InputBar>
    </Wrapper>
  );
};
