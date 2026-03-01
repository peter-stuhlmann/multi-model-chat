import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '../../../test/test-utils';
import { GlassModal } from '../GlassModal';

describe('GlassModal', () => {
  it('renders when open', () => {
    render(<GlassModal open onClose={() => {}}>Modal Content</GlassModal>);
    expect(screen.getByText('Modal Content')).toBeInTheDocument();
  });

  it('does not render when closed', () => {
    render(<GlassModal open={false} onClose={() => {}}>Modal Content</GlassModal>);
    expect(screen.queryByText('Modal Content')).not.toBeInTheDocument();
  });

  it('has aria-modal attribute', () => {
    render(<GlassModal open onClose={() => {}} title="Test">Content</GlassModal>);
    expect(screen.getByRole('dialog')).toHaveAttribute('aria-modal', 'true');
  });

  it('calls onClose when Escape is pressed', async () => {
    const onClose = vi.fn();
    const { user } = render(<GlassModal open onClose={onClose}>Content</GlassModal>);
    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('displays title when provided', () => {
    render(<GlassModal open onClose={() => {}} title="My Modal">Content</GlassModal>);
    expect(screen.getByText('My Modal')).toBeInTheDocument();
  });
});
