import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '../../../test/test-utils';
import { AttachButton } from '../AttachButton';

describe('AttachButton', () => {
  it('renders paperclip button', () => {
    render(<AttachButton onAttach={() => {}} />);
    expect(screen.getByRole('button')).toBeInTheDocument();
  });

  it('has accessible label', () => {
    render(<AttachButton onAttach={() => {}} />);
    expect(screen.getByRole('button')).toHaveAttribute('aria-label');
  });

  it('contains hidden file input', () => {
    render(<AttachButton onAttach={() => {}} />);
    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    expect(fileInput).toBeInTheDocument();
    expect(fileInput).toHaveAttribute('aria-hidden', 'true');
    expect(fileInput.tabIndex).toBe(-1);
  });

  it('accepts images and documents', () => {
    render(<AttachButton onAttach={() => {}} />);
    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    expect(fileInput.accept).toContain('image/*');
    expect(fileInput.accept).toContain('.pdf');
    expect(fileInput.accept).toContain('.txt');
  });

  it('allows multiple file selection', () => {
    render(<AttachButton onAttach={() => {}} />);
    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    expect(fileInput.multiple).toBe(true);
  });

  it('is disabled when disabled prop is true', () => {
    render(<AttachButton onAttach={() => {}} disabled />);
    expect(screen.getByRole('button')).toBeDisabled();
  });

  it('calls onAttach when files are selected', async () => {
    const onAttach = vi.fn();
    render(<AttachButton onAttach={onAttach} />);
    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;

    const file = new File(['hello'], 'test.txt', { type: 'text/plain' });
    Object.defineProperty(fileInput, 'files', {
      value: [file],
      configurable: true,
    });
    fileInput.dispatchEvent(new Event('change', { bubbles: true }));

    expect(onAttach).toHaveBeenCalledWith([file]);
  });
});
