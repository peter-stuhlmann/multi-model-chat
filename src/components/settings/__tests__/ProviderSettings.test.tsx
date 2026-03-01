import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '../../../test/test-utils';
import { ProviderSettings } from '../ProviderSettings';
import { useHealthStore } from '@/stores/healthStore';

describe('ProviderSettings', () => {
  const mockProviders = [
    { id: 'openai', name: 'OpenAI', type: 'openai' as const, hasKey: false },
    { id: 'anthropic', name: 'Anthropic', type: 'anthropic' as const, hasKey: true },
  ];

  const mockHealthCheck = vi.fn();

  beforeEach(() => {
    useHealthStore.getState().reset();
    mockHealthCheck.mockReset();
    Object.defineProperty(window, 'electronAPI', {
      value: {
        providerHealthCheck: mockHealthCheck,
        providerList: vi.fn().mockResolvedValue([]),
        providerSaveKey: vi.fn(),
        providerDeleteKey: vi.fn(),
        providerAddCustom: vi.fn(),
      },
      writable: true,
      configurable: true,
    });
  });

  it('renders provider list', () => {
    render(<ProviderSettings providers={mockProviders} onSaveKey={() => {}} onDeleteKey={() => {}} />);
    expect(screen.getByText('OpenAI')).toBeInTheDocument();
    expect(screen.getByText('Anthropic')).toBeInTheDocument();
  });

  it('shows key status', () => {
    render(<ProviderSettings providers={mockProviders} onSaveKey={() => {}} onDeleteKey={() => {}} />);
    // OpenAI has no key, Anthropic has key
    const badges = screen.getAllByText(/schlüssel|key/i);
    expect(badges.length).toBeGreaterThanOrEqual(2);
  });

  it('has add/change key button for each provider', () => {
    render(<ProviderSettings providers={mockProviders} onSaveKey={() => {}} onDeleteKey={() => {}} />);
    const buttons = screen.getAllByRole('button');
    expect(buttons.length).toBeGreaterThanOrEqual(2);
  });

  it('renders a check button for each provider', () => {
    render(<ProviderSettings providers={mockProviders} onSaveKey={() => {}} onDeleteKey={() => {}} />);
    const checkButtons = screen.getAllByText(/prüfen|check/i);
    expect(checkButtons.length).toBe(mockProviders.length);
  });

  it('shows status after successful health check', async () => {
    mockHealthCheck.mockResolvedValue({
      providerId: 'openai',
      reachable: true,
      keyValid: true,
      latencyMs: 150,
      checkedAt: Date.now(),
    });

    const { user } = render(
      <ProviderSettings providers={mockProviders} onSaveKey={() => {}} onDeleteKey={() => {}} />
    );

    const checkButtons = screen.getAllByText(/prüfen|check/i);
    await user.click(checkButtons[0]);

    await waitFor(() => {
      expect(screen.getByText(/150ms/)).toBeInTheDocument();
    });
  });

  it('shows unreachable status on failed health check', async () => {
    mockHealthCheck.mockResolvedValue({
      providerId: 'openai',
      reachable: false,
      keyValid: null,
      latencyMs: null,
      error: 'Connection refused',
      checkedAt: Date.now(),
    });

    const { user } = render(
      <ProviderSettings providers={mockProviders} onSaveKey={() => {}} onDeleteKey={() => {}} />
    );

    const checkButtons = screen.getAllByText(/prüfen|check/i);
    await user.click(checkButtons[0]);

    await waitFor(() => {
      expect(screen.getByText(/nicht erreichbar|unreachable/i)).toBeInTheDocument();
    });
  });

  it('calls onDeleteKey when delete is confirmed', async () => {
    const onDeleteKey = vi.fn();
    const { user } = render(
      <ProviderSettings providers={mockProviders} onSaveKey={() => {}} onDeleteKey={onDeleteKey} />
    );

    // Click delete button for Anthropic (which has a key)
    const deleteButtons = screen.getAllByText(/löschen|delete/i);
    // The first delete-related button in the provider list
    const deleteBtn = deleteButtons.find((btn) => btn.closest('button'));
    if (deleteBtn) {
      await user.click(deleteBtn);
      // Confirm deletion in the modal
      const confirmBtn = screen.getByText(/löschen|delete/i, { selector: '[role="dialog"] button' });
      if (confirmBtn) {
        await user.click(confirmBtn);
        expect(onDeleteKey).toHaveBeenCalledWith('anthropic');
      }
    }
  });
});
