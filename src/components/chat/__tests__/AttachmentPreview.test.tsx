import { describe, it, expect, vi, beforeAll, afterAll } from 'vitest';
import { render, screen, fireEvent } from '../../../test/test-utils';
import { AttachmentPreview } from '../AttachmentPreview';

const originalCreateObjectURL = globalThis.URL.createObjectURL;
const originalRevokeObjectURL = globalThis.URL.revokeObjectURL;

beforeAll(() => {
  globalThis.URL.createObjectURL = vi.fn(() => 'blob:mock-url');
  globalThis.URL.revokeObjectURL = vi.fn();
});

afterAll(() => {
  globalThis.URL.createObjectURL = originalCreateObjectURL;
  globalThis.URL.revokeObjectURL = originalRevokeObjectURL;
});

function createMockFile(name: string, size: number, type: string): File {
  const file = new File(['x'.repeat(size)], name, { type });
  Object.defineProperty(file, 'size', { value: size, configurable: true });
  return file;
}

describe('AttachmentPreview', () => {
  it('renders nothing when no files are provided', () => {
    const { container } = render(<AttachmentPreview files={[]} onRemove={() => {}} />);
    expect(container.firstChild).toBeNull();
  });

  it('renders file names', () => {
    const files = [
      createMockFile('document.pdf', 1024, 'application/pdf'),
      createMockFile('notes.txt', 512, 'text/plain'),
    ];
    render(<AttachmentPreview files={files} onRemove={() => {}} />);
    expect(screen.getByText('document.pdf')).toBeInTheDocument();
    expect(screen.getByText('notes.txt')).toBeInTheDocument();
  });

  it('renders file sizes', () => {
    const files = [createMockFile('doc.pdf', 2048, 'application/pdf')];
    render(<AttachmentPreview files={files} onRemove={() => {}} />);
    expect(screen.getByText('2.0 KB')).toBeInTheDocument();
  });

  it('renders remove button for each file', () => {
    const files = [
      createMockFile('a.pdf', 100, 'application/pdf'),
      createMockFile('b.txt', 200, 'text/plain'),
    ];
    render(<AttachmentPreview files={files} onRemove={() => {}} />);
    const removeButtons = screen.getAllByRole('button', { name: /a\.pdf|b\.txt/i });
    expect(removeButtons).toHaveLength(2);
  });

  it('calls onRemove with correct index when remove button is clicked', async () => {
    const onRemove = vi.fn();
    const files = [
      createMockFile('a.pdf', 100, 'application/pdf'),
      createMockFile('b.txt', 200, 'text/plain'),
    ];
    const { user } = render(<AttachmentPreview files={files} onRemove={onRemove} />);
    const removeButtons = screen.getAllByRole('button', { name: /b\.txt/i });
    await user.click(removeButtons[0]);
    expect(onRemove).toHaveBeenCalledWith(1);
  });

  it('shows image thumbnail for image files', () => {
    const imageFile = createMockFile('photo.png', 5000, 'image/png');
    render(<AttachmentPreview files={[imageFile]} onRemove={() => {}} />);
    const img = screen.getByRole('img', { hidden: true });
    expect(img).toBeInTheDocument();
    // Simulate image load to reveal thumbnail and hide skeleton
    fireEvent.load(img);
    expect(img).toBeVisible();
  });

  it('shows file icon for non-image files', () => {
    const docFile = createMockFile('report.pdf', 5000, 'application/pdf');
    render(<AttachmentPreview files={[docFile]} onRemove={() => {}} />);
    expect(screen.getByTestId('file-icon')).toBeInTheDocument();
  });

  it('has scrollable container role', () => {
    const files = [createMockFile('a.pdf', 100, 'application/pdf')];
    render(<AttachmentPreview files={files} onRemove={() => {}} />);
    expect(screen.getByRole('list')).toBeInTheDocument();
  });
});
