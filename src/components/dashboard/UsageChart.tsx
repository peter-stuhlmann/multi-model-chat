import React from 'react';
import styled from 'styled-components';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useSettingsStore } from '@/stores/settingsStore';
import { formatCurrency } from '@/utils/currency';
import type { Currency } from '@/utils/currency';
import type { ChartGranularity } from '@/hooks/useTokens';

interface ChartDataPoint {
  date: string;
  tokensInput: number;
  tokensOutput: number;
  cost: number;
}

interface UsageChartProps {
  data: ChartDataPoint[];
  metric: 'tokens' | 'cost';
  granularity?: ChartGranularity;
}

const ChartContainer = styled.div`
  width: 100%;
  height: 300px;
`;

const TooltipWrapper = styled.div`
  background: ${({ theme }) => theme.glass.background};
  backdrop-filter: blur(${({ theme }) => theme.glass.blur});
  border: 1px solid ${({ theme }) => theme.glass.border};
  border-radius: ${({ theme }) => theme.borderRadius.md};
  padding: ${({ theme }) => theme.spacing.sm};
  box-shadow: ${({ theme }) => theme.glass.shadow};

  p {
    margin: 0;
    font-size: ${({ theme }) => theme.typography.sizes.sm};
    color: ${({ theme }) => theme.colors.text};

    &:first-child {
      font-weight: ${({ theme }) => theme.typography.weights.semibold};
      margin-bottom: 4px;
    }
  }
`;

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ name: string; value: number; color: string }>;
  label?: string;
  metric: 'tokens' | 'cost';
  currency: Currency;
}

const CustomTooltip: React.FC<CustomTooltipProps> = ({ active, payload, label, metric, currency }) => {
  if (!active || !payload?.length) return null;

  return (
    <TooltipWrapper>
      <p>{label}</p>
      {payload.map((entry) => (
        <p key={entry.name} style={{ color: entry.color }}>
          {entry.name}: {metric === 'cost' ? formatCurrency(entry.value, currency, 4) : entry.value.toLocaleString()}
        </p>
      ))}
    </TooltipWrapper>
  );
};

function formatXTick(value: string, granularity: ChartGranularity): string {
  if (granularity === 'minutely') {
    // "2025-12-31 14:35" → "14:35"
    const timePart = value.split(' ')[1];
    return timePart || value;
  }
  if (granularity === 'hourly') {
    // "2025-12-31 14:00" → "14:00"
    const timePart = value.split(' ')[1];
    return timePart || value;
  }
  if (granularity === 'monthly') {
    // "2025-12" → "12/25"
    const [y, m] = value.split('-');
    return `${m}/${y.slice(2)}`;
  }
  // daily: "2025-12-31" → "31.12"
  const parts = value.split('-');
  return `${parts[2]}.${parts[1]}`;
}

export const UsageChart: React.FC<UsageChartProps> = ({ data, metric, granularity = 'daily' }) => {
  const currency = useSettingsStore((s) => s.currency);

  if (data.length === 0) {
    return null;
  }

  return (
    <ChartContainer>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 5, right: 20, bottom: 5, left: 10 }}>
          <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
          <XAxis
            dataKey="date"
            tick={{ fontSize: 12 }}
            tickFormatter={(value: string) => formatXTick(value, granularity)}
          />
          <YAxis
            tick={{ fontSize: 12 }}
            tickFormatter={(value: number) =>
              metric === 'cost' ? formatCurrency(value, currency) : value.toLocaleString()
            }
          />
          <Tooltip content={<CustomTooltip metric={metric} currency={currency} />} />
          {metric === 'tokens' ? (
            <>
              <Bar
                dataKey="tokensInput"
                fill="#6c5ce7"
                name="Input"
                stackId="tokens"
                radius={[0, 0, 0, 0]}
              />
              <Bar
                dataKey="tokensOutput"
                fill="#00cec9"
                name="Output"
                stackId="tokens"
                radius={[4, 4, 0, 0]}
              />
            </>
          ) : (
            <Bar
              dataKey="cost"
              fill="#6c5ce7"
              name="Cost"
              radius={[4, 4, 0, 0]}
            />
          )}
        </BarChart>
      </ResponsiveContainer>
    </ChartContainer>
  );
};

UsageChart.displayName = 'UsageChart';
