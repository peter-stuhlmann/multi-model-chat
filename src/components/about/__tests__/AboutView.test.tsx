import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '../../../test/test-utils';
import { AboutView } from '../AboutView';

// Mock gsap to avoid animation side effects in tests
vi.mock('gsap', () => ({
  default: {
    fromTo: vi.fn(),
  },
}));

describe('AboutView', () => {
  it('renders the app title', () => {
    render(<AboutView />);
    expect(screen.getByText('Multi Model Chat')).toBeInTheDocument();
  });

  it('renders the version badge', () => {
    render(<AboutView />);
    // v0.1.0 appears in both the badge and changelog timeline
    const versions = screen.getAllByText('v0.1.0');
    expect(versions.length).toBeGreaterThanOrEqual(1);
  });

  it('renders the author name', () => {
    render(<AboutView />);
    expect(screen.getByText(/Peter R\. Stuhlmann/)).toBeInTheDocument();
  });

  it('renders the MIT license', () => {
    render(<AboutView />);
    expect(screen.getByText(/MIT/)).toBeInTheDocument();
  });

  it('renders the GitHub link button', () => {
    render(<AboutView />);
    // DE: "Auf GitHub ansehen"
    expect(screen.getByText(/Auf GitHub ansehen/i)).toBeInTheDocument();
  });

  it('renders changelog section', () => {
    render(<AboutView />);
    expect(screen.getByText('Changelog')).toBeInTheDocument();
    expect(screen.getByText('2025-03-01')).toBeInTheDocument();
  });

  it('renders changelog entries in German', () => {
    render(<AboutView />);
    // DE changelog entries
    expect(screen.getByText(/Erstveröffentlichung/i)).toBeInTheDocument();
    expect(screen.getByText(/Multi-Anbieter KI-Chat/i)).toBeInTheDocument();
    expect(screen.getByText(/Chat-Export/i)).toBeInTheDocument();
    expect(screen.getByText(/Token-Nutzung Dashboard/i)).toBeInTheDocument();
  });

  it('renders the donate section', () => {
    render(<AboutView />);
    // DE: "Dir gefällt die App? Unterstütze die Entwicklung!"
    expect(screen.getByText(/Dir gefällt die App/i)).toBeInTheDocument();
    expect(screen.getByText('PayPal')).toBeInTheDocument();
  });

  it('calls openExternal when GitHub button is clicked', async () => {
    const mockOpenExternal = vi.fn();
    window.electronAPI = { openExternal: mockOpenExternal } as any;

    const { user } = render(<AboutView />);
    await user.click(screen.getByText(/Auf GitHub ansehen/i));
    expect(mockOpenExternal).toHaveBeenCalledWith(
      'https://github.com/peter-stuhlmann/multi-model-chat'
    );

    delete (window as any).electronAPI;
  });
});
