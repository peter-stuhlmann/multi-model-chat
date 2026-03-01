import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen } from '../../../test/test-utils';
import { ThemeToggle } from '../ThemeToggle';
import { useSettingsStore } from '@/stores/settingsStore';

describe('ThemeToggle', () => {
  beforeEach(() => {
    useSettingsStore.getState().reset();
    useSettingsStore.getState().setTheme('light');

    // Simulate prefers-reduced-motion so the immediate toggle path is used
    // (no GSAP animation in tests).
    window.matchMedia = vi.fn().mockReturnValue({
      matches: true,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    });
  });

  it('renders a button', () => {
    render(<ThemeToggle />);
    expect(screen.getByRole('button')).toBeInTheDocument();
  });

  it('has accessible aria-label', () => {
    render(<ThemeToggle />);
    const button = screen.getByRole('button');
    expect(button).toHaveAttribute('aria-label');
  });

  it('toggles theme on click', async () => {
    const { user } = render(<ThemeToggle />);
    await user.click(screen.getByRole('button'));
    expect(useSettingsStore.getState().theme).toBe('dark');
  });
});
