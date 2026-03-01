import React, { useState, useRef, useMemo, useCallback, useEffect } from 'react';
import styled, { css } from 'styled-components';
import { glassPanel } from '@/styles/glass';

export interface GlassSelectOption {
  value: string;
  label: string;
  disabled?: boolean;
  icon?: React.ReactNode;
}

export interface GlassSelectGroup {
  label: string;
  options: GlassSelectOption[];
}

interface GlassSelectProps {
  value: string;
  onChange: (value: string) => void;
  options?: GlassSelectOption[];
  groups?: GlassSelectGroup[];
  placeholder?: string;
  'aria-label'?: string;
  disabled?: boolean;
}

const Wrapper = styled.div`
  position: relative;
  display: inline-block;
`;

const Trigger = styled.div<{ $disabled?: boolean }>`
  ${glassPanel}
  display: inline-flex;
  align-items: center;
  justify-content: space-between;
  gap: ${({ theme }) => theme.spacing.sm};
  padding: ${({ theme }) => `${theme.spacing.xs} ${theme.spacing.sm}`};
  border-radius: ${({ theme }) => theme.borderRadius.md};
  cursor: ${({ $disabled }) => ($disabled ? 'not-allowed' : 'pointer')};
  color: ${({ theme }) => theme.colors.text};
  font-family: ${({ theme }) => theme.typography.fontFamily};
  font-size: ${({ theme }) => theme.typography.sizes.sm};
  min-width: 180px;
  transition: all ${({ theme }) => theme.transitions.fast};

  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.colors.primary};
    outline-offset: 2px;
  }

  ${({ $disabled }) =>
    $disabled &&
    css`
      opacity: 0.5;
    `}
`;

const Dropdown = styled.div`
  ${glassPanel}
  position: absolute;
  top: calc(100% + 4px);
  left: 0;
  min-width: 100%;
  max-height: 300px;
  overflow-y: auto;
  z-index: ${({ theme }) => theme.zIndex.modal};
  border-radius: ${({ theme }) => theme.borderRadius.md};
  padding: ${({ theme }) => theme.spacing.xs} 0;
`;

const OptionItem = styled.div<{ $active?: boolean; $disabled?: boolean }>`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.sm};
  padding: ${({ theme }) => `${theme.spacing.xs} ${theme.spacing.sm}`};
  cursor: ${({ $disabled }) => ($disabled ? 'not-allowed' : 'pointer')};
  transition: all ${({ theme }) => theme.transitions.fast};

  ${({ $active, theme }) =>
    $active &&
    css`
      background: ${theme.colors.primary}20;
    `}

  &:hover {
    background: ${({ theme, $disabled }) => ($disabled ? 'transparent' : theme.glass.backgroundHover)};
  }

  ${({ $disabled, theme }) =>
    $disabled &&
    css`
      color: ${theme.colors.textMuted};
    `}
`;

const GroupLabel = styled.div`
  padding: ${({ theme }) => `${theme.spacing.xs} ${theme.spacing.sm}`};
  font-size: ${({ theme }) => theme.typography.sizes.xs};
  font-weight: ${({ theme }) => theme.typography.weights.semibold};
  color: ${({ theme }) => theme.colors.textMuted};
  text-transform: uppercase;
  letter-spacing: 0.05em;
`;

const ChevronIcon = styled.svg<{ $open: boolean }>`
  width: 16px;
  height: 16px;
  transition: transform ${({ theme }) => theme.transitions.fast};
  transform: ${({ $open }) => ($open ? 'rotate(180deg)' : 'rotate(0deg)')};
  flex-shrink: 0;
`;

const Chevron: React.FC<{ open: boolean }> = ({ open }) => (
  <ChevronIcon $open={open} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <polyline points="6 9 12 15 18 9" />
  </ChevronIcon>
);

export const GlassSelect: React.FC<GlassSelectProps> = ({
  value,
  onChange,
  options,
  groups,
  placeholder = 'Select...',
  'aria-label': ariaLabel,
  disabled = false,
}) => {
  const [open, setOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const triggerRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const optionRefs = useRef<(HTMLDivElement | null)[]>([]);

  // Flatten all options for keyboard navigation
  const flatOptions = useMemo(() => {
    if (groups) {
      return groups.flatMap((g) => g.options);
    }
    return options || [];
  }, [options, groups]);

  // Find the selected option's label
  const selectedLabel = useMemo(() => {
    const found = flatOptions.find((opt) => opt.value === value);
    return found ? found.label : placeholder;
  }, [flatOptions, value, placeholder]);

  // Find the selected option's icon
  const selectedIcon = useMemo(() => {
    const found = flatOptions.find((opt) => opt.value === value);
    return found?.icon;
  }, [flatOptions, value]);

  const openDropdown = useCallback(() => {
    if (disabled) return;
    setOpen(true);
    setHighlightedIndex(-1);
  }, [disabled]);

  const closeDropdown = useCallback(() => {
    setOpen(false);
    setHighlightedIndex(-1);
  }, []);

  const selectOption = useCallback(
    (opt: GlassSelectOption) => {
      if (opt.disabled) return;
      onChange(opt.value);
      closeDropdown();
      triggerRef.current?.focus();
    },
    [onChange, closeDropdown]
  );

  // Click outside handler
  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current &&
        !triggerRef.current.contains(target) &&
        dropdownRef.current &&
        !dropdownRef.current.contains(target)
      ) {
        closeDropdown();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open, closeDropdown]);

  // Scroll highlighted option into view
  useEffect(() => {
    if (highlightedIndex >= 0 && optionRefs.current[highlightedIndex]) {
      optionRefs.current[highlightedIndex]?.scrollIntoView?.({ block: 'nearest' });
    }
  }, [highlightedIndex]);

  const findNextEnabledIndex = (startIndex: number, direction: 1 | -1): number => {
    let index = startIndex;
    while (index >= 0 && index < flatOptions.length) {
      if (!flatOptions[index].disabled) return index;
      index += direction;
    }
    return -1;
  };

  const handleTriggerKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;

    switch (e.key) {
      case 'Enter':
      case ' ': {
        e.preventDefault();
        if (!open) {
          openDropdown();
        } else if (highlightedIndex >= 0) {
          selectOption(flatOptions[highlightedIndex]);
        }
        break;
      }
      case 'ArrowDown': {
        e.preventDefault();
        if (!open) {
          openDropdown();
          setHighlightedIndex(findNextEnabledIndex(0, 1));
        } else {
          const next = findNextEnabledIndex(highlightedIndex + 1, 1);
          if (next !== -1) setHighlightedIndex(next);
        }
        break;
      }
      case 'ArrowUp': {
        e.preventDefault();
        if (open) {
          const prev =
            highlightedIndex <= 0
              ? -1
              : findNextEnabledIndex(highlightedIndex - 1, -1);
          if (prev !== -1) setHighlightedIndex(prev);
        }
        break;
      }
      case 'Home': {
        e.preventDefault();
        if (open) {
          setHighlightedIndex(findNextEnabledIndex(0, 1));
        }
        break;
      }
      case 'End': {
        e.preventDefault();
        if (open) {
          setHighlightedIndex(findNextEnabledIndex(flatOptions.length - 1, -1));
        }
        break;
      }
      case 'Escape': {
        e.preventDefault();
        closeDropdown();
        triggerRef.current?.focus();
        break;
      }
    }
  };

  const handleTriggerClick = () => {
    if (disabled) return;
    if (open) {
      closeDropdown();
    } else {
      openDropdown();
    }
  };

  // Generate unique IDs for options and groups
  const listboxId = 'glassselect-listbox';
  const getOptionId = (index: number) => `glassselect-option-${index}`;

  const renderOption = (opt: GlassSelectOption, flatIndex: number) => {
    const id = getOptionId(flatIndex);
    return (
      <OptionItem
        key={opt.value}
        id={id}
        ref={(el) => {
          optionRefs.current[flatIndex] = el;
        }}
        role="option"
        aria-selected={value === opt.value}
        aria-disabled={opt.disabled || undefined}
        $active={highlightedIndex === flatIndex}
        $disabled={opt.disabled}
        onClick={(e) => {
          e.stopPropagation();
          if (!opt.disabled) {
            selectOption(opt);
          }
        }}
        onMouseEnter={() => {
          if (!opt.disabled) {
            setHighlightedIndex(flatIndex);
          }
        }}
      >
        {opt.icon}
        {opt.label}
      </OptionItem>
    );
  };

  let flatIndex = 0;

  return (
    <Wrapper>
      <Trigger
        ref={triggerRef}
        role="combobox"
        tabIndex={disabled ? -1 : 0}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label={ariaLabel}
        aria-activedescendant={
          open && highlightedIndex >= 0 ? getOptionId(highlightedIndex) : undefined
        }
        $disabled={disabled}
        onClick={handleTriggerClick}
        onKeyDown={handleTriggerKeyDown}
      >
        <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {selectedIcon}
          {selectedLabel}
        </span>
        <Chevron open={open} />
      </Trigger>
      {open && (
        <Dropdown ref={dropdownRef} role="listbox" id={listboxId}>
          {groups
            ? groups.map((group) => {
                const groupId = `glassselect-group-${group.label.toLowerCase().replace(/\s+/g, '-')}`;
                const groupOptions = group.options.map((opt) => {
                  const idx = flatIndex;
                  flatIndex++;
                  return renderOption(opt, idx);
                });
                return (
                  <div key={group.label} role="group" aria-labelledby={groupId}>
                    <GroupLabel id={groupId}>{group.label}</GroupLabel>
                    {groupOptions}
                  </div>
                );
              })
            : flatOptions.map((opt, idx) => renderOption(opt, idx))}
        </Dropdown>
      )}
    </Wrapper>
  );
};

GlassSelect.displayName = 'GlassSelect';
