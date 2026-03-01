import React from 'react';
import styled from 'styled-components';
import { glassPanel } from '@/styles/glass';

interface GlassInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
}

const Wrapper = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.xs};
`;

const Label = styled.label`
  font-size: ${({ theme }) => theme.typography.sizes.sm};
  font-weight: ${({ theme }) => theme.typography.weights.medium};
  color: ${({ theme }) => theme.colors.textSecondary};
`;

const StyledInput = styled.input<{ $hasError: boolean }>`
  ${glassPanel}
  padding: ${({ theme }) => `${theme.spacing.sm} ${theme.spacing.md}`};
  font-family: ${({ theme }) => theme.typography.fontFamily};
  font-size: ${({ theme }) => theme.typography.sizes.md};
  color: ${({ theme }) => theme.colors.text};
  border-radius: ${({ theme }) => theme.borderRadius.md};
  transition: all ${({ theme }) => theme.transitions.fast};
  width: 100%;

  ${({ $hasError, theme }) =>
    $hasError && `border-color: ${theme.colors.error};`}

  &:focus {
    outline: none;
    border-color: ${({ theme, $hasError }) =>
      $hasError ? theme.colors.error : theme.colors.primary};
    box-shadow: 0 0 0 3px ${({ theme, $hasError }) =>
      $hasError ? theme.colors.error + '25' : theme.colors.primary + '25'};
  }

  &::placeholder {
    color: ${({ theme }) => theme.colors.textMuted};
  }
`;

const ErrorText = styled.span`
  font-size: ${({ theme }) => theme.typography.sizes.xs};
  color: ${({ theme }) => theme.colors.error};
`;

export const GlassInput = React.forwardRef<HTMLInputElement, GlassInputProps>(
  ({ label, error, id, ...props }, ref) => (
    <Wrapper>
      <Label htmlFor={id}>{label}</Label>
      <StyledInput
        ref={ref}
        id={id}
        $hasError={!!error}
        aria-invalid={!!error || undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        {...props}
      />
      {error && <ErrorText id={`${id}-error`} role="alert">{error}</ErrorText>}
    </Wrapper>
  )
);
GlassInput.displayName = 'GlassInput';
