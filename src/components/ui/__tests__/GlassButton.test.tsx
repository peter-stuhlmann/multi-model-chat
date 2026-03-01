import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '../../../test/test-utils';
import { GlassButton } from '../GlassButton';

describe('GlassButton', () => {
  it('renders with text', () => {
    render(<GlassButton>Click me</GlassButton>);
    expect(screen.getByRole('button', { name: 'Click me' })).toBeInTheDocument();
  });

  it('handles click events', async () => {
    const onClick = vi.fn();
    const { user } = render(<GlassButton onClick={onClick}>Click</GlassButton>);
    await user.click(screen.getByRole('button'));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('can be disabled', () => {
    render(<GlassButton disabled>Disabled</GlassButton>);
    expect(screen.getByRole('button')).toBeDisabled();
  });

  it('shows loading state', () => {
    render(<GlassButton loading>Loading</GlassButton>);
    expect(screen.getByRole('button')).toBeDisabled();
    expect(screen.getByRole('button')).toHaveAttribute('aria-busy', 'true');
  });

  it('supports danger variant', () => {
    render(<GlassButton variant="danger">Delete</GlassButton>);
    expect(screen.getByRole('button')).toBeInTheDocument();
  });

  it('supports custom aria-label', () => {
    render(<GlassButton aria-label="Custom label">X</GlassButton>);
    expect(screen.getByRole('button', { name: 'Custom label' })).toBeInTheDocument();
  });
});
