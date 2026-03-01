import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '../../../test/test-utils';
import { VoiceButton } from '../VoiceButton';

describe('VoiceButton', () => {
  it('renders microphone button', () => {
    render(<VoiceButton onTranscript={() => {}} />);
    expect(screen.getByRole('button')).toBeInTheDocument();
  });

  it('has accessible label', () => {
    render(<VoiceButton onTranscript={() => {}} />);
    expect(screen.getByRole('button')).toHaveAttribute('aria-label');
  });

  it('shows recording state', () => {
    render(<VoiceButton onTranscript={() => {}} isRecording />);
    expect(screen.getByRole('button')).toHaveAttribute('aria-pressed', 'true');
  });

  it('shows non-recording state by default', () => {
    render(<VoiceButton onTranscript={() => {}} />);
    expect(screen.getByRole('button')).toHaveAttribute('aria-pressed', 'false');
  });

  it('calls onClick when clicked', async () => {
    const onClick = vi.fn();
    const { user } = render(<VoiceButton onTranscript={() => {}} onClick={onClick} />);
    await user.click(screen.getByRole('button'));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('shows recording indicator when isRecording is true', () => {
    render(<VoiceButton onTranscript={() => {}} isRecording />);
    expect(screen.getByTestId('recording-indicator')).toBeInTheDocument();
  });

  it('does not show recording indicator when not recording', () => {
    render(<VoiceButton onTranscript={() => {}} />);
    expect(screen.queryByTestId('recording-indicator')).not.toBeInTheDocument();
  });

  it('is disabled when disabled prop is true', () => {
    render(<VoiceButton onTranscript={() => {}} disabled />);
    expect(screen.getByRole('button')).toBeDisabled();
  });
});
