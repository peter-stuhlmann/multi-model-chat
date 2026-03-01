import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '../../../test/test-utils';
import { Sidebar } from '../Sidebar';

// Mock the i18n
vi.mock('@/i18n', () => ({
  default: { t: (key: string) => key, language: 'de' },
}));

describe('Sidebar', () => {
  it('renders the new chat button', () => {
    render(<Sidebar chats={[]} onNewChat={() => {}} onSelectChat={() => {}} onSearch={() => {}} />);
    expect(screen.getByRole('button', { name: /chat/i })).toBeInTheDocument();
  });

  it('renders search bar', () => {
    render(<Sidebar chats={[]} onNewChat={() => {}} onSelectChat={() => {}} onSearch={() => {}} />);
    expect(screen.getByRole('searchbox')).toBeInTheDocument();
  });

  it('renders chat items', () => {
    const chats = [
      { id: '1', title: 'Chat 1', updatedAt: Date.now() },
      { id: '2', title: 'Chat 2', updatedAt: Date.now() },
    ];
    render(<Sidebar chats={chats} onNewChat={() => {}} onSelectChat={() => {}} onSearch={() => {}} />);
    expect(screen.getByText('Chat 1')).toBeInTheDocument();
    expect(screen.getByText('Chat 2')).toBeInTheDocument();
  });

  it('has navigation landmark', () => {
    render(<Sidebar chats={[]} onNewChat={() => {}} onSelectChat={() => {}} onSearch={() => {}} />);
    expect(screen.getByRole('navigation')).toBeInTheDocument();
  });
});
