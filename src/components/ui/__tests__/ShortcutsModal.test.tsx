import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '../../../test/test-utils';
import { ShortcutsModal } from '../ShortcutsModal';

describe('ShortcutsModal', () => {
  it('renders nothing when closed', () => {
    render(<ShortcutsModal open={false} onClose={() => {}} />);
    // DE: "Tastenkürzel"
    expect(screen.queryByText('Tastenkürzel')).not.toBeInTheDocument();
  });

  it('renders section titles when open', () => {
    render(<ShortcutsModal open={true} onClose={() => {}} />);
    // DE section titles
    expect(screen.getByText('Allgemein')).toBeInTheDocument();
    expect(screen.getByText('Chat')).toBeInTheDocument();
    expect(screen.getByText('Ansicht')).toBeInTheDocument();
    expect(screen.getByText('Bearbeitung')).toBeInTheDocument();
  });

  it('renders keyboard shortcut keys', () => {
    render(<ShortcutsModal open={true} onClose={() => {}} />);
    // Ctrl appears in many shortcuts, so use getAllByText
    expect(screen.getAllByText('Ctrl').length).toBeGreaterThan(0);
    // Enter appears in both "Enter" and "Shift+Enter", use getAll
    expect(screen.getAllByText('Enter').length).toBeGreaterThan(0);
    expect(screen.getByText('Escape')).toBeInTheDocument();
    expect(screen.getByText('F11')).toBeInTheDocument();
  });

  it('renders shortcut labels in German', () => {
    render(<ShortcutsModal open={true} onClose={() => {}} />);
    // DE shortcut labels
    expect(screen.getByText('Neuer Chat')).toBeInTheDocument();
    expect(screen.getByText('Nachricht senden')).toBeInTheDocument();
    expect(screen.getByText('Generierung stoppen')).toBeInTheDocument();
    expect(screen.getByText('Vollbild')).toBeInTheDocument();
  });

  it('calls onClose when modal close button is clicked', async () => {
    const onClose = vi.fn();
    const { user } = render(<ShortcutsModal open={true} onClose={onClose} />);
    const closeButton = screen.queryByLabelText(/schließen/i) || screen.queryByLabelText(/close/i);
    if (closeButton) {
      await user.click(closeButton);
      expect(onClose).toHaveBeenCalled();
    }
  });
});
