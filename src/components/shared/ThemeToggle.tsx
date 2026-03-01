import React, { useRef, useCallback } from 'react';
import styled from 'styled-components';
import gsap from 'gsap';
import { useTheme } from '@/hooks/useTheme';
import { useTranslation } from 'react-i18next';
import { glassPanel } from '@/styles/glass';

const ToggleButton = styled.button`
  ${glassPanel}
  width: 48px;
  height: 48px;
  border-radius: ${({ theme }) => theme.borderRadius.full};
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  padding: 0;
  color: ${({ theme }) => theme.colors.text};
  transition: background ${({ theme }) => theme.transitions.fast};

  &:hover {
    background: ${({ theme }) => theme.glass.backgroundHover};
  }

  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.colors.primary};
    outline-offset: 2px;
  }
`;

// Sun SVG paths
const SunIcon: React.FC = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="5" />
    <line x1="12" y1="1" x2="12" y2="3" />
    <line x1="12" y1="21" x2="12" y2="23" />
    <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
    <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
    <line x1="1" y1="12" x2="3" y2="12" />
    <line x1="21" y1="12" x2="23" y2="12" />
    <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
    <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
  </svg>
);

// Moon SVG path
const MoonIcon: React.FC = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
  </svg>
);

export const ThemeToggle: React.FC = () => {
  const { resolvedTheme, toggleTheme } = useTheme();
  const { t } = useTranslation();
  const iconRef = useRef<HTMLSpanElement>(null);

  const handleClick = useCallback(() => {
    const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (!prefersReducedMotion && iconRef.current) {
      gsap.to(iconRef.current, {
        rotation: 360,
        scale: 0.8,
        duration: 0.15,
        onComplete: () => {
          gsap.to(iconRef.current, {
            rotation: 0,
            scale: 1,
            duration: 0.15,
          });
        },
      });
    }

    toggleTheme();
  }, [toggleTheme]);

  const isDark = resolvedTheme === 'dark';

  return (
    <ToggleButton
      onClick={handleClick}
      aria-label={t('a11y.toggleTheme')}
      type="button"
    >
      <span ref={iconRef} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        {isDark ? <SunIcon /> : <MoonIcon />}
      </span>
    </ToggleButton>
  );
};
