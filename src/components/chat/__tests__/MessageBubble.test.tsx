import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '../../../test/test-utils';
import { MessageBubble } from '../MessageBubble';

vi.mock('react-markdown', () => ({
  default: ({ children }: { children: string }) => <div>{children}</div>,
}));

vi.mock('remark-gfm', () => ({
  default: () => {},
}));

vi.mock('rehype-highlight', () => ({
  default: () => {},
}));

describe('MessageBubble', () => {
  it('renders user message', () => {
    render(<MessageBubble role="user" content="Hello world" />);
    expect(screen.getByText('Hello world')).toBeInTheDocument();
  });

  it('renders assistant message', () => {
    render(<MessageBubble role="assistant" content="Hi there!" />);
    expect(screen.getByText('Hi there!')).toBeInTheDocument();
  });

  it('renders markdown content', () => {
    render(<MessageBubble role="assistant" content="**bold text**" />);
    expect(screen.getByText('**bold text**')).toBeInTheDocument();
  });

  it('shows token info when provided', () => {
    render(<MessageBubble role="assistant" content="test" tokensInput={10} tokensOutput={20} />);
    expect(screen.getByText(/10/)).toBeInTheDocument();
    expect(screen.getByText(/20/)).toBeInTheDocument();
  });
});
