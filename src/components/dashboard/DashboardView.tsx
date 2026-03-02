import React, { useState, useMemo, useRef, useEffect } from 'react';
import styled from 'styled-components';
import { useTranslation } from 'react-i18next';
import { GlassCard, GlassButton } from '@/components/ui';
import { useTokens, Period, CustomRange, type UsageTypeFilter } from '@/hooks/useTokens';
import { useTokenStore } from '@/stores/tokenStore';
import { UsageChart } from './UsageChart';
import { BudgetWidget } from './BudgetWidget';
import { CostTable, CostTableRow } from './CostTable';
import { DateRangePicker, DateRange } from './DateRangePicker';
import { ModelPieChart } from './ModelPieChart';
import { generateDemoData } from './demoData';
import { useSettingsStore } from '@/stores/settingsStore';
import { formatCurrency } from '@/utils/currency';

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
  margin: 0;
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
  flex-wrap: wrap;
  gap: ${({ theme }) => theme.spacing.xs};
  margin-bottom: ${({ theme }) => theme.spacing.md};
`;

const ToolbarRow = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: ${({ theme }) => theme.spacing.lg};
  gap: ${({ theme }) => theme.spacing.md};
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

const ToolbarRight = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.sm};
`;

const ToggleGroup = styled.div`
  display: flex;
  align-items: center;
  background: ${({ theme }) => theme.glass.background};
  border: 1px solid ${({ theme }) => theme.glass.border};
  border-radius: ${({ theme }) => theme.borderRadius.md};
  padding: 2px;
`;

const ToggleOption = styled.button<{ $active: boolean }>`
  padding: ${({ theme }) => `${theme.spacing.xs} ${theme.spacing.sm}`};
  font-size: ${({ theme }) => theme.typography.sizes.xs};
  font-family: ${({ theme }) => theme.typography.fontFamily};
  font-weight: ${({ theme }) => theme.typography.weights.medium};
  border: none;
  border-radius: ${({ theme }) => theme.borderRadius.sm};
  cursor: pointer;
  transition: all ${({ theme }) => theme.transitions.fast};
  background: ${({ $active, theme }) =>
    $active ? theme.colors.primary : 'transparent'};
  color: ${({ $active, theme }) =>
    $active ? 'white' : theme.colors.textSecondary};

  &:hover:not(:disabled) {
    color: ${({ $active, theme }) =>
      $active ? 'white' : theme.colors.text};
  }
`;

// Cache demo data so it's only generated once
let cachedDemoData: ReturnType<typeof generateDemoData> | null = null;
function getDemoData() {
  if (!cachedDemoData) cachedDemoData = generateDemoData();
  return cachedDemoData;
}

function todayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

function monthAgoStr(): string {
  const d = new Date();
  d.setMonth(d.getMonth() - 1);
  return d.toISOString().slice(0, 10);
}

export const DashboardView: React.FC = () => {
  const { t } = useTranslation();
  const currency = useSettingsStore((s) => s.currency);
  const [period, setPeriod] = useState<Period>('month');
  const [usageTypeFilter, setUsageTypeFilter] = useState<UsageTypeFilter>('all');
  const [chartMetric, setChartMetric] = useState<'tokens' | 'cost'>('tokens');
  const [customRange, setCustomRange] = useState<DateRange>({
    from: monthAgoStr(),
    to: todayStr(),
  });
  const [datePickerOpen, setDatePickerOpen] = useState(false);
  const [demoMode, setDemoMode] = useState(false);
  const customBtnRef = useRef<HTMLButtonElement>(null);
  const realDataRef = useRef<{
    usage: ReturnType<typeof useTokenStore.getState>['usage'];
    budgets: ReturnType<typeof useTokenStore.getState>['budgets'];
  } | null>(null);

  const { setUsage, setBudgets } = useTokenStore();

  // Toggle demo data on/off
  useEffect(() => {
    const store = useTokenStore.getState();
    if (demoMode) {
      realDataRef.current = { usage: store.usage, budgets: store.budgets };
      const demo = getDemoData();
      setUsage(demo.usage);
      setBudgets(demo.budgets);
    } else if (realDataRef.current) {
      setUsage(realDataRef.current.usage);
      setBudgets(realDataRef.current.budgets);
      realDataRef.current = null;
    }
  }, [demoMode, setUsage, setBudgets]);

  // Cleanup: restore real data if component unmounts while in demo mode
  useEffect(() => {
    return () => {
      if (realDataRef.current) {
        const store = useTokenStore.getState();
        store.setUsage(realDataRef.current.usage);
        store.setBudgets(realDataRef.current.budgets);
        realDataRef.current = null;
      }
    };
  }, []);

  const customRangeMemo = useMemo<CustomRange | undefined>(
    () => (period === 'custom' ? customRange : undefined),
    [period, customRange]
  );

  const {
    totalTokens,
    totalCost,
    totalInput,
    totalOutput,
    chartData,
    granularity,
    budgets,
    byProvider,
    byModel,
  } = useTokens(period, customRangeMemo, usageTypeFilter);

  const periodButtons: { period: Period; label: string }[] = [
    { period: 'hour', label: t('dashboard.byHour') },
    { period: '12hours', label: t('dashboard.by12Hours') },
    { period: '24hours', label: t('dashboard.by24Hours') },
    { period: 'week', label: t('dashboard.byWeek') },
    { period: 'lastWeek', label: t('dashboard.byLastWeek') },
    { period: 'month', label: t('dashboard.byMonth') },
    { period: 'lastMonth', label: t('dashboard.byLastMonth') },
    { period: 'year', label: t('dashboard.byYear') },
    { period: 'lastYear', label: t('dashboard.byLastYear') },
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

  // Build pie chart data from byModel
  const pieData = Array.from(byModel.entries()).map(([key, value]) => {
    const modelParts = key.split(':');
    return {
      name: modelParts.slice(1).join(':'),
      tokens: value.tokensInput + value.tokensOutput,
      cost: value.cost,
    };
  }).sort((a, b) => b.tokens - a.tokens);

  const handleExportCsv = () => {
    // In real app, would call IPC to export CSV
  };

  const handlePeriodChange = (p: Period) => {
    setPeriod(p);
    setDatePickerOpen(false);
  };

  const handleCustomClick = () => {
    setPeriod('custom');
    setDatePickerOpen(true);
  };

  const handleRangeChange = (range: DateRange) => {
    setCustomRange(range);
  };

  return (
    <Container>
      <ToolbarRow>
        <Title>{t('dashboard.title')}</Title>
        <ToolbarRight>
          <ToggleGroup>
            <ToggleOption $active={!demoMode} onClick={() => setDemoMode(false)}>
              Real
            </ToggleOption>
            <ToggleOption $active={demoMode} onClick={() => setDemoMode(true)}>
              Demo
            </ToggleOption>
          </ToggleGroup>
          <GlassButton size="sm" onClick={handleExportCsv}>
            {t('dashboard.export')} CSV
          </GlassButton>
        </ToolbarRight>
      </ToolbarRow>

      {/* Period Selector */}
      <PeriodSelector>
        {periodButtons.map((btn) => (
          <GlassButton
            key={btn.period}
            size="sm"
            variant={period === btn.period ? 'primary' : 'secondary'}
            onClick={() => handlePeriodChange(btn.period)}
          >
            {btn.label}
          </GlassButton>
        ))}
        <GlassButton
          ref={customBtnRef}
          size="sm"
          variant={period === 'custom' ? 'primary' : 'secondary'}
          onClick={handleCustomClick}
        >
          {t('dashboard.custom')}
        </GlassButton>
      </PeriodSelector>
      <DateRangePicker
        open={datePickerOpen}
        value={customRange}
        onChange={handleRangeChange}
        onClose={() => setDatePickerOpen(false)}
        triggerRef={customBtnRef}
      />

      {/* Usage Type Filter */}
      <PeriodSelector>
        <GlassButton
          size="sm"
          variant={usageTypeFilter === 'all' ? 'primary' : 'secondary'}
          onClick={() => setUsageTypeFilter('all')}
        >
          {t('dashboard.filterAll')}
        </GlassButton>
        <GlassButton
          size="sm"
          variant={usageTypeFilter === 'text' ? 'primary' : 'secondary'}
          onClick={() => setUsageTypeFilter('text')}
        >
          {t('dashboard.filterText')}
        </GlassButton>
        <GlassButton
          size="sm"
          variant={usageTypeFilter === 'image' ? 'primary' : 'secondary'}
          onClick={() => setUsageTypeFilter('image')}
        >
          {t('dashboard.filterImages')}
        </GlassButton>
      </PeriodSelector>

      {/* Summary Cards */}
      <SummaryGrid>
        <StatCard>
          <StatValue>{totalTokens.toLocaleString()}</StatValue>
          <StatLabel>{t('dashboard.totalTokens')}</StatLabel>
        </StatCard>
        <StatCard>
          <StatValue>{formatCurrency(totalCost, currency)}</StatValue>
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
        <UsageChart data={chartData} metric={chartMetric} granularity={granularity} />
      </SectionCard>

      {/* Model Usage Pie Chart */}
      {pieData.length > 0 && (
        <SectionCard>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <SectionTitle>{t('dashboard.byModel')}</SectionTitle>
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
          <ModelPieChart data={pieData} metric={chartMetric} />
        </SectionCard>
      )}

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
                used={byProvider.get(budget.providerId)?.cost ?? 0}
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
