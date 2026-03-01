import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '../../../test/test-utils';
import { SearchResults } from '../SearchResults';
import type { SearchResult } from '../../../hooks/useSearch';

const mockResults: SearchResult[] = [
  {
    chatId: '1',
    chatTitle: 'Test Chat',
    messageContent: 'Hello world this is a test message',
    highlight: 'Hello <mark>world</mark> this is a test',
  },
  {
    chatId: '2',
    chatTitle: 'Another Chat',
    messageContent: 'Goodbye world',
    highlight: 'Goodbye <mark>world</mark>',
  },
];

describe('SearchResults', () => {
  it('renders search results', () => {
    render(<SearchResults results={mockResults} onSelectResult={() => {}} />);
    expect(screen.getByText('Test Chat')).toBeInTheDocument();
    expect(screen.getByText('Another Chat')).toBeInTheDocument();
  });

  it('shows no results message when results is empty and query has content', () => {
    render(<SearchResults results={[]} query="test" onSelectResult={() => {}} />);
    // Text appears in both the visible area and the aria-live status region
    const matches = screen.getAllByText(/keine ergebnisse/i);
    expect(matches.length).toBeGreaterThanOrEqual(1);
  });

  it('does not render when no query and no results', () => {
    const { container } = render(<SearchResults results={[]} onSelectResult={() => {}} />);
    expect(container.firstChild).toBeNull();
  });

  it('calls onSelectResult when result is clicked', async () => {
    const onSelectResult = vi.fn();
    const { user } = render(<SearchResults results={mockResults} onSelectResult={onSelectResult} />);
    await user.click(screen.getByText('Test Chat'));
    expect(onSelectResult).toHaveBeenCalledWith('1', undefined);
  });

  it('has aria-live region for result count', () => {
    render(<SearchResults results={mockResults} query="world" onSelectResult={() => {}} />);
    const liveRegion = screen.getByRole('status');
    expect(liveRegion).toHaveAttribute('aria-live', 'polite');
  });

  it('renders results as a list', () => {
    render(<SearchResults results={mockResults} onSelectResult={() => {}} />);
    expect(screen.getByRole('list')).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
  });

  it('displays message snippet', () => {
    render(<SearchResults results={mockResults} onSelectResult={() => {}} />);
    expect(screen.getByText(/Hello/)).toBeInTheDocument();
  });
});
