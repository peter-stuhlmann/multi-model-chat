import React from 'react';
import styled from 'styled-components';
import { useTranslation } from 'react-i18next';
import { useSettingsStore } from '@/stores/settingsStore';
import { formatCurrency } from '@/utils/currency';

export interface CostTableRow {
  provider: string;
  model: string;
  tokensInput: number;
  tokensOutput: number;
  cost: number;
}

interface CostTableProps {
  data: CostTableRow[];
}

const Table = styled.table`
  width: 100%;
  border-collapse: separate;
  border-spacing: 0;
`;

const Thead = styled.thead`
  th {
    padding: ${({ theme }) => `${theme.spacing.sm} ${theme.spacing.md}`};
    text-align: left;
    font-size: ${({ theme }) => theme.typography.sizes.sm};
    font-weight: ${({ theme }) => theme.typography.weights.semibold};
    color: ${({ theme }) => theme.colors.textSecondary};
    border-bottom: 1px solid ${({ theme }) => theme.glass.border};
  }
`;

const Tbody = styled.tbody`
  tr {
    transition: background ${({ theme }) => theme.transitions.fast};

    &:hover {
      background: ${({ theme }) => theme.glass.backgroundHover};
    }
  }

  td {
    padding: ${({ theme }) => `${theme.spacing.sm} ${theme.spacing.md}`};
    font-size: ${({ theme }) => theme.typography.sizes.sm};
    color: ${({ theme }) => theme.colors.text};
    border-bottom: 1px solid ${({ theme }) => theme.glass.border}40;
  }
`;

const NumberCell = styled.td`
  text-align: right !important;
  font-variant-numeric: tabular-nums;
`;

const NoData = styled.p`
  text-align: center;
  color: ${({ theme }) => theme.colors.textMuted};
  padding: ${({ theme }) => theme.spacing.lg};
`;

export const CostTable: React.FC<CostTableProps> = ({ data }) => {
  const { t } = useTranslation();
  const currency = useSettingsStore((s) => s.currency);

  const sorted = [...data].sort((a, b) => b.cost - a.cost);

  if (sorted.length === 0) {
    return <NoData>{t('dashboard.noData')}</NoData>;
  }

  return (
    <Table>
      <Thead>
        <tr>
          <th>Provider</th>
          <th>{t('chat.model')}</th>
          <th style={{ textAlign: 'right' }}>{t('dashboard.inputTokens')}</th>
          <th style={{ textAlign: 'right' }}>{t('dashboard.outputTokens')}</th>
          <th style={{ textAlign: 'right' }}>{t('chat.cost')}</th>
        </tr>
      </Thead>
      <Tbody>
        {sorted.map((row, i) => (
          <tr key={`${row.provider}-${row.model}-${i}`}>
            <td>{row.provider}</td>
            <td>{row.model}</td>
            <NumberCell>{row.tokensInput.toLocaleString()}</NumberCell>
            <NumberCell>{row.tokensOutput.toLocaleString()}</NumberCell>
            <NumberCell>{formatCurrency(row.cost, currency, 4)}</NumberCell>
          </tr>
        ))}
      </Tbody>
    </Table>
  );
};

CostTable.displayName = 'CostTable';
