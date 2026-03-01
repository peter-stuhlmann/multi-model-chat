import React from 'react';
import styled, { css } from 'styled-components';
import { glassButton } from '@/styles/glass';

interface GlassButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
}

const sizeStyles = {
  sm: css`
    padding: ${({ theme }) => `${theme.spacing.xs} ${theme.spacing.sm}`};
    font-size: ${({ theme }) => theme.typography.sizes.sm};
  `,
  md: css`
    padding: ${({ theme }) => `${theme.spacing.sm} ${theme.spacing.md}`};
    font-size: ${({ theme }) => theme.typography.sizes.md};
  `,
  lg: css`
    padding: ${({ theme }) => `${theme.spacing.md} ${theme.spacing.lg}`};
    font-size: ${({ theme }) => theme.typography.sizes.lg};
  `,
};

const variantStyles = {
  primary: css`
    background: ${({ theme }) => theme.colors.primary};
    color: white;
    border-color: ${({ theme }) => theme.colors.primary};
    &:hover:not(:disabled) {
      background: ${({ theme }) => theme.colors.primaryHover};
    }
  `,
  secondary: css``,
  danger: css`
    color: ${({ theme }) => theme.colors.error};
    border-color: ${({ theme }) => theme.colors.error}33;
    &:hover:not(:disabled) {
      background: ${({ theme }) => theme.colors.error}15;
    }
  `,
};

const StyledButton = styled.button<{ $variant: string; $size: string; $loading: boolean }>`
  ${glassButton}
  ${({ $size }) => sizeStyles[$size as keyof typeof sizeStyles]}
  ${({ $variant }) => variantStyles[$variant as keyof typeof variantStyles]}

  border-radius: ${({ theme }) => theme.borderRadius.md};
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: ${({ theme }) => theme.spacing.sm};

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
    transform: none;
  }

  ${({ $loading }) =>
    $loading &&
    css`
      position: relative;
      color: transparent;
      &::after {
        content: '';
        position: absolute;
        width: 16px;
        height: 16px;
        border: 2px solid currentColor;
        border-right-color: transparent;
        border-radius: 50%;
        animation: spin 0.6s linear infinite;
      }
      @keyframes spin {
        to { transform: rotate(360deg); }
      }
    `}
`;

export const GlassButton = React.forwardRef<HTMLButtonElement, GlassButtonProps>(
  ({ variant = 'secondary', size = 'md', loading = false, disabled, children, ...props }, ref) => (
    <StyledButton
      ref={ref}
      $variant={variant}
      $size={size}
      $loading={loading}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {children}
    </StyledButton>
  )
);
GlassButton.displayName = 'GlassButton';
