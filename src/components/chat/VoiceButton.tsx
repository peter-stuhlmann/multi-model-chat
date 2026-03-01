import React, { useEffect, useRef } from 'react';
import styled, { keyframes } from 'styled-components';
import { glassPanel } from '@/styles/glass';
import { useTranslation } from 'react-i18next';
import gsap from 'gsap';

interface VoiceButtonProps {
  onTranscript: (text: string) => void;
  isRecording?: boolean;
  onClick?: () => void;
  disabled?: boolean;
}

const pulse = keyframes`
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.2); }
`;

const Button = styled.button<{ $recording: boolean }>`
  ${glassPanel}
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: ${({ theme }) => theme.borderRadius.full};
  border: none;
  background: ${({ theme, $recording }) =>
    $recording ? `${theme.colors.error}20` : 'transparent'};
  color: ${({ theme, $recording }) =>
    $recording ? theme.colors.error : theme.colors.textSecondary};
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

const RecordingDot = styled.span`
  position: absolute;
  top: 4px;
  right: 4px;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: ${({ theme }) => theme.colors.error};
  animation: ${pulse} 1.5s ease-in-out infinite;
`;

const MicIcon: React.FC = () => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
    <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
    <line x1="12" y1="19" x2="12" y2="23" />
    <line x1="8" y1="23" x2="16" y2="23" />
  </svg>
);

export const VoiceButton: React.FC<VoiceButtonProps> = ({
  onTranscript: _onTranscript,
  isRecording = false,
  onClick,
  disabled = false,
}) => {
  const { t } = useTranslation();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const tweenRef = useRef<gsap.core.Tween | null>(null);

  useEffect(() => {
    if (isRecording && buttonRef.current) {
      tweenRef.current = gsap.to(buttonRef.current, {
        scale: 1.2,
        duration: 0.6,
        repeat: -1,
        yoyo: true,
        ease: 'power1.inOut',
      });
    } else {
      if (tweenRef.current) {
        tweenRef.current.kill();
        tweenRef.current = null;
      }
      if (buttonRef.current) {
        gsap.set(buttonRef.current, { scale: 1 });
      }
    }

    return () => {
      if (tweenRef.current) {
        tweenRef.current.kill();
      }
    };
  }, [isRecording]);

  const label = isRecording
    ? t('chat.voiceStopRecording')
    : t('chat.voiceInput');

  return (
    <Button
      ref={buttonRef}
      type="button"
      aria-label={label}
      aria-pressed={isRecording}
      onClick={onClick}
      disabled={disabled}
      $recording={isRecording}
    >
      <MicIcon />
      {isRecording && <RecordingDot data-testid="recording-indicator" />}
    </Button>
  );
};
