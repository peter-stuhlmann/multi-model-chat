import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '../../../test/test-utils';
import { LockScreen } from '../LockScreen';

// Mock the Three.js LockScene to avoid WebGL errors in jsdom
vi.mock('@/three/LockScene', () => ({
  LockScene: vi.fn().mockImplementation(() => ({
    dispose: vi.fn(),
    setEnabled: vi.fn(),
    resize: vi.fn(),
  })),
}));

describe('LockScreen', () => {
  it('renders lock title', () => {
    render(<LockScreen onUnlock={() => {}} method="pin" />);
    expect(screen.getByText(/gesperrt|locked/i)).toBeInTheDocument();
  });

  it('shows PIN input when method is pin', () => {
    render(<LockScreen onUnlock={() => {}} method="pin" />);
    expect(screen.getByLabelText(/pin/i)).toBeInTheDocument();
  });

  it('shows password input when method is password', () => {
    render(<LockScreen onUnlock={() => {}} method="password" />);
    expect(screen.getByLabelText(/passwort|password/i)).toBeInTheDocument();
  });

  it('has unlock button', () => {
    render(<LockScreen onUnlock={() => {}} method="pin" />);
    expect(
      screen.getByRole('button', { name: /entsperren|unlock/i })
    ).toBeInTheDocument();
  });

  it('shows error on wrong credential', () => {
    render(
      <LockScreen onUnlock={() => {}} method="pin" error="Falsche Eingabe" />
    );
    expect(screen.getByText(/falsche/i)).toBeInTheDocument();
  });
});
