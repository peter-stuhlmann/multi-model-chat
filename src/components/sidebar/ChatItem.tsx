import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import styled, { keyframes } from 'styled-components';
import { useTranslation } from 'react-i18next';

export const TAG_COLORS: Record<string, string> = {
  work: '#4f8cf7',
  personal: '#f77c4f',
  code: '#58d68d',
  research: '#af7ac5',
  ideas: '#f7dc6f',
  important: '#ec7063',
};

export interface ChatItemData {
  id: string;
  title: string;
  updatedAt: number;
  tags?: string[];
}

interface ChatItemProps {
  chat: ChatItemData;
  active?: boolean;
  onClick: (id: string) => void;
  onDelete?: (id: string) => void;
  onRename?: (id: string, title: string) => void;
  onAddTag?: (id: string, tag: string) => void;
  onRemoveTag?: (id: string, tag: string) => void;
}

interface RippleData {
  key: number;
  x: number;
  y: number;
  size: number;
}

/* ---- Animations ---- */

const rippleExpand = keyframes`
  from {
    transform: scale(0);
    opacity: 0.25;
  }
  to {
    transform: scale(4);
    opacity: 0;
  }
`;

const menuSlideIn = keyframes`
  from {
    opacity: 0;
    transform: scale(0.92);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
`;

/* ---- Styled components ---- */

const ItemWrapper = styled.button<{ $active: boolean }>`
  width: 100%;
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  gap: 2px;
  padding: ${({ theme }) => `${theme.spacing.sm} ${theme.spacing.md}`};
  border-radius: ${({ theme }) => theme.borderRadius.sm};
  cursor: pointer;
  text-align: left;
  color: ${({ theme }) => theme.colors.text};
  font-family: ${({ theme }) => theme.typography.fontFamily};
  border: none;
  position: relative;
  overflow: hidden;
  background: ${({ $active, theme }) =>
    $active ? theme.colors.primary + '18' : 'transparent'};
  transition: background 0.15s ease;

  ${({ $active, theme }) =>
    $active &&
    `border-left: 3px solid ${theme.colors.primary};
     padding-left: calc(${theme.spacing.md} - 3px);`}

  &:hover {
    background: ${({ $active, theme }) =>
      $active ? theme.colors.primary + '22' : theme.colors.textMuted + '12'};
  }

  &:hover > [data-delete-btn] {
    opacity: 1;
    pointer-events: auto;
  }

  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.colors.primary};
    outline-offset: -2px;
  }
`;

const RippleSpan = styled.span`
  position: absolute;
  border-radius: 50%;
  background: ${({ theme }) => theme.colors.primary};
  pointer-events: none;
  animation: ${rippleExpand} 0.5s ease-out forwards;
`;

const TopRow = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.xs};
  position: relative;
  z-index: 1;
`;

const Title = styled.span`
  font-size: ${({ theme }) => theme.typography.sizes.sm};
  font-weight: ${({ theme }) => theme.typography.weights.medium};
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  flex: 1;
  min-width: 0;
`;

const TitleInput = styled.input`
  font-size: ${({ theme }) => theme.typography.sizes.sm};
  font-weight: ${({ theme }) => theme.typography.weights.medium};
  font-family: ${({ theme }) => theme.typography.fontFamily};
  color: ${({ theme }) => theme.colors.text};
  background: ${({ theme }) => theme.colors.surface};
  border: 1px solid ${({ theme }) => theme.colors.primary};
  border-radius: ${({ theme }) => theme.borderRadius.sm};
  padding: 0 4px;
  flex: 1;
  min-width: 0;
  outline: none;
`;

const Timestamp = styled.span`
  font-size: ${({ theme }) => theme.typography.sizes.xs};
  color: ${({ theme }) => theme.colors.textMuted};
  position: relative;
  z-index: 1;
`;

const DeleteButton = styled.button`
  opacity: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border: none;
  border-radius: ${({ theme }) => theme.borderRadius.full};
  background: transparent;
  color: ${({ theme }) => theme.colors.textMuted};
  cursor: pointer;
  flex-shrink: 0;
  transition: all 0.15s ease;
  pointer-events: none;

  &:hover {
    background: ${({ theme }) => theme.colors.error}20;
    color: ${({ theme }) => theme.colors.error};
  }

  &:focus-visible {
    opacity: 1;
    outline: 2px solid ${({ theme }) => theme.colors.primary};
    outline-offset: 1px;
    pointer-events: auto;
  }
`;

/* ---- Context menu ---- */

const ContextMenu = styled.div<{ $top: number; $left: number }>`
  position: fixed;
  top: ${({ $top }) => $top}px;
  left: ${({ $left }) => $left}px;
  z-index: 9999;
  min-width: 160px;
  padding: 4px;
  background: ${({ theme }) => theme.colors.surface};
  border: 1px solid ${({ theme }) => theme.glass.border};
  border-radius: ${({ theme }) => theme.borderRadius.md};
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.25);
  backdrop-filter: blur(16px);
  animation: ${menuSlideIn} 0.12s ease-out;
`;

const MenuItem = styled.button<{ $danger?: boolean }>`
  width: 100%;
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.sm};
  padding: ${({ theme }) => `${theme.spacing.xs} ${theme.spacing.sm}`};
  border: none;
  border-radius: ${({ theme }) => theme.borderRadius.sm};
  background: transparent;
  color: ${({ $danger, theme }) =>
    $danger ? theme.colors.error : theme.colors.text};
  font-family: ${({ theme }) => theme.typography.fontFamily};
  font-size: ${({ theme }) => theme.typography.sizes.sm};
  cursor: pointer;
  text-align: left;
  transition: background 0.1s ease;

  &:hover {
    background: ${({ $danger, theme }) =>
      $danger ? theme.colors.error + '15' : theme.colors.textMuted + '15'};
  }

  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.colors.primary};
    outline-offset: -2px;
  }
`;

const MenuIcon = styled.span`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
  flex-shrink: 0;
`;

const TagRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 3px;
  margin-top: 2px;
  position: relative;
  z-index: 1;
`;

const TagChip = styled.span<{ $color: string }>`
  display: inline-block;
  padding: 1px 6px;
  border-radius: 9999px;
  background: ${({ $color }) => $color}30;
  color: ${({ $color }) => $color};
  font-size: 10px;
  font-weight: 600;
  line-height: 1.4;
`;

const MenuSeparator = styled.div`
  height: 1px;
  margin: 3px 4px;
  background: ${({ theme }) => theme.glass.border};
`;

const TagDot = styled.span<{ $color: string }>`
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: ${({ $color }) => $color};
`;

/* ---- Helpers ---- */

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

let rippleCounter = 0;

/* ---- Component ---- */

export const ChatItem: React.FC<ChatItemProps> = ({ chat, active = false, onClick, onDelete, onRename, onAddTag, onRemoveTag }) => {
  const { t } = useTranslation();
  const wrapperRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [ripples, setRipples] = useState<RippleData[]>([]);
  const [ctxMenu, setCtxMenu] = useState<{ x: number; y: number } | null>(null);
  const [editing, setEditing] = useState(false);
  const [editValue, setEditValue] = useState(chat.title);

  // Close context menu on any outside interaction (like a native menu)
  useEffect(() => {
    if (!ctxMenu) return;

    const close = () => setCtxMenu(null);

    const handleMouseDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        close();
      }
    };

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };

    // Use capture so we close before any other handler fires
    document.addEventListener('mousedown', handleMouseDown, true);
    document.addEventListener('keydown', handleKey);
    // Any scroll closes the menu (native behavior)
    window.addEventListener('scroll', close, true);

    return () => {
      document.removeEventListener('mousedown', handleMouseDown, true);
      document.removeEventListener('keydown', handleKey);
      window.removeEventListener('scroll', close, true);
    };
  }, [ctxMenu]);

  // Focus first menu item when opened
  useEffect(() => {
    if (ctxMenu && menuRef.current) {
      const first = menuRef.current.querySelector('button');
      first?.focus();
    }
  }, [ctxMenu]);

  const handleContextMenu = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    const viewportW = window.innerWidth;
    const viewportH = window.innerHeight;
    let x = e.clientX;
    let y = e.clientY;

    // Prevent overflow
    if (x + 170 > viewportW) x = viewportW - 170;
    if (y + 100 > viewportH) y = viewportH - 100;

    setCtxMenu({ x, y });
  }, []);

  const handleClick = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      const btn = wrapperRef.current;
      if (!btn) return;

      const rect = btn.getBoundingClientRect();
      const isKeyboard = e.clientX === 0 && e.clientY === 0;
      const x = isKeyboard ? rect.width / 2 : e.clientX - rect.left;
      const y = isKeyboard ? rect.height / 2 : e.clientY - rect.top;
      const size = Math.max(rect.width, rect.height);

      const ripple: RippleData = {
        key: ++rippleCounter,
        x: x - size / 2,
        y: y - size / 2,
        size,
      };

      setRipples((prev) => [...prev, ripple]);
      onClick(chat.id);
    },
    [onClick, chat.id]
  );

  const removeRipple = useCallback((key: number) => {
    setRipples((prev) => prev.filter((r) => r.key !== key));
  }, []);

  const startEditing = useCallback(() => {
    setEditValue(chat.title);
    setEditing(true);
    setCtxMenu(null);
    requestAnimationFrame(() => inputRef.current?.select());
  }, [chat.title]);

  const commitRename = useCallback(() => {
    const trimmed = editValue.trim();
    setEditing(false);
    if (trimmed && trimmed !== chat.title) {
      onRename?.(chat.id, trimmed);
    }
  }, [editValue, chat.id, chat.title, onRename]);

  const handleDoubleClick = useCallback((e: React.MouseEvent) => {
    if (!onRename) return;
    e.preventDefault();
    e.stopPropagation();
    startEditing();
  }, [onRename, startEditing]);

  const handleDeleteFromMenu = useCallback(() => {
    setCtxMenu(null);
    onDelete?.(chat.id);
  }, [onDelete, chat.id]);

  return (
    <>
      <ItemWrapper
        ref={wrapperRef}
        $active={active}
        onClick={editing ? undefined : handleClick}
        onDoubleClick={handleDoubleClick}
        onContextMenu={handleContextMenu}
        type="button"
      >
        {ripples.map((r) => (
          <RippleSpan
            key={r.key}
            style={{
              left: r.x,
              top: r.y,
              width: r.size,
              height: r.size,
            }}
            onAnimationEnd={() => removeRipple(r.key)}
          />
        ))}
        <TopRow>
          {editing ? (
            <TitleInput
              ref={inputRef}
              value={editValue}
              onChange={(e) => setEditValue(e.target.value)}
              onBlur={commitRename}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitRename();
                if (e.key === 'Escape') setEditing(false);
              }}
              onClick={(e) => e.stopPropagation()}
            />
          ) : (
            <Title>{chat.title}</Title>
          )}
          {onDelete && (
            <DeleteButton
              data-delete-btn
              type="button"
              aria-label={t('chat.deleteChat')}
              onClick={(e) => {
                e.stopPropagation();
                onDelete(chat.id);
              }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="3 6 5 6 21 6" />
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
              </svg>
            </DeleteButton>
          )}
        </TopRow>
        <Timestamp>{formatRelativeTime(chat.updatedAt)}</Timestamp>
        {chat.tags && chat.tags.length > 0 && (
          <TagRow>
            {chat.tags.map((tag) => (
              <TagChip key={tag} $color={TAG_COLORS[tag] || '#999'}>
                {tag}
              </TagChip>
            ))}
          </TagRow>
        )}
      </ItemWrapper>

      {ctxMenu && createPortal(
        <ContextMenu ref={menuRef} $top={ctxMenu.y} $left={ctxMenu.x} role="menu">
          {onRename && (
            <MenuItem
              role="menuitem"
              onClick={startEditing}
            >
              <MenuIcon>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                </svg>
              </MenuIcon>
              {t('chat.renameChat')}
            </MenuItem>
          )}
          {(onAddTag || onRemoveTag) && (
            <>
              <MenuSeparator />
              {Object.entries(TAG_COLORS).map(([tag, color]) => {
                const hasTag = chat.tags?.includes(tag);
                return (
                  <MenuItem
                    key={tag}
                    role="menuitem"
                    onClick={() => {
                      if (hasTag) {
                        onRemoveTag?.(chat.id, tag);
                      } else {
                        onAddTag?.(chat.id, tag);
                      }
                      setCtxMenu(null);
                    }}
                  >
                    <TagDot $color={color} />
                    {tag}
                    {hasTag && (
                      <span style={{ marginLeft: 'auto', opacity: 0.5, fontSize: '11px' }}>✓</span>
                    )}
                  </MenuItem>
                );
              })}
            </>
          )}
          {onDelete && (
            <>
              <MenuSeparator />
              <MenuItem
                role="menuitem"
                $danger
                onClick={handleDeleteFromMenu}
              >
                <MenuIcon>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="3 6 5 6 21 6" />
                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                  </svg>
                </MenuIcon>
                {t('chat.deleteChat')}
              </MenuItem>
            </>
          )}
        </ContextMenu>,
        document.body
      )}
    </>
  );
};
