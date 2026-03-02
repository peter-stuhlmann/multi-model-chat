import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '../../../test/test-utils';
import { SystemPromptEditor } from '../SystemPromptEditor';

describe('SystemPromptEditor', () => {
  const defaultProps = {
    chatId: 'chat-1',
    chatSystemPrompt: null as string | null,
    globalSystemPrompt: '',
    onSaveChatPrompt: vi.fn(),
  };

  it('renders nothing when chatId is null', () => {
    const { container } = render(
      <SystemPromptEditor {...defaultProps} chatId={null} />
    );
    expect(container.firstChild).toBeNull();
  });

  it('renders the toggle button', () => {
    render(<SystemPromptEditor {...defaultProps} />);
    // DE: "System-Prompt"
    expect(screen.getByTitle('System-Prompt')).toBeInTheDocument();
  });

  it('shows global label when using global prompt', () => {
    render(
      <SystemPromptEditor {...defaultProps} globalSystemPrompt="You are helpful" />
    );
    expect(screen.getByText(/global/i)).toBeInTheDocument();
  });

  it('opens editor panel on toggle click', async () => {
    const { user } = render(<SystemPromptEditor {...defaultProps} />);
    await user.click(screen.getByTitle('System-Prompt'));
    expect(screen.getByRole('textbox')).toBeInTheDocument();
  });

  it('shows placeholder with global prompt when no chat prompt', async () => {
    const { user } = render(
      <SystemPromptEditor {...defaultProps} globalSystemPrompt="Be concise" />
    );
    await user.click(screen.getByTitle('System-Prompt'));
    const textarea = screen.getByRole('textbox');
    expect(textarea).toHaveAttribute('placeholder', expect.stringContaining('Be concise'));
  });

  it('pre-fills draft with existing chat prompt', async () => {
    const { user } = render(
      <SystemPromptEditor {...defaultProps} chatSystemPrompt="Custom prompt" />
    );
    await user.click(screen.getByTitle('System-Prompt'));
    expect(screen.getByRole('textbox')).toHaveValue('Custom prompt');
  });

  it('calls onSaveChatPrompt with draft on save', async () => {
    const onSave = vi.fn();
    const { user } = render(
      <SystemPromptEditor {...defaultProps} onSaveChatPrompt={onSave} />
    );
    await user.click(screen.getByTitle('System-Prompt'));
    await user.type(screen.getByRole('textbox'), 'New prompt');
    // DE: "Speichern"
    await user.click(screen.getByText('Speichern'));
    expect(onSave).toHaveBeenCalledWith('chat-1', 'New prompt');
  });

  it('calls onSaveChatPrompt with null on clear', async () => {
    const onSave = vi.fn();
    const { user } = render(
      <SystemPromptEditor
        {...defaultProps}
        chatSystemPrompt="Existing"
        onSaveChatPrompt={onSave}
      />
    );
    await user.click(screen.getByTitle('System-Prompt'));
    // DE: "Entfernen"
    await user.click(screen.getByText('Entfernen'));
    expect(onSave).toHaveBeenCalledWith('chat-1', null);
  });

  it('hides clear button when no chat-specific prompt', async () => {
    const { user } = render(<SystemPromptEditor {...defaultProps} />);
    await user.click(screen.getByTitle('System-Prompt'));
    // DE: "Entfernen"
    expect(screen.queryByText('Entfernen')).not.toBeInTheDocument();
  });

  it('closes panel after save', async () => {
    const { user } = render(<SystemPromptEditor {...defaultProps} />);
    await user.click(screen.getByTitle('System-Prompt'));
    expect(screen.getByRole('textbox')).toBeInTheDocument();
    await user.click(screen.getByText('Speichern'));
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });
});
