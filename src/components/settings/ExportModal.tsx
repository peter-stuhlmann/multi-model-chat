import React, { useState, useMemo } from 'react';
import styled from 'styled-components';
import { useTranslation } from 'react-i18next';
import { GlassModal, GlassButton } from '@/components/ui';
import { useChatStore } from '@/stores/chatStore';
import { useToastStore } from '@/stores/toastStore';

interface ExportModalProps {
  open: boolean;
  onClose: () => void;
}

const FormRow = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.sm};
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

const Label = styled.span`
  font-size: ${({ theme }) => theme.typography.sizes.xs};
  color: ${({ theme }) => theme.colors.textMuted};
  white-space: nowrap;
`;

const ChatCount = styled.div`
  font-size: ${({ theme }) => theme.typography.sizes.sm};
  color: ${({ theme }) => theme.colors.textSecondary};
  margin-bottom: ${({ theme }) => theme.spacing.lg};
`;

const Actions = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: ${({ theme }) => theme.spacing.sm};
`;

function todayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

function thirtyDaysAgoStr(): string {
  return new Date(Date.now() - 30 * 86_400_000).toISOString().slice(0, 10);
}

export const ExportModal: React.FC<ExportModalProps> = ({ open, onClose }) => {
  const { t } = useTranslation();
  const chats = useChatStore((s) => s.chats);
  const messages = useChatStore((s) => s.messages);

  const [from, setFrom] = useState(thirtyDaysAgoStr);
  const [to, setTo] = useState(todayStr);
  const [isExporting, setIsExporting] = useState(false);

  const filteredChats = useMemo(() => {
    const fromMs = new Date(from + 'T00:00:00').getTime();
    const toMs = new Date(to + 'T23:59:59').getTime();
    return chats.filter((c) => c.updatedAt >= fromMs && c.updatedAt <= toMs);
  }, [chats, from, to]);

  const handleExport = async () => {
    if (filteredChats.length === 0 || !window.electronAPI?.dataExportBulk) return;
    setIsExporting(true);

    try {
      const payload = filteredChats.map((chat) => ({
        chat: { id: chat.id, title: chat.title },
        messages: messages
          .filter((m) => m.chatId === chat.id)
          .map((m) => ({
            role: m.role,
            content: m.content,
            createdAt: m.createdAt,
            modelId: m.modelId,
            tokensInput: m.tokensInput,
            tokensOutput: m.tokensOutput,
            cost: m.cost,
          })),
      }));

      const result = await window.electronAPI.dataExportBulk({ chats: payload });

      if (result?.canceled) {
        // User canceled save dialog
      } else if (result?.success) {
        useToastStore.getState().addToast({
          type: 'success',
          message: t('settings.exportSuccess', { count: result.count }),
        });
        onClose();
      } else {
        useToastStore.getState().addToast({
          type: 'error',
          message: result?.error || t('settings.exportError'),
        });
      }
    } catch {
      useToastStore.getState().addToast({
        type: 'error',
        message: t('settings.exportError'),
      });
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <GlassModal open={open} onClose={onClose} title={t('settings.dataExport')}>
      <FormRow>
        <Label>{t('settings.exportDateFrom')}</Label>
        <DateInput
          type="date"
          value={from}
          onChange={(e) => {
            setFrom(e.target.value);
            if (e.target.value > to) setTo(e.target.value);
          }}
        />
        <Label>{t('settings.exportDateTo')}</Label>
        <DateInput
          type="date"
          value={to}
          onChange={(e) => {
            setTo(e.target.value);
            if (e.target.value < from) setFrom(e.target.value);
          }}
        />
      </FormRow>

      <ChatCount>
        {filteredChats.length > 0
          ? t('settings.exportChatCount', { count: filteredChats.length })
          : t('settings.exportNoChats')}
      </ChatCount>

      <Actions>
        <GlassButton size="sm" onClick={onClose}>
          {t('app.cancel')}
        </GlassButton>
        <GlassButton
          size="sm"
          variant="primary"
          onClick={handleExport}
          disabled={filteredChats.length === 0 || isExporting}
        >
          {isExporting ? t('app.loading') : t('settings.exportConfirm')}
        </GlassButton>
      </Actions>
    </GlassModal>
  );
};
