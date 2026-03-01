import React from 'react';
import styled from 'styled-components';
import { useTranslation } from 'react-i18next';
import { GlassCard } from '@/components/ui';
import { useSettingsStore } from '@/stores/settingsStore';
import { formatCurrency } from '@/utils/currency';

interface BudgetWidgetProps {
  providerName: string;
  limit: number;
  used: number;
  warningAt: number;
}

const Card = styled(GlassCard)`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.sm};
`;

const Header = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
`;

const ProviderName = styled.span`
  font-weight: ${({ theme }) => theme.typography.weights.semibold};
  color: ${({ theme }) => theme.colors.text};
`;

const Percentage = styled.span<{ $state: 'normal' | 'warning' | 'exceeded' }>`
  font-size: ${({ theme }) => theme.typography.sizes.sm};
  font-weight: ${({ theme }) => theme.typography.weights.medium};
  color: ${({ $state, theme }) =>
    $state === 'exceeded'
      ? theme.colors.error
      : $state === 'warning'
        ? theme.colors.warning
        : theme.colors.textSecondary};
`;

const ProgressBarContainer = styled.div`
  width: 100%;
  height: 8px;
  border-radius: 4px;
  background: ${({ theme }) => theme.glass.background};
  border: 1px solid ${({ theme }) => theme.glass.border};
  overflow: hidden;
`;

const ProgressBarFill = styled.div<{ $percent: number; $state: 'normal' | 'warning' | 'exceeded' }>`
  height: 100%;
  width: ${({ $percent }) => Math.min($percent, 100)}%;
  border-radius: 4px;
  background: ${({ $state, theme }) =>
    $state === 'exceeded'
      ? theme.colors.error
      : $state === 'warning'
        ? theme.colors.warning
        : theme.colors.primary};
  transition: width ${({ theme }) => theme.transitions.normal};
`;

const StatusText = styled.span<{ $state: 'normal' | 'warning' | 'exceeded' }>`
  font-size: ${({ theme }) => theme.typography.sizes.xs};
  color: ${({ $state, theme }) =>
    $state === 'exceeded'
      ? theme.colors.error
      : $state === 'warning'
        ? theme.colors.warning
        : theme.colors.textMuted};
`;

const Details = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
`;

export const BudgetWidget: React.FC<BudgetWidgetProps> = ({
  providerName,
  limit,
  used,
  warningAt,
}) => {
  const { t } = useTranslation();
  const currency = useSettingsStore((s) => s.currency);
  const percent = limit > 0 ? Math.round((used / limit) * 100) : 0;
  const state: 'normal' | 'warning' | 'exceeded' =
    used > limit ? 'exceeded' : used / limit >= warningAt ? 'warning' : 'normal';

  const statusKey =
    state === 'exceeded'
      ? 'dashboard.budgetExceeded'
      : state === 'warning'
        ? 'dashboard.budgetWarning'
        : 'dashboard.budgetUsed';

  return (
    <Card>
      <Header>
        <ProviderName>{providerName}</ProviderName>
        <Percentage $state={state}>{percent}%</Percentage>
      </Header>
      <ProgressBarContainer>
        <ProgressBarFill
          $percent={percent}
          $state={state}
          role="progressbar"
          aria-valuenow={used}
          aria-valuemin={0}
          aria-valuemax={limit}
          aria-label={`${providerName} ${t('dashboard.budget')}`}
        />
      </ProgressBarContainer>
      <Details>
        <StatusText $state={state}>{t(statusKey)}</StatusText>
        <StatusText $state={state}>
          {formatCurrency(used, currency)} / {formatCurrency(limit, currency)}
        </StatusText>
      </Details>
    </Card>
  );
};

BudgetWidget.displayName = 'BudgetWidget';
