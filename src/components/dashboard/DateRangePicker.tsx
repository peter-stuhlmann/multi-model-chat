import React, { useState, useRef, useEffect, useCallback, useLayoutEffect } from 'react';
import styled, { keyframes, css } from 'styled-components';
import { useTranslation } from 'react-i18next';
import { GlassButton } from '@/components/ui';

export interface DateRange {
  from: string;
  to: string;
}

interface DateRangePickerProps {
  value: DateRange;
  onChange: (range: DateRange) => void;
  onClose: () => void;
  open: boolean;
  triggerRef: React.RefObject<HTMLElement | null>;
}

const slideDown = keyframes`
  from {
    opacity: 0;
    transform: translateY(-8px) scale(0.97);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
`;

const slideUp = keyframes`
  from {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
  to {
    opacity: 0;
    transform: translateY(-8px) scale(0.97);
  }
`;

const Backdrop = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  z-index: ${({ theme }) => theme.zIndex.modal - 1};
  background: transparent;
`;

const Dropdown = styled.div<{ $closing: boolean; $top: number; $left: number }>`
  position: fixed;
  top: ${({ $top }) => $top}px;
  left: ${({ $left }) => $left}px;
  z-index: ${({ theme }) => theme.zIndex.modal};
  background: ${({ theme }) => theme.colors.surface};
  backdrop-filter: blur(${({ theme }) => theme.glass.blur});
  border: 1px solid ${({ theme }) => theme.glass.border};
  border-radius: ${({ theme }) => theme.borderRadius.lg};
  padding: ${({ theme }) => theme.spacing.md};
  width: 320px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.25);
  animation: ${({ $closing }) => ($closing ? slideUp : slideDown)} 0.2s ease forwards;
`;

const CalendarGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 2px;
  margin-bottom: ${({ theme }) => theme.spacing.sm};
`;

const CalendarHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: ${({ theme }) => theme.spacing.sm};
`;

const MonthLabel = styled.span`
  font-size: ${({ theme }) => theme.typography.sizes.md};
  font-weight: ${({ theme }) => theme.typography.weights.semibold};
  color: ${({ theme }) => theme.colors.text};
`;

const NavButton = styled.button`
  background: none;
  border: none;
  color: ${({ theme }) => theme.colors.textSecondary};
  cursor: pointer;
  padding: 4px 8px;
  border-radius: ${({ theme }) => theme.borderRadius.sm};
  font-size: ${({ theme }) => theme.typography.sizes.md};
  transition: all ${({ theme }) => theme.transitions.fast};

  &:hover {
    background: ${({ theme }) => theme.glass.background};
    color: ${({ theme }) => theme.colors.text};
  }
`;

const DayHeader = styled.div`
  font-size: ${({ theme }) => theme.typography.sizes.xs};
  color: ${({ theme }) => theme.colors.textMuted};
  text-align: center;
  padding: 4px 0;
  font-weight: ${({ theme }) => theme.typography.weights.medium};
`;

const fadeIn = keyframes`
  from { opacity: 0; transform: scale(0.85); }
  to { opacity: 1; transform: scale(1); }
`;

const DayCell = styled.button<{
  $inRange: boolean;
  $isStart: boolean;
  $isEnd: boolean;
  $isToday: boolean;
  $disabled: boolean;
  $empty: boolean;
}>`
  width: 36px;
  height: 36px;
  border: none;
  border-radius: ${({ $isStart, $isEnd }) =>
    $isStart && $isEnd
      ? '50%'
      : $isStart
        ? '50% 0 0 50%'
        : $isEnd
          ? '0 50% 50% 0'
          : '0'};
  background: ${({ $inRange, $isStart, $isEnd, $empty, theme }) => {
    if ($empty) return 'transparent';
    if ($isStart || $isEnd) return theme.colors.primary;
    if ($inRange) return theme.colors.primary + '25';
    return 'transparent';
  }};
  color: ${({ $isStart, $isEnd, $disabled, $empty, theme }) => {
    if ($empty) return 'transparent';
    if ($isStart || $isEnd) return 'white';
    if ($disabled) return theme.colors.textMuted;
    return theme.colors.text;
  }};
  font-size: ${({ theme }) => theme.typography.sizes.sm};
  cursor: ${({ $empty, $disabled }) => ($empty || $disabled ? 'default' : 'pointer')};
  transition: all ${({ theme }) => theme.transitions.fast};
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  animation: ${fadeIn} 0.15s ease;

  ${({ $isToday, $empty, theme }) =>
    $isToday &&
    !$empty &&
    css`
      &::after {
        content: '';
        position: absolute;
        bottom: 3px;
        left: 50%;
        transform: translateX(-50%);
        width: 4px;
        height: 4px;
        border-radius: 50%;
        background: ${theme.colors.primary};
      }
    `}

  &:hover:not(:disabled) {
    ${({ $empty, $isStart, $isEnd, theme }) =>
      !$empty &&
      !$isStart &&
      !$isEnd &&
      css`
        background: ${theme.colors.primary}15;
        border-radius: 50%;
      `}
  }
`;

const InputRow = styled.div`
  display: flex;
  gap: ${({ theme }) => theme.spacing.sm};
  align-items: center;
  margin-bottom: ${({ theme }) => theme.spacing.md};
`;

const DateInput = styled.input`
  flex: 1;
  padding: ${({ theme }) => `${theme.spacing.xs} ${theme.spacing.sm}`};
  border-radius: ${({ theme }) => theme.borderRadius.sm};
  border: 1px solid ${({ theme }) => theme.glass.border};
  background: ${({ theme }) => theme.glass.background};
  color: ${({ theme }) => theme.colors.text};
  font-family: ${({ theme }) => theme.typography.fontFamily};
  font-size: ${({ theme }) => theme.typography.sizes.sm};
  outline: none;
  text-align: center;

  &:focus-visible {
    border-color: ${({ theme }) => theme.colors.primary};
  }
`;

const InputLabel = styled.span`
  font-size: ${({ theme }) => theme.typography.sizes.xs};
  color: ${({ theme }) => theme.colors.textMuted};
  white-space: nowrap;
`;

const Actions = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: ${({ theme }) => theme.spacing.sm};
`;

const WEEKDAYS_EN = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
const WEEKDAYS_DE = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];

const DROPDOWN_WIDTH = 320;

function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

function getFirstDayOfMonth(year: number, month: number): number {
  const day = new Date(year, month, 1).getDay();
  return day === 0 ? 6 : day - 1; // Monday = 0
}

function formatDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function getMonthName(year: number, month: number, locale: string): string {
  return new Date(year, month).toLocaleDateString(locale, { month: 'long', year: 'numeric' });
}

export const DateRangePicker: React.FC<DateRangePickerProps> = ({
  value,
  onChange,
  onClose,
  open,
  triggerRef,
}) => {
  const { t, i18n } = useTranslation();
  const [closing, setClosing] = useState(false);
  const [viewDate, setViewDate] = useState(() => {
    const d = value.from ? new Date(value.from) : new Date();
    return { year: d.getFullYear(), month: d.getMonth() };
  });
  const [selecting, setSelecting] = useState<'from' | 'to'>('from');
  const [localFrom, setLocalFrom] = useState(value.from);
  const [localTo, setLocalTo] = useState(value.to);
  const [pos, setPos] = useState({ top: 0, left: 0 });
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Compute fixed position from trigger button rect
  useLayoutEffect(() => {
    if (!open || !triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const dropdownHeight = 440; // approximate
    const viewportW = window.innerWidth;
    const viewportH = window.innerHeight;

    // Position below button, aligned to left edge of button
    let top = rect.bottom + 8;
    let left = rect.left;

    // If dropdown would overflow right edge, align to right edge of button
    if (left + DROPDOWN_WIDTH > viewportW - 16) {
      left = rect.right - DROPDOWN_WIDTH;
    }
    // If still overflows left, pin to left edge
    if (left < 16) {
      left = 16;
    }
    // If dropdown would overflow bottom, open above
    if (top + dropdownHeight > viewportH - 16) {
      top = rect.top - dropdownHeight - 8;
    }

    setPos({ top, left });
  }, [open, triggerRef]);

  useEffect(() => {
    if (open) {
      setLocalFrom(value.from);
      setLocalTo(value.to);
      setSelecting('from');
      setClosing(false);
    }
  }, [open, value.from, value.to]);

  const handleClose = useCallback(() => {
    setClosing(true);
    setTimeout(() => {
      onClose();
      setClosing(false);
    }, 180);
  }, [onClose]);

  const handleDayClick = (day: number) => {
    const dateStr = formatDate(new Date(viewDate.year, viewDate.month, day));

    if (selecting === 'from') {
      setLocalFrom(dateStr);
      if (dateStr > localTo) {
        setLocalTo(dateStr);
      }
      setSelecting('to');
    } else {
      if (dateStr < localFrom) {
        setLocalFrom(dateStr);
        setLocalTo(localFrom);
      } else {
        setLocalTo(dateStr);
      }
      setSelecting('from');
    }
  };

  const handleApply = () => {
    onChange({ from: localFrom, to: localTo });
    handleClose();
  };

  const prevMonth = () => {
    setViewDate((prev) => {
      if (prev.month === 0) return { year: prev.year - 1, month: 11 };
      return { ...prev, month: prev.month - 1 };
    });
  };

  const nextMonth = () => {
    setViewDate((prev) => {
      if (prev.month === 11) return { year: prev.year + 1, month: 0 };
      return { ...prev, month: prev.month + 1 };
    });
  };

  if (!open && !closing) return null;

  const today = formatDate(new Date());
  const daysInMonth = getDaysInMonth(viewDate.year, viewDate.month);
  const firstDay = getFirstDayOfMonth(viewDate.year, viewDate.month);
  const locale = i18n.language;
  const weekdays = locale.startsWith('de') ? WEEKDAYS_DE : WEEKDAYS_EN;

  const days: (number | null)[] = [];
  for (let i = 0; i < firstDay; i++) days.push(null);
  for (let i = 1; i <= daysInMonth; i++) days.push(i);

  return (
    <>
      <Backdrop onClick={handleClose} />
      <Dropdown ref={dropdownRef} $closing={closing} $top={pos.top} $left={pos.left}>
        <InputRow>
          <InputLabel>{t('dashboard.from')}</InputLabel>
          <DateInput
            type="date"
            value={localFrom}
            onChange={(e) => {
              setLocalFrom(e.target.value);
              if (e.target.value > localTo) setLocalTo(e.target.value);
            }}
          />
          <InputLabel>{t('dashboard.to')}</InputLabel>
          <DateInput
            type="date"
            value={localTo}
            onChange={(e) => {
              setLocalTo(e.target.value);
              if (e.target.value < localFrom) setLocalFrom(e.target.value);
            }}
          />
        </InputRow>

        <CalendarHeader>
          <NavButton onClick={prevMonth} aria-label="Previous month">&lt;</NavButton>
          <MonthLabel>{getMonthName(viewDate.year, viewDate.month, locale)}</MonthLabel>
          <NavButton onClick={nextMonth} aria-label="Next month">&gt;</NavButton>
        </CalendarHeader>

        <CalendarGrid>
          {weekdays.map((wd) => (
            <DayHeader key={wd}>{wd}</DayHeader>
          ))}
          {days.map((day, idx) => {
            if (day === null) {
              return (
                <DayCell
                  key={`empty-${idx}`}
                  $empty
                  $inRange={false}
                  $isStart={false}
                  $isEnd={false}
                  $isToday={false}
                  $disabled
                  disabled
                />
              );
            }
            const dateStr = formatDate(new Date(viewDate.year, viewDate.month, day));
            const isStart = dateStr === localFrom;
            const isEnd = dateStr === localTo;
            const inRange = dateStr >= localFrom && dateStr <= localTo;
            const isToday = dateStr === today;

            return (
              <DayCell
                key={day}
                $empty={false}
                $inRange={inRange}
                $isStart={isStart}
                $isEnd={isEnd}
                $isToday={isToday}
                $disabled={false}
                onClick={() => handleDayClick(day)}
              >
                {day}
              </DayCell>
            );
          })}
        </CalendarGrid>

        <Actions>
          <GlassButton size="sm" onClick={handleClose}>
            {t('app.cancel')}
          </GlassButton>
          <GlassButton size="sm" variant="primary" onClick={handleApply}>
            {t('dashboard.apply')}
          </GlassButton>
        </Actions>
      </Dropdown>
    </>
  );
};

DateRangePicker.displayName = 'DateRangePicker';
