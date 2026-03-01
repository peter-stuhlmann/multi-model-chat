import React from 'react';
import styled from 'styled-components';
import { glassPanel } from '@/styles/glass';

export interface ChatItemData {
  id: string;
  title: string;
  updatedAt: number;
}

interface ChatItemProps {
  chat: ChatItemData;
  active?: boolean;
  onClick: (id: string) => void;
}

const ItemWrapper = styled.button<{ $active: boolean }>`
  ${glassPanel}
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.xs};
  padding: ${({ theme }) => `${theme.spacing.sm} ${theme.spacing.md}`};
  border-radius: ${({ theme }) => theme.borderRadius.md};
  cursor: pointer;
  text-align: left;
  color: ${({ theme }) => theme.colors.text};
  font-family: ${({ theme }) => theme.typography.fontFamily};
  transition: all ${({ theme }) => theme.transitions.fast};

  ${({ $active, theme }) =>
    $active &&
    `
    background: ${theme.glass.backgroundHover};
    border-color: ${theme.colors.primary};
  `}

  &:hover {
    background: ${({ theme }) => theme.glass.backgroundHover};
  }

  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.colors.primary};
    outline-offset: 2px;
  }
`;

const Title = styled.span`
  font-size: ${({ theme }) => theme.typography.sizes.sm};
  font-weight: ${({ theme }) => theme.typography.weights.medium};
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

const Timestamp = styled.span`
  font-size: ${({ theme }) => theme.typography.sizes.xs};
  color: ${({ theme }) => theme.colors.textMuted};
`;

function formatRelativeTime(timestamp: number): string {
  const now = Date.now();
  const diff = now - timestamp;
  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (seconds < 60) return 'gerade eben';
  if (minutes < 60) return `vor ${minutes} Min.`;
  if (hours < 24) return `vor ${hours} Std.`;
  if (days < 7) return `vor ${days} T.`;
  return new Date(timestamp).toLocaleDateString('de-DE');
}

export const ChatItem: React.FC<ChatItemProps> = ({ chat, active = false, onClick }) => {
  return (
    <ItemWrapper
      $active={active}
      onClick={() => onClick(chat.id)}
      type="button"
    >
      <Title>{chat.title}</Title>
      <Timestamp>{formatRelativeTime(chat.updatedAt)}</Timestamp>
    </ItemWrapper>
  );
};
