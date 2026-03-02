import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '../../../test/test-utils';
import { ContextBar } from '../ContextBar';
import { useSettingsStore } from '@/stores/settingsStore';

describe('ContextBar', () => {
  beforeEach(() => {
    // Set a context window so the bar renders; disable autoSummarize to avoid countdown interference
    useSettingsStore.setState({ activeContextWindow: 128000, autoSummarize: false });
  });

  it('renders nothing when no context window is set', () => {
    useSettingsStore.setState({ activeContextWindow: 0 });
    const { container } = render(
      <ContextBar messages={[]} isStreaming={false} onSummarize={() => {}} />
    );
    expect(container.firstChild).toBeNull();
  });

  it('shows context usage label', () => {
    render(<ContextBar messages={[]} isStreaming={false} onSummarize={() => {}} />);
    expect(screen.getByText(/Context/)).toBeInTheDocument();
  });

  it('displays token count from last assistant message', () => {
    const messages = [
      { role: 'user' },
      { role: 'assistant', tokensInput: 5000, tokensOutput: 1000 },
    ];
    render(<ContextBar messages={messages} isStreaming={false} onSummarize={() => {}} />);
    // 5000 + 1000 = 6000 → "6k"
    expect(screen.getByText(/6k/)).toBeInTheDocument();
  });

  it('displays formatted context window size', () => {
    render(<ContextBar messages={[]} isStreaming={false} onSummarize={() => {}} />);
    // 128000 → "128k"
    expect(screen.getByText(/128k/)).toBeInTheDocument();
  });

  it('shows summarize button when messages exist', () => {
    const messages = [
      { role: 'user' },
      { role: 'assistant', tokensInput: 100, tokensOutput: 50 },
    ];
    render(<ContextBar messages={messages} isStreaming={false} onSummarize={() => {}} />);
    expect(screen.getByTitle(/Zusammenfassen/i)).toBeInTheDocument();
  });

  it('disables summarize button during streaming', () => {
    const messages = [
      { role: 'user' },
      { role: 'assistant', tokensInput: 100, tokensOutput: 50 },
    ];
    render(<ContextBar messages={messages} isStreaming={true} onSummarize={() => {}} />);
    expect(screen.getByTitle(/Zusammenfassen/i)).toBeDisabled();
  });

  it('disables summarize button with fewer than 2 messages', () => {
    const messages = [{ role: 'user' }];
    render(<ContextBar messages={messages} isStreaming={false} onSummarize={() => {}} />);
    expect(screen.getByTitle(/Zusammenfassen/i)).toBeDisabled();
  });

  it('calls onSummarize when button is clicked', async () => {
    const onSummarize = vi.fn();
    const messages = [
      { role: 'user' },
      { role: 'assistant', tokensInput: 100, tokensOutput: 50 },
    ];
    const { user } = render(
      <ContextBar messages={messages} isStreaming={false} onSummarize={onSummarize} />
    );
    await user.click(screen.getByTitle(/Zusammenfassen/i));
    expect(onSummarize).toHaveBeenCalledTimes(1);
  });

  it('shows percentage when tokens are used', () => {
    useSettingsStore.setState({ activeContextWindow: 100000 });
    const messages = [
      { role: 'assistant', tokensInput: 50000, tokensOutput: 10000 },
    ];
    render(<ContextBar messages={messages} isStreaming={false} onSummarize={() => {}} />);
    // 60000/100000 = 60%
    expect(screen.getByText(/60%/)).toBeInTheDocument();
  });

  it('shows auto-summarize countdown when autoSummarize is enabled', () => {
    useSettingsStore.setState({ activeContextWindow: 100000, autoSummarize: true });
    const messages = [
      { role: 'assistant', tokensInput: 30000, tokensOutput: 10000 },
    ];
    render(<ContextBar messages={messages} isStreaming={false} onSummarize={() => {}} />);
    // threshold = 100000 * 0.8 = 80000, used = 40000, remaining = 40000 → "40k"
    expect(screen.getByText(/Auto in ~40k/)).toBeInTheDocument();
  });

  it('does not show countdown when autoSummarize is disabled', () => {
    useSettingsStore.setState({ activeContextWindow: 100000, autoSummarize: false });
    const messages = [
      { role: 'assistant', tokensInput: 30000, tokensOutput: 10000 },
    ];
    render(<ContextBar messages={messages} isStreaming={false} onSummarize={() => {}} />);
    expect(screen.queryByText(/Auto in/)).not.toBeInTheDocument();
  });

  it('does not show countdown when no tokens are used', () => {
    useSettingsStore.setState({ activeContextWindow: 100000, autoSummarize: true });
    render(<ContextBar messages={[]} isStreaming={false} onSummarize={() => {}} />);
    expect(screen.queryByText(/Auto in/)).not.toBeInTheDocument();
  });
});
