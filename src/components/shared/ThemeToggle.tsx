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

/** Inject the View Transition CSS once into <head> */
let styleInjected = false;
function injectViewTransitionStyles() {
  if (styleInjected) return;
  styleInjected = true;
  const style = document.createElement('style');
  style.textContent = `
    ::view-transition-old(root),
    ::view-transition-new(root) {
      animation: none;
      mix-blend-mode: normal;
    }
  `;
  document.head.appendChild(style);
}

/** Guard against overlapping transitions */
let isTransitioning = false;

export const ThemeToggle: React.FC = () => {
  const { resolvedTheme, toggleTheme } = useTheme();
  const { t } = useTranslation();
  const iconRef = useRef<HTMLSpanElement>(null);

  const handleClick = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      if (isTransitioning) return;

      const prefersReducedMotion = window.matchMedia?.(
        '(prefers-reduced-motion: reduce)',
      )?.matches;

      // Reduced-motion or no View Transition API: just toggle
      if (
        prefersReducedMotion ||
        !(document as unknown as { startViewTransition?: unknown }).startViewTransition
      ) {
        toggleTheme();
        return;
      }

      isTransitioning = true;
      injectViewTransitionStyles();

      // --- click origin ---
      const x = e.clientX;
      const y = e.clientY;

      // --- max radius to fill viewport from this point ---
      const maxX = Math.max(x, window.innerWidth - x);
      const maxY = Math.max(y, window.innerHeight - y);
      const endRadius = Math.ceil(Math.sqrt(maxX * maxX + maxY * maxY));

      // --- icon spin via GSAP ---
      if (iconRef.current) {
        gsap.fromTo(
          iconRef.current,
          { rotation: 0, scale: 1 },
          { rotation: 360, scale: 0.8, duration: 0.3, yoyo: true, repeat: 1 },
        );
      }

      // --- View Transition: captures old snapshot, calls callback to update DOM,
      //     then lets us animate ::view-transition-new(root) with clip-path ---
      const transition = (
        document as unknown as {
          startViewTransition: (cb: () => void) => {
            ready: Promise<void>;
            finished: Promise<void>;
          };
        }
      ).startViewTransition(() => {
        toggleTheme();
      });

      transition.ready.then(() => {
        // Animate the NEW snapshot in via expanding circle from click point
        document.documentElement.animate(
          {
            clipPath: [
              `circle(0px at ${x}px ${y}px)`,
              `circle(${endRadius}px at ${x}px ${y}px)`,
            ],
          },
          {
            duration: 550,
            easing: 'cubic-bezier(0.33, 1, 0.68, 1)', // ≈ power3.out
            pseudoElement: '::view-transition-new(root)',
          },
        );
      });

      transition.finished.then(() => {
        isTransitioning = false;
      });
    },
    [resolvedTheme, toggleTheme],
  );

  const isDark = resolvedTheme === 'dark';

  return (
    <ToggleButton
      onClick={handleClick}
      aria-label={t('a11y.toggleTheme')}
      type="button"
    >
      <span
        ref={iconRef}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {isDark ? <SunIcon /> : <MoonIcon />}
      </span>
    </ToggleButton>
  );
};
