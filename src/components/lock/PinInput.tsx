import React, { useRef, useCallback } from 'react';
import styled from 'styled-components';

interface PinInputProps {
  length?: number;
  value: string;
  onChange: (value: string) => void;
}

const Container = styled.div`
  display: flex;
  gap: ${({ theme }) => theme.spacing.sm};
  justify-content: center;
`;

const Slot = styled.div<{ $filled: boolean }>`
  width: 16px;
  height: 16px;
  border-radius: 50%;
  border: 2px solid ${({ theme }) => theme.colors.primary};
  background: ${({ $filled, theme }) =>
    $filled ? theme.colors.primary : 'transparent'};
  transition: background ${({ theme }) => theme.transitions.fast};
`;

const HiddenInput = styled.input`
  position: absolute;
  opacity: 0;
  width: 0;
  height: 0;
  pointer-events: none;
`;

export const PinInput: React.FC<PinInputProps> = ({
  length = 4,
  value,
  onChange,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleContainerClick = useCallback(() => {
    inputRef.current?.focus();
  }, []);

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const newValue = e.target.value.replace(/\D/g, '').slice(0, length);
      onChange(newValue);
    },
    [length, onChange]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      // Allow only digits, backspace, delete, tab
      if (
        !/^\d$/.test(e.key) &&
        e.key !== 'Backspace' &&
        e.key !== 'Delete' &&
        e.key !== 'Tab'
      ) {
        e.preventDefault();
      }
    },
    []
  );

  return (
    <Container onClick={handleContainerClick} role="group">
      <HiddenInput
        ref={inputRef}
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        value={value}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        maxLength={length}
        aria-label="PIN eingeben"
        autoFocus
      />
      {Array.from({ length }, (_, i) => (
        <Slot key={i} $filled={i < value.length} />
      ))}
    </Container>
  );
};
