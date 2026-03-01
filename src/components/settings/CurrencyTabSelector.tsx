import React from 'react';
import styled from 'styled-components';
import { useSettingsStore } from '@/stores/settingsStore';
import type { Currency } from '@/utils/currency';
import { startPosition } from '@/styles/rtl';

const TABS: { code: Currency; label: string }[] = [
  { code: 'USD', label: '$ USD' },
  { code: 'EUR', label: '€ EUR' },
  { code: 'GBP', label: '£ GBP' },
];

const Container = styled.div`
  position: relative;
  display: inline-flex;
  background: ${({ theme }) => theme.glass.background};
  backdrop-filter: blur(${({ theme }) => theme.glass.blur});
  border: 1px solid ${({ theme }) => theme.glass.border};
  border-radius: ${({ theme }) => theme.borderRadius.lg};
  padding: 3px;
  box-shadow: ${({ theme }) => theme.glass.shadow};
`;

const Pill = styled.div<{ $index: number }>`
  position: absolute;
  top: 3px;
  bottom: 3px;
  ${startPosition('3px')}
  width: calc((100% - 6px) / 3);
  border-radius: ${({ theme }) => theme.borderRadius.md};
  background: ${({ theme }) => theme.colors.primary};
  box-shadow: 0 2px 8px ${({ theme }) => theme.colors.primary}40;
  transition: transform 300ms cubic-bezier(0.4, 0, 0.2, 1);
  z-index: 0;

  [dir='ltr'] & { transform: translateX(${({ $index }) => $index * 100}%); }
  [dir='rtl'] & { transform: translateX(${({ $index }) => $index * -100}%); }
`;

const Tab = styled.button<{ $active: boolean }>`
  position: relative;
  z-index: 1;
  flex: 1;
  padding: ${({ theme }) => `${theme.spacing.sm} ${theme.spacing.md}`};
  border: none;
  border-radius: ${({ theme }) => theme.borderRadius.md};
  background: transparent;
  color: ${({ $active, theme }) => ($active ? 'white' : theme.colors.textMuted)};
  font-family: ${({ theme }) => theme.typography.fontFamily};
  font-size: ${({ theme }) => theme.typography.sizes.sm};
  font-weight: ${({ theme }) => theme.typography.weights.semibold};
  cursor: pointer;
  transition: color ${({ theme }) => theme.transitions.fast};
  white-space: nowrap;
  min-width: 72px;
  text-align: center;

  &:hover:not([aria-selected='true']) {
    color: ${({ theme }) => theme.colors.text};
  }

  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.colors.primary};
    outline-offset: 2px;
  }
`;

export const CurrencyTabSelector: React.FC = () => {
  const currency = useSettingsStore((s) => s.currency);
  const setCurrency = useSettingsStore((s) => s.setCurrency);
  const selectedIndex = TABS.findIndex((t) => t.code === currency);

  return (
    <Container role="tablist" aria-label="Currency">
      <Pill $index={selectedIndex >= 0 ? selectedIndex : 0} aria-hidden />
      {TABS.map((tab) => (
        <Tab
          key={tab.code}
          role="tab"
          aria-selected={currency === tab.code}
          $active={currency === tab.code}
          onClick={() => setCurrency(tab.code)}
        >
          {tab.label}
        </Tab>
      ))}
    </Container>
  );
};

CurrencyTabSelector.displayName = 'CurrencyTabSelector';
