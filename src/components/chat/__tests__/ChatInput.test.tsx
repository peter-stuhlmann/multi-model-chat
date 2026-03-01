import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '../../../test/test-utils';
import { ChatInput } from '../ChatInput';

describe('ChatInput', () => {
  it('renders textarea', () => {
    render(<ChatInput onSend={() => {}} />);
    expect(screen.getByRole('textbox')).toBeInTheDocument();
  });

  it('has send button', () => {
    render(<ChatInput onSend={() => {}} />);
    expect(screen.getByRole('button', { name: /send/i })).toBeInTheDocument();
  });

  it('calls onSend with message content', async () => {
    const onSend = vi.fn();
    const { user } = render(<ChatInput onSend={onSend} />);
    const input = screen.getByRole('textbox');
    await user.type(input, 'Hello');
    await user.click(screen.getByRole('button', { name: /send/i }));
    expect(onSend).toHaveBeenCalledWith('Hello', undefined);
  });

  it('clears input after sending', async () => {
    const { user } = render(<ChatInput onSend={() => {}} />);
    const input = screen.getByRole('textbox');
    await user.type(input, 'Hello');
    await user.click(screen.getByRole('button', { name: /send/i }));
    expect(input).toHaveValue('');
  });

  it('disables send when input is empty', () => {
    render(<ChatInput onSend={() => {}} />);
    const sendBtn = screen.getByRole('button', { name: /send/i });
    expect(sendBtn).toBeDisabled();
  });
});
