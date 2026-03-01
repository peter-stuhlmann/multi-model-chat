import React, { useState } from 'react';
import styled from 'styled-components';
import { useTranslation } from 'react-i18next';
import { GlassCard, GlassButton } from '@/components/ui';
import { useTokens, Period } from '@/hooks/useTokens';
import { UsageChart } from './UsageChart';
import { BudgetWidget } from './BudgetWidget';
import { CostTable, CostTableRow } from './CostTable';

const Container = styled.div`
  max-width: 700px;
  margin: 0 auto;
  padding: ${({ theme }) => theme.spacing.lg};
  overflow-y: auto;
  height: 100%;

  @media (max-width: ${({ theme }) => theme.breakpoints.sm}) {
    padding: ${({ theme }) => theme.spacing.md};
  }
`;

const Title = styled.h1`
  font-size: ${({ theme }) => theme.typography.sizes.h2};
  font-weight: ${({ theme }) => theme.typography.weights.bold};
  color: ${({ theme }) => theme.colors.text};
  margin: 0 0 ${({ theme }) => theme.spacing.lg};
`;

const SummaryGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
  gap: ${({ theme }) => theme.spacing.sm};
  margin-bottom: ${({ theme }) => theme.spacing.md};
`;

const StatCard = styled(GlassCard)`
  text-align: center;
`;

const StatValue = styled.div`
  font-size: ${({ theme }) => theme.typography.sizes.xl};
  font-weight: ${({ theme }) => theme.typography.weights.bold};
  color: ${({ theme }) => theme.colors.text};
`;

const StatLabel = styled.div`
  font-size: ${({ theme }) => theme.typography.sizes.xs};
  color: ${({ theme }) => theme.colors.textMuted};
  margin-top: ${({ theme }) => theme.spacing.xs};
`;

const SectionCard = styled(GlassCard)`
  margin-bottom: ${({ theme }) => theme.spacing.md};
`;

const SectionTitle = styled.h2`
  font-size: ${({ theme }) => theme.typography.sizes.lg};
  font-weight: ${({ theme }) => theme.typography.weights.semibold};
  color: ${({ theme }) => theme.colors.text};
  margin: 0 0 ${({ theme }) => theme.spacing.sm};
`;

const PeriodSelector = styled.div`
  display: flex;
  gap: ${({ theme }) => theme.spacing.xs};
  margin-bottom: ${({ theme }) => theme.spacing.md};
`;

const ToolbarRow = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: ${({ theme }) => theme.spacing.md};
`;

const ChartControls = styled.div`
  display: flex;
  gap: ${({ theme }) => theme.spacing.xs};
`;

const BudgetGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: ${({ theme }) => theme.spacing.sm};
`;

export const DashboardView: React.FC = () => {
  const { t } = useTranslation();
  const [period, setPeriod] = useState<Period>('month');
  const [chartMetric, setChartMetric] = useState<'tokens' | 'cost'>('tokens');

  const {
    totalTokens,
    totalCost,
    totalInput,
    totalOutput,
    chartData,
    budgets,
    byModel,
  } = useTokens(period);

  const periodButtons: { period: Period; label: string }[] = [
    { period: 'day', label: t('dashboard.byDay') },
    { period: 'week', label: t('dashboard.byWeek') },
    { period: 'month', label: t('dashboard.byMonth') },
  ];

  // Build cost table rows from byModel data
  const costTableData: CostTableRow[] = Array.from(byModel.entries()).map(
    ([key, value]) => {
      const [provider, ...modelParts] = key.split(':');
      return {
        provider,
        model: modelParts.join(':'),
        tokensInput: value.tokensInput,
        tokensOutput: value.tokensOutput,
        cost: value.cost,
      };
    }
  );

  const handleExportCsv = () => {
    // In real app, would call IPC to export CSV
  };

  return (
    <Container>
      <ToolbarRow>
        <Title>{t('dashboard.title')}</Title>
        <GlassButton size="sm" onClick={handleExportCsv}>
          {t('dashboard.export')} CSV
        </GlassButton>
      </ToolbarRow>

      {/* Period Selector */}
      <PeriodSelector>
        {periodButtons.map((btn) => (
          <GlassButton
            key={btn.period}
            size="sm"
            variant={period === btn.period ? 'primary' : 'secondary'}
            onClick={() => setPeriod(btn.period)}
          >
            {btn.label}
          </GlassButton>
        ))}
      </PeriodSelector>

      {/* Summary Cards */}
      <SummaryGrid>
        <StatCard>
          <StatValue>{totalTokens.toLocaleString()}</StatValue>
          <StatLabel>{t('dashboard.totalTokens')}</StatLabel>
        </StatCard>
        <StatCard>
          <StatValue>${totalCost.toFixed(2)}</StatValue>
          <StatLabel>{t('dashboard.totalCost')}</StatLabel>
        </StatCard>
        <StatCard>
          <StatValue>{totalInput.toLocaleString()}</StatValue>
          <StatLabel>{t('dashboard.inputTokens')}</StatLabel>
        </StatCard>
        <StatCard>
          <StatValue>{totalOutput.toLocaleString()}</StatValue>
          <StatLabel>{t('dashboard.outputTokens')}</StatLabel>
        </StatCard>
      </SummaryGrid>

      {/* Usage Chart */}
      <SectionCard>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <SectionTitle>{t('dashboard.title')}</SectionTitle>
          <ChartControls>
            <GlassButton
              size="sm"
              variant={chartMetric === 'tokens' ? 'primary' : 'secondary'}
              onClick={() => setChartMetric('tokens')}
            >
              {t('chat.tokens')}
            </GlassButton>
            <GlassButton
              size="sm"
              variant={chartMetric === 'cost' ? 'primary' : 'secondary'}
              onClick={() => setChartMetric('cost')}
            >
              {t('chat.cost')}
            </GlassButton>
          </ChartControls>
        </div>
        <UsageChart data={chartData} metric={chartMetric} />
      </SectionCard>

      {/* Budget Widgets */}
      {budgets.length > 0 && (
        <SectionCard>
          <SectionTitle>{t('dashboard.budget')}</SectionTitle>
          <BudgetGrid>
            {budgets.map((budget) => (
              <BudgetWidget
                key={budget.providerId}
                providerName={budget.providerId}
                limit={budget.monthlyLimit}
                used={budget.currentUsage}
                warningAt={budget.warningThreshold}
              />
            ))}
          </BudgetGrid>
        </SectionCard>
      )}

      {/* Cost Table */}
      <SectionCard>
        <SectionTitle>{t('dashboard.byModel')}</SectionTitle>
        <CostTable data={costTableData} />
      </SectionCard>
    </Container>
  );
};

DashboardView.displayName = 'DashboardView';
