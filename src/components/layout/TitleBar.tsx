import React, { useState, useRef, useEffect, useCallback } from 'react';
import styled, { keyframes } from 'styled-components';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@/hooks/useTheme';
import { useUIStore } from '@/stores/uiStore';

/* ------------------------------------------------------------------ */
/*  Styled                                                             */
/* ------------------------------------------------------------------ */

const Bar = styled.header`
  display: flex;
  align-items: center;
  height: 32px;
  background: ${({ theme }) => theme.colors.surface};
  border-bottom: 1px solid ${({ theme }) => theme.glass.border};
  user-select: none;
  -webkit-app-region: drag;
  font-family: ${({ theme }) => theme.typography.fontFamily};
  font-size: ${({ theme }) => theme.typography.sizes.xs};
  color: ${({ theme }) => theme.colors.textSecondary};
  flex-shrink: 0;
  z-index: ${({ theme }) => theme.zIndex.sidebar + 1};
`;

const MenuArea = styled.nav`
  display: flex;
  align-items: center;
  height: 100%;
  -webkit-app-region: no-drag;
`;

const MenuButton = styled.button`
  position: relative;
  display: flex;
  align-items: center;
  height: 100%;
  padding: 0 10px;
  border: none;
  background: transparent;
  color: ${({ theme }) => theme.colors.textSecondary};
  font-family: inherit;
  font-size: inherit;
  cursor: pointer;
  transition: background 80ms, color 80ms;

  &:hover,
  &[aria-expanded='true'] {
    background: ${({ theme }) => theme.glass.backgroundHover};
    color: ${({ theme }) => theme.colors.text};
  }
`;

const DropdownPanel = styled.div`
  position: absolute;
  top: 100%;
  left: 0;
  min-width: 180px;
  background: ${({ theme }) => theme.colors.surface};
  border: 1px solid ${({ theme }) => theme.glass.border};
  border-radius: ${({ theme }) => theme.borderRadius.sm};
  box-shadow: ${({ theme }) => theme.glass.shadow};
  padding: 4px 0;
  z-index: ${({ theme }) => theme.zIndex.modal};
`;

const MenuItem = styled.button`
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding: 6px 12px;
  border: none;
  background: transparent;
  color: ${({ theme }) => theme.colors.text};
  font-family: inherit;
  font-size: ${({ theme }) => theme.typography.sizes.xs};
  cursor: pointer;
  text-align: start;
  transition: background 80ms;

  &:hover {
    background: ${({ theme }) => theme.colors.primary}18;
  }
`;

const Shortcut = styled.span`
  color: ${({ theme }) => theme.colors.textMuted};
  font-size: ${({ theme }) => theme.typography.sizes.xs};
  margin-inline-start: 24px;
`;

const Separator = styled.div`
  height: 1px;
  margin: 4px 8px;
  background: ${({ theme }) => theme.glass.border};
`;

const DragSpacer = styled.div`
  flex: 1;
  height: 100%;
`;

const offlinePulse = keyframes`
  0%, 100% { opacity: 0.5; }
  50% { opacity: 1; }
`;

const ConnectivityDot = styled.span<{ $online: boolean }>`
  width: 7px;
  height: 7px;
  border-radius: 50%;
  flex-shrink: 0;
  margin: 0 6px 0 13px;
  background: ${({ $online, theme }) => $online ? theme.colors.success : theme.colors.error};
  animation: ${({ $online }) => $online ? 'none' : offlinePulse} 1.5s ease-in-out infinite;
  -webkit-app-region: no-drag;
`;

const Title = styled.span`
  position: absolute;
  left: 50%;
  transform: translateX(-50%);
  font-weight: ${({ theme }) => theme.typography.weights.medium};
  color: ${({ theme }) => theme.colors.textMuted};
  pointer-events: none;
  white-space: nowrap;
`;

const WindowControls = styled.div`
  display: flex;
  align-items: center;
  height: 100%;
  -webkit-app-region: no-drag;
`;

const WinBtn = styled.button<{ $close?: boolean }>`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 46px;
  height: 100%;
  border: none;
  background: transparent;
  color: ${({ theme }) => theme.colors.textSecondary};
  cursor: pointer;
  transition: background 80ms, color 80ms;

  &:hover {
    background: ${({ $close, theme }) =>
      $close ? theme.colors.error : theme.glass.backgroundHover};
    color: ${({ $close }) => ($close ? 'white' : 'inherit')};
  }
`;

/* ------------------------------------------------------------------ */
/*  Icons (10×10 Windows-style)                                        */
/* ------------------------------------------------------------------ */

const MinimizeIcon = () => (
  <svg width="10" height="10" viewBox="0 0 10 10">
    <line x1="0" y1="5" x2="10" y2="5" stroke="currentColor" strokeWidth="1" />
  </svg>
);

const MaximizeIcon = () => (
  <svg width="10" height="10" viewBox="0 0 10 10">
    <rect x="0.5" y="0.5" width="9" height="9" fill="none" stroke="currentColor" strokeWidth="1" />
  </svg>
);

const CloseIcon = () => (
  <svg width="10" height="10" viewBox="0 0 10 10">
    <line x1="0" y1="0" x2="10" y2="10" stroke="currentColor" strokeWidth="1.2" />
    <line x1="10" y1="0" x2="0" y2="10" stroke="currentColor" strokeWidth="1.2" />
  </svg>
);

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

interface MenuItemDef {
  label: string;
  shortcut?: string;
  action: () => void;
  icon?: 'external';
}

interface MenuDef {
  label: string;
  items: (MenuItemDef | 'separator')[];
}

interface TitleBarProps {
  onAbout?: () => void;
  onMedia?: () => void;
}

/* ------------------------------------------------------------------ */
/*  Component                                                          */
/* ------------------------------------------------------------------ */

const ExternalLinkIcon = () => (
  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6" />
    <polyline points="15 3 21 3 21 9" />
    <line x1="10" y1="14" x2="21" y2="3" />
  </svg>
);

export const TitleBar: React.FC<TitleBarProps> = ({ onAbout, onMedia }) => {
  const { t } = useTranslation();
  const { resolvedTheme, toggleTheme } = useTheme();
  const isOnline = useUIStore((s) => s.isOnline);
  const [openMenu, setOpenMenu] = useState<number | null>(null);
  const barRef = useRef<HTMLElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    if (openMenu === null) return;
    const handler = (e: MouseEvent) => {
      if (barRef.current && !barRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [openMenu]);

  // Close on Escape
  useEffect(() => {
    if (openMenu === null) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenu(null);
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [openMenu]);

  const api = (window as unknown as { electronAPI?: Record<string, () => void> }).electronAPI;

  // Global keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const ctrl = e.ctrlKey || e.metaKey;

      // Ctrl++ / Ctrl+= → Zoom In
      if (ctrl && (e.key === '+' || e.key === '=')) {
        e.preventDefault();
        api?.windowZoomIn?.();
        return;
      }
      // Ctrl+- → Zoom Out
      if (ctrl && e.key === '-') {
        e.preventDefault();
        api?.windowZoomOut?.();
        return;
      }
      // Ctrl+0 → Reset Zoom
      if (ctrl && e.key === '0') {
        e.preventDefault();
        api?.windowZoomReset?.();
        return;
      }
      // F11 → Fullscreen
      if (e.key === 'F11') {
        e.preventDefault();
        api?.windowFullscreen?.();
        return;
      }
      // F12 → DevTools
      if (e.key === 'F12') {
        e.preventDefault();
        api?.windowDevTools?.();
        return;
      }
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [api]);

  const menus: MenuDef[] = [
    {
      label: t('menu.file'),
      items: [
        { label: t('menu.newChat'), shortcut: 'Ctrl+N', action: () => {} },
        'separator',
        { label: t('menu.quit'), shortcut: 'Ctrl+Q', action: () => api?.windowClose?.() },
      ],
    },
    {
      label: t('menu.edit'),
      items: [
        { label: t('menu.undo'), shortcut: 'Ctrl+Z', action: () => document.execCommand('undo') },
        { label: t('menu.redo'), shortcut: 'Ctrl+Y', action: () => document.execCommand('redo') },
        'separator',
        { label: t('menu.cut'), shortcut: 'Ctrl+X', action: () => document.execCommand('cut') },
        { label: t('menu.copy'), shortcut: 'Ctrl+C', action: () => document.execCommand('copy') },
        { label: t('menu.paste'), shortcut: 'Ctrl+V', action: () => document.execCommand('paste') },
      ],
    },
    {
      label: t('menu.view'),
      items: [
        { label: `${t('menu.toggleTheme')} (${resolvedTheme === 'dark' ? t('settings.themeLight') : t('settings.themeDark')})`, action: () => toggleTheme() },
        { label: t('menu.mediaPool'), action: () => onMedia?.() },
        'separator',
        { label: t('menu.zoomIn'), shortcut: 'Ctrl++', action: () => api?.windowZoomIn?.() },
        { label: t('menu.zoomOut'), shortcut: 'Ctrl+-', action: () => api?.windowZoomOut?.() },
        { label: t('menu.resetZoom'), shortcut: 'Ctrl+0', action: () => api?.windowZoomReset?.() },
        'separator',
        { label: t('menu.fullscreen'), shortcut: 'F11', action: () => api?.windowFullscreen?.() },
        { label: t('menu.devTools'), shortcut: 'F12', action: () => api?.windowDevTools?.() },
      ],
    },
    {
      label: t('menu.help'),
      items: [
        { label: t('menu.about'), action: () => onAbout?.() },
        'separator',
        { label: t('menu.github'), action: () => window.electronAPI?.openExternal('https://github.com/peter-stuhlmann/multi-model-chat'), icon: 'external' as const },
      ],
    },
  ];

  const handleMenuClick = useCallback((index: number) => {
    setOpenMenu((prev) => (prev === index ? null : index));
  }, []);

  const handleItemClick = useCallback((action: () => void) => {
    action();
    setOpenMenu(null);
  }, []);

  const handleMenuEnter = useCallback(
    (index: number) => {
      if (openMenu !== null) setOpenMenu(index);
    },
    [openMenu],
  );

  return (
    <Bar ref={barRef}>
      <ConnectivityDot $online={isOnline} title={isOnline ? 'Online' : 'Offline'} />
      <MenuArea>
        {menus.map((menu, i) => (
          <MenuButton
            key={menu.label}
            aria-expanded={openMenu === i}
            aria-haspopup="true"
            onClick={() => handleMenuClick(i)}
            onMouseEnter={() => handleMenuEnter(i)}
          >
            {menu.label}
            {openMenu === i && (
              <DropdownPanel>
                {menu.items.map((item, j) =>
                  item === 'separator' ? (
                    <Separator key={`sep-${j}`} />
                  ) : (
                    <MenuItem
                      key={item.label}
                      onClick={() => handleItemClick(item.action)}
                    >
                      {item.label}
                      {item.shortcut && <Shortcut>{item.shortcut}</Shortcut>}
                      {item.icon === 'external' && <Shortcut><ExternalLinkIcon /></Shortcut>}
                    </MenuItem>
                  ),
                )}
              </DropdownPanel>
            )}
          </MenuButton>
        ))}
      </MenuArea>

      <DragSpacer />
      <Title>{t('app.title')}</Title>
      <DragSpacer />

      <WindowControls>
        <WinBtn
          aria-label={t('menu.minimize')}
          onClick={() => api?.windowMinimize?.()}
        >
          <MinimizeIcon />
        </WinBtn>
        <WinBtn
          aria-label={t('menu.maximize')}
          onClick={() => api?.windowMaximize?.()}
        >
          <MaximizeIcon />
        </WinBtn>
        <WinBtn
          $close
          aria-label={t('menu.closeWindow')}
          onClick={() => api?.windowClose?.()}
        >
          <CloseIcon />
        </WinBtn>
      </WindowControls>
    </Bar>
  );
};
