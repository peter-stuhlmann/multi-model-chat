import React from 'react';
import styled from 'styled-components';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';

interface ChartDataPoint {
  date: string;
  tokensInput: number;
  tokensOutput: number;
  cost: number;
}

interface UsageChartProps {
  data: ChartDataPoint[];
  metric: 'tokens' | 'cost';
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
}

const CustomTooltip: React.FC<CustomTooltipProps> = ({ active, payload, label, metric }) => {
  if (!active || !payload?.length) return null;

  return (
    <TooltipWrapper>
      <p>{label}</p>
      {payload.map((entry) => (
        <p key={entry.name} style={{ color: entry.color }}>
          {entry.name}: {metric === 'cost' ? `$${entry.value.toFixed(4)}` : entry.value.toLocaleString()}
        </p>
      ))}
    </TooltipWrapper>
  );
};

export const UsageChart: React.FC<UsageChartProps> = ({ data, metric }) => {
  if (data.length === 0) {
    return null;
  }

  return (
    <ChartContainer>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 5, right: 20, bottom: 5, left: 10 }}>
          <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
          <XAxis
            dataKey="date"
            tick={{ fontSize: 12 }}
            tickFormatter={(value: string) => {
              const parts = value.split('-');
              return `${parts[2]}.${parts[1]}`;
            }}
          />
          <YAxis
            tick={{ fontSize: 12 }}
            tickFormatter={(value: number) =>
              metric === 'cost' ? `$${value.toFixed(2)}` : value.toLocaleString()
            }
          />
          <Tooltip content={<CustomTooltip metric={metric} />} />
          {metric === 'tokens' ? (
            <>
              <Line
                type="monotone"
                dataKey="tokensInput"
                stroke="#6c5ce7"
                name="Input"
                strokeWidth={2}
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="tokensOutput"
                stroke="#00cec9"
                name="Output"
                strokeWidth={2}
                dot={false}
              />
            </>
          ) : (
            <Line
              type="monotone"
              dataKey="cost"
              stroke="#6c5ce7"
              name="Cost"
              strokeWidth={2}
              dot={false}
            />
          )}
        </LineChart>
      </ResponsiveContainer>
    </ChartContainer>
  );
};

UsageChart.displayName = 'UsageChart';
