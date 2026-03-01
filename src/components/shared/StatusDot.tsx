import styled, { keyframes } from 'styled-components';
import type { HealthStatus } from '@/stores/healthStore';

const pulse = keyframes`
  0%, 100% { opacity: 0.4; }
  50% { opacity: 1; }
`;

export const StatusDot = styled.span<{ $status: HealthStatus }>`
  width: 8px;
  height: 8px;
  border-radius: 50%;
  display: inline-block;
  flex-shrink: 0;
  background: ${({ $status, theme }) => {
    switch ($status) {
      case 'healthy': return theme.colors.success;
      case 'degraded': return theme.colors.warning;
      case 'unreachable': return theme.colors.error;
      case 'checking': return theme.colors.textMuted;
      default: return theme.colors.textMuted + '60';
    }
  }};
  animation: ${({ $status }) => ($status === 'checking' ? pulse : 'none')} 1s ease-in-out infinite;
`;
