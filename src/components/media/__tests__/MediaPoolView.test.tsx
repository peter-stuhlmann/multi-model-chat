import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen } from '../../../test/test-utils';
import { MediaPoolView } from '../MediaPoolView';
import { useChatStore } from '@/stores/chatStore';

// Mock ResizeObserver for jsdom
globalThis.ResizeObserver = vi.fn().mockImplementation(() => ({
  observe: vi.fn(),
  unobserve: vi.fn(),
  disconnect: vi.fn(),
}));

describe('MediaPoolView', () => {
  beforeEach(() => {
    useChatStore.getState().reset();
  });

  it('shows empty state when no generated media', () => {
    render(<MediaPoolView />);
    // Default locale is German: "Keine Medien vorhanden"
    expect(screen.getByText(/Keine Medien/i)).toBeInTheDocument();
  });

  it('shows filter chips', () => {
    render(<MediaPoolView />);
    expect(screen.getByText(/Alle/i)).toBeInTheDocument();
    expect(screen.getByText(/Bilder/i)).toBeInTheDocument();
    expect(screen.getByText(/Audio/i)).toBeInTheDocument();
  });

  it('displays generated image attachments', () => {
    useChatStore.setState({
      messages: [{
        id: 'msg-1',
        chatId: 'chat-1',
        role: 'assistant',
        content: '',
        tokensInput: 0,
        tokensOutput: 0,
        cost: 0,
        createdAt: Date.now(),
        attachments: [{
          id: 'att-1',
          filename: 'image.png',
          mimeType: 'image/png',
          size: 1000,
          dataUrl: 'data:image/png;base64,test',
          generated: true,
        }],
      }],
    });
    render(<MediaPoolView />);
    expect(screen.queryByText(/Keine Medien/i)).not.toBeInTheDocument();
  });

  it('does not show non-generated attachments', () => {
    useChatStore.setState({
      messages: [{
        id: 'msg-1',
        chatId: 'chat-1',
        role: 'user',
        content: 'hello',
        tokensInput: 0,
        tokensOutput: 0,
        cost: 0,
        createdAt: Date.now(),
        attachments: [{
          id: 'att-1',
          filename: 'photo.jpg',
          mimeType: 'image/jpeg',
          size: 500,
          dataUrl: 'data:image/jpeg;base64,test',
        }],
      }],
    });
    render(<MediaPoolView />);
    expect(screen.getByText(/Keine Medien/i)).toBeInTheDocument();
  });
});
