import React from 'react';
import styled from 'styled-components';
import { useTranslation } from 'react-i18next';
import { GlassModal } from './GlassModal';

interface ShortcutsModalProps {
  open: boolean;
  onClose: () => void;
}

const Grid = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: ${({ theme }) => theme.spacing.lg};

  @media (max-width: 500px) {
    grid-template-columns: 1fr;
  }
`;

const Section = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.xs};
`;

const SectionTitle = styled.h3`
  font-size: ${({ theme }) => theme.typography.sizes.sm};
  font-weight: 600;
  color: ${({ theme }) => theme.colors.primary};
  margin: 0 0 ${({ theme }) => theme.spacing.xs};
  text-transform: uppercase;
  letter-spacing: 0.5px;
`;

const ShortcutRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 4px 0;
`;

const Label = styled.span`
  font-size: ${({ theme }) => theme.typography.sizes.sm};
  color: ${({ theme }) => theme.colors.text};
`;

const Keys = styled.span`
  display: flex;
  gap: 4px;
  align-items: center;
`;

const Kbd = styled.kbd`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 24px;
  height: 24px;
  padding: 0 6px;
  border-radius: 4px;
  font-size: 11px;
  font-family: ${({ theme }) => theme.typography.fontFamily};
  background: ${({ theme }) => theme.colors.surface};
  border: 1px solid ${({ theme }) => theme.colors.border};
  color: ${({ theme }) => theme.colors.text};
  box-shadow: 0 1px 0 ${({ theme }) => theme.colors.border};
`;

const Separator = styled.span`
  font-size: 10px;
  color: ${({ theme }) => theme.colors.textMuted};
`;

function KeyCombo({ keys }: { keys: string }) {
  const parts = keys.split('+');
  return (
    <Keys>
      {parts.map((part, i) => (
        <React.Fragment key={i}>
          {i > 0 && <Separator>+</Separator>}
          <Kbd>{part}</Kbd>
        </React.Fragment>
      ))}
    </Keys>
  );
}

function Shortcut({ label, keys }: { label: string; keys: string }) {
  return (
    <ShortcutRow>
      <Label>{label}</Label>
      <KeyCombo keys={keys} />
    </ShortcutRow>
  );
}

export const ShortcutsModal: React.FC<ShortcutsModalProps> = ({ open, onClose }) => {
  const { t } = useTranslation();

  return (
    <GlassModal open={open} onClose={onClose} title={t('shortcuts.title')}>
      <Grid>
        <Section>
          <SectionTitle>{t('shortcuts.general')}</SectionTitle>
          <Shortcut label={t('shortcuts.newChat')} keys="Ctrl+N" />
          <Shortcut label={t('shortcuts.search')} keys="Ctrl+K" />
          <Shortcut label={t('shortcuts.settings')} keys="Ctrl+," />
          <Shortcut label={t('shortcuts.showShortcuts')} keys="Ctrl+/" />
        </Section>
        <Section>
          <SectionTitle>{t('shortcuts.chat')}</SectionTitle>
          <Shortcut label={t('shortcuts.send')} keys="Enter" />
          <Shortcut label={t('shortcuts.newLine')} keys="Shift+Enter" />
          <Shortcut label={t('shortcuts.stop')} keys="Escape" />
        </Section>
        <Section>
          <SectionTitle>{t('shortcuts.view')}</SectionTitle>
          <Shortcut label={t('shortcuts.zoomIn')} keys="Ctrl+=" />
          <Shortcut label={t('shortcuts.zoomOut')} keys="Ctrl+-" />
          <Shortcut label={t('shortcuts.resetZoom')} keys="Ctrl+0" />
          <Shortcut label={t('shortcuts.fullscreen')} keys="F11" />
        </Section>
        <Section>
          <SectionTitle>{t('shortcuts.editing')}</SectionTitle>
          <Shortcut label={t('shortcuts.undo')} keys="Ctrl+Z" />
          <Shortcut label={t('shortcuts.redo')} keys="Ctrl+Y" />
          <Shortcut label={t('shortcuts.copy')} keys="Ctrl+C" />
          <Shortcut label={t('shortcuts.paste')} keys="Ctrl+V" />
        </Section>
      </Grid>
    </GlassModal>
  );
};
