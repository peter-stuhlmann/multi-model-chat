import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '../../../test/test-utils';
import { ExportButton } from '../ExportButton';

describe('ExportButton', () => {
  it('renders the export button', () => {
    render(<ExportButton onExport={() => {}} />);
    expect(screen.getByRole('button', { name: /exportieren/i })).toBeInTheDocument();
  });

  it('opens dropdown on click', async () => {
    const { user } = render(<ExportButton onExport={() => {}} />);
    await user.click(screen.getByRole('button', { name: /exportieren/i }));
    expect(screen.getByRole('menu')).toBeInTheDocument();
  });

  it('shows all four export formats in dropdown', async () => {
    const { user } = render(<ExportButton onExport={() => {}} />);
    await user.click(screen.getByRole('button', { name: /exportieren/i }));
    expect(screen.getByText('PDF')).toBeInTheDocument();
    expect(screen.getByText('CSV')).toBeInTheDocument();
    expect(screen.getByText('JSON')).toBeInTheDocument();
    expect(screen.getByText('TXT')).toBeInTheDocument();
  });

  it('calls onExport with selected format', async () => {
    const onExport = vi.fn();
    const { user } = render(<ExportButton onExport={onExport} />);
    await user.click(screen.getByRole('button', { name: /exportieren/i }));
    await user.click(screen.getByText('JSON'));
    expect(onExport).toHaveBeenCalledWith('json');
  });

  it('closes dropdown after selection', async () => {
    const { user } = render(<ExportButton onExport={() => {}} />);
    await user.click(screen.getByRole('button', { name: /exportieren/i }));
    expect(screen.getByRole('menu')).toBeInTheDocument();
    await user.click(screen.getByText('PDF'));
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('disables button when disabled prop is true', () => {
    render(<ExportButton onExport={() => {}} disabled />);
    expect(screen.getByRole('button', { name: /exportieren/i })).toBeDisabled();
  });

  it('disables button when isExporting', () => {
    render(<ExportButton onExport={() => {}} isExporting />);
    expect(screen.getByRole('button', { name: /exportieren/i })).toBeDisabled();
  });

  it('does not show dropdown when isExporting', async () => {
    const { user } = render(<ExportButton onExport={() => {}} isExporting />);
    // Button is disabled, clicking shouldn't open dropdown
    await user.click(screen.getByRole('button', { name: /exportieren/i })).catch(() => {});
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('has aria-expanded attribute', async () => {
    const { user } = render(<ExportButton onExport={() => {}} />);
    const button = screen.getByRole('button', { name: /exportieren/i });
    expect(button).toHaveAttribute('aria-expanded', 'false');
    await user.click(button);
    expect(button).toHaveAttribute('aria-expanded', 'true');
  });
});
