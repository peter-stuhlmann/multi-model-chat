import React, { useState } from 'react';
import styled from 'styled-components';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Sector,
} from 'recharts';
import { useSettingsStore } from '@/stores/settingsStore';
import { formatCurrency } from '@/utils/currency';
import type { Currency } from '@/utils/currency';

interface ModelPieData {
  name: string;
  tokens: number;
  cost: number;
}

interface ModelPieChartProps {
  data: ModelPieData[];
  metric: 'tokens' | 'cost';
}

const COLORS = [
  '#6c5ce7', // purple
  '#00cec9', // teal
  '#fd79a8', // pink
  '#fdcb6e', // yellow
  '#00b894', // green
  '#e17055', // coral
  '#74b9ff', // blue
  '#a29bfe', // lavender
];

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
  payload?: Array<{ name: string; value: number; payload: { name: string; tokens: number; cost: number; percent: number } }>;
  metric: 'tokens' | 'cost';
  currency: Currency;
}

const CustomTooltip: React.FC<CustomTooltipProps> = ({ active, payload, metric, currency }) => {
  if (!active || !payload?.length) return null;
  const entry = payload[0].payload;

  return (
    <TooltipWrapper>
      <p>{entry.name}</p>
      {metric === 'tokens' ? (
        <p>{entry.tokens.toLocaleString()} Tokens</p>
      ) : (
        <p>{formatCurrency(entry.cost, currency, 4)}</p>
      )}
      <p>{(entry.percent * 100).toFixed(1)}%</p>
    </TooltipWrapper>
  );
};

// Active shape for hover effect with smooth sector expansion
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const renderActiveShape = (props: any) => {
  const {
    cx, cy, innerRadius, outerRadius, startAngle, endAngle, fill, percent, name,
  } = props;

  return (
    <g>
      <Sector
        cx={cx}
        cy={cy}
        innerRadius={innerRadius}
        outerRadius={(outerRadius as number) + 8}
        startAngle={startAngle}
        endAngle={endAngle}
        fill={fill}
        style={{ filter: 'drop-shadow(0 4px 12px rgba(0,0,0,0.3))' }}
      />
      <text
        x={cx}
        y={cy - 8}
        textAnchor="middle"
        fill={fill}
        fontSize={14}
        fontWeight={600}
      >
        {name}
      </text>
      <text
        x={cx}
        y={cy + 12}
        textAnchor="middle"
        fill="rgba(255,255,255,0.7)"
        fontSize={12}
      >
        {(percent * 100).toFixed(1)}%
      </text>
    </g>
  );
};

export const ModelPieChart: React.FC<ModelPieChartProps> = ({ data, metric }) => {
  const currency = useSettingsStore((s) => s.currency);
  const [activeIndex, setActiveIndex] = useState<number | undefined>(undefined);

  if (data.length === 0) return null;

  // Add percent to data for the active shape
  const total = data.reduce((sum, d) => sum + (metric === 'tokens' ? d.tokens : d.cost), 0);
  const enriched = data.map((d) => ({
    ...d,
    percent: total > 0 ? (metric === 'tokens' ? d.tokens : d.cost) / total : 0,
  }));

  return (
    <ChartContainer>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={enriched}
            dataKey={metric === 'tokens' ? 'tokens' : 'cost'}
            nameKey="name"
            cx="50%"
            cy="50%"
            innerRadius={60}
            outerRadius={100}
            paddingAngle={2}
            animationBegin={0}
            animationDuration={800}
            animationEasing="ease-out"
            activeIndex={activeIndex}
            activeShape={renderActiveShape}
            onMouseEnter={(_, index) => setActiveIndex(index)}
            onMouseLeave={() => setActiveIndex(undefined)}
          >
            {enriched.map((_, index) => (
              <Cell
                key={index}
                fill={COLORS[index % COLORS.length]}
                stroke="none"
              />
            ))}
          </Pie>
          <Tooltip content={<CustomTooltip metric={metric} currency={currency} />} />
        </PieChart>
      </ResponsiveContainer>
    </ChartContainer>
  );
};

ModelPieChart.displayName = 'ModelPieChart';
