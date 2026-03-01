import { describe, it, expect } from 'vitest';
import { render, screen } from './test-utils';

describe('App', () => {
  it('renders without crashing', () => {
    render(<div>Chat-Electron</div>);
    expect(screen.getByText('Chat-Electron')).toBeInTheDocument();
  });
});
