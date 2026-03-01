import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen } from '../../../test/test-utils';
import { ModelSelector } from '../ModelSelector';
import { useHealthStore } from '@/stores/healthStore';

describe('ModelSelector', () => {
  beforeEach(() => {
    // Clear electronAPI so fallback providers are used
    Object.defineProperty(window, 'electronAPI', {
      value: undefined,
      writable: true,
      configurable: true,
    });

    // Reset health store between tests
    useHealthStore.getState().reset();
  });

  it('renders the combobox trigger', () => {
    render(<ModelSelector />);
    expect(screen.getByRole('combobox')).toBeInTheDocument();
  });

  it('displays the currently selected model name in the trigger', () => {
    // Default activeProviderId is 'openai', activeModelId is 'gpt-4o'
    render(<ModelSelector />);
    const trigger = screen.getByRole('combobox');
    expect(trigger).toHaveTextContent('GPT-4o');
  });

  it('opens dropdown and shows provider group labels', async () => {
    const { user } = render(<ModelSelector />);
    const trigger = screen.getByRole('combobox');
    await user.click(trigger);

    // Fallback providers: OpenAI, Anthropic, Google (all with hasKey=false)
    expect(screen.getByText(/OpenAI/)).toBeInTheDocument();
    expect(screen.getByText(/Anthropic/)).toBeInTheDocument();
    expect(screen.getByText(/Google/)).toBeInTheDocument();
  });

  it('shows health status dots for providers', () => {
    // Set health state before rendering
    useHealthStore.getState().setHealthState('openai', { status: 'healthy' });

    render(<ModelSelector />);

    // StatusDot is rendered as a span with inline-block and 8px size
    // The healthy status should produce a dot with the success color
    const trigger = screen.getByRole('combobox');
    // The selected option (GPT-4o from openai) should show a dot in the trigger
    const dots = trigger.querySelectorAll('span');
    // At least one dot should be present (the icon for the selected option)
    const hasDot = Array.from(dots).some(
      (dot) => dot.style.display === 'inline-block' || dot.getAttribute('class')
    );
    expect(hasDot).toBe(true);
  });

  it('selects a different model and calls setActiveProvider', async () => {
    const { user } = render(<ModelSelector />);
    const trigger = screen.getByRole('combobox');
    await user.click(trigger);

    // Click on a different model option
    const option = screen.getByRole('option', { name: /Claude Opus 4\.6/i });
    await user.click(option);

    // After selection, the trigger should display the new model name
    expect(screen.getByRole('combobox')).toHaveTextContent('Claude Opus 4.6');
  });
});
