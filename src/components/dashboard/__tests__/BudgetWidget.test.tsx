import { describe, it, expect } from 'vitest';
import { render, screen } from '../../../test/test-utils';
import { BudgetWidget } from '../BudgetWidget';

describe('BudgetWidget', () => {
  it('shows provider name', () => {
    render(<BudgetWidget providerName="OpenAI" limit={100} used={45} warningAt={0.8} />);
    expect(screen.getByText('OpenAI')).toBeInTheDocument();
  });

  it('shows usage percentage', () => {
    render(<BudgetWidget providerName="OpenAI" limit={100} used={45} warningAt={0.8} />);
    expect(screen.getByText(/45%/)).toBeInTheDocument();
  });

  it('shows warning state at threshold', () => {
    render(<BudgetWidget providerName="OpenAI" limit={100} used={85} warningAt={0.8} />);
    expect(screen.getByText(/85%/)).toBeInTheDocument();
    // Warning state should be visible
    expect(screen.getByRole('progressbar')).toBeInTheDocument();
  });

  it('shows exceeded state', () => {
    render(<BudgetWidget providerName="OpenAI" limit={100} used={110} warningAt={0.8} />);
    expect(screen.getByText(/110%/)).toBeInTheDocument();
  });

  it('shows cost amounts', () => {
    render(<BudgetWidget providerName="OpenAI" limit={100} used={45} warningAt={0.8} />);
    expect(screen.getByText(/\$45\.00/)).toBeInTheDocument();
    expect(screen.getByText(/\$100\.00/)).toBeInTheDocument();
  });

  it('renders progressbar with correct aria attributes', () => {
    render(<BudgetWidget providerName="OpenAI" limit={100} used={45} warningAt={0.8} />);
    const progressbar = screen.getByRole('progressbar');
    expect(progressbar).toHaveAttribute('aria-valuenow', '45');
    expect(progressbar).toHaveAttribute('aria-valuemin', '0');
    expect(progressbar).toHaveAttribute('aria-valuemax', '100');
  });
});
