import React, { useState, useRef, useEffect, useCallback } from 'react';
import styled, { keyframes } from 'styled-components';
import { glassPanel } from '@/styles/glass';
import { useTranslation } from 'react-i18next';

type ExportFormat = 'pdf' | 'csv' | 'json' | 'txt';

interface ExportButtonProps {
  onExport: (format: ExportFormat) => void;
  disabled?: boolean;
  isExporting?: boolean;
}

const Wrapper = styled.div`
  position: relative;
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

const Dropdown = styled.div`
  ${glassPanel}
  position: absolute;
  top: 100%;
  right: 0;
  margin-top: ${({ theme }) => theme.spacing.xs};
  min-width: 160px;
  padding: ${({ theme }) => theme.spacing.xs};
  z-index: 100;
  display: flex;
  flex-direction: column;
`;

const DropdownItem = styled.button`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.sm};
  width: 100%;
  padding: ${({ theme }) => `${theme.spacing.sm} ${theme.spacing.md}`};
  border: none;
  background: transparent;
  color: ${({ theme }) => theme.colors.text};
  font-family: ${({ theme }) => theme.typography.fontFamily};
  font-size: ${({ theme }) => theme.typography.sizes.sm};
  border-radius: ${({ theme }) => theme.borderRadius.md};
  cursor: pointer;
  transition: background ${({ theme }) => theme.transitions.fast};
  text-align: left;

  &:hover {
    background: ${({ theme }) => theme.glass.backgroundHover};
  }

  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.colors.primary};
    outline-offset: -2px;
  }
`;

const FormatLabel = styled.span`
  font-weight: ${({ theme }) => theme.typography.weights.semibold};
  min-width: 36px;
`;

const spin = keyframes`
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
`;

const Spinner = styled.span`
  display: flex;
  align-items: center;
  justify-content: center;
  animation: ${spin} 0.8s linear infinite;
`;

const DownloadIcon: React.FC = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <polyline points="7 10 12 15 17 10" />
    <line x1="12" y1="15" x2="12" y2="3" />
  </svg>
);

const SpinnerIcon: React.FC = () => (
  <Spinner>
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 12a9 9 0 1 1-6.219-8.56" />
    </svg>
  </Spinner>
);

const formats: { format: ExportFormat; labelKey: string; ext: string }[] = [
  { format: 'pdf', labelKey: 'chat.exportPDF', ext: 'PDF' },
  { format: 'csv', labelKey: 'chat.exportCSV', ext: 'CSV' },
  { format: 'json', labelKey: 'chat.exportJSON', ext: 'JSON' },
  { format: 'txt', labelKey: 'chat.exportTXT', ext: 'TXT' },
];

export const ExportButton: React.FC<ExportButtonProps> = ({ onExport, disabled = false, isExporting = false }) => {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  // Close on click outside
  const handleClickOutside = useCallback((e: MouseEvent) => {
    if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
      setOpen(false);
    }
  }, []);

  useEffect(() => {
    if (open) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [open, handleClickOutside]);

  const handleSelect = (format: ExportFormat) => {
    setOpen(false);
    onExport(format);
  };

  return (
    <Wrapper ref={wrapperRef}>
      <IconButton
        type="button"
        aria-label={t('chat.exportChat')}
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        disabled={disabled || isExporting}
      >
        {isExporting ? <SpinnerIcon /> : <DownloadIcon />}
      </IconButton>

      {open && !isExporting && (
        <Dropdown role="menu" aria-label={t('chat.exportChat')}>
          {formats.map(({ format, labelKey, ext }) => (
            <DropdownItem
              key={format}
              role="menuitem"
              onClick={() => handleSelect(format)}
            >
              <FormatLabel>{ext}</FormatLabel>
              {t(labelKey)}
            </DropdownItem>
          ))}
        </Dropdown>
      )}
    </Wrapper>
  );
};
