import { describe, it, expect, vi } from 'vitest';

// Mock external dependencies before import
vi.mock('pdf-parse', () => ({
  PDFParse: class {
    getText = vi.fn(async () => ({
      text: 'Parsed PDF content',
      total: 3,
    }));
    constructor() {}
  },
}));

vi.mock('mammoth', () => ({
  default: {
    extractRawText: vi.fn(async ({ buffer }: { buffer: Buffer }) => ({
      value: 'Extracted DOCX text',
    })),
  },
}));

import { parseDocument } from '../documentParser';

describe('documentParser', () => {
  const toDataUrl = (mime: string, content: string) =>
    `data:${mime};base64,${Buffer.from(content).toString('base64')}`;

  describe('PDF parsing', () => {
    it('parses PDF by mime type', async () => {
      const dataUrl = toDataUrl('application/pdf', 'fake-pdf');
      const result = await parseDocument(dataUrl, 'application/pdf', 'doc.pdf');
      expect(result.text).toBe('Parsed PDF content');
      expect(result.pageCount).toBe(3);
      expect(result.wordCount).toBe(3); // "Parsed PDF content" = 3 words
    });

    it('parses PDF by file extension', async () => {
      const dataUrl = toDataUrl('application/octet-stream', 'fake-pdf');
      const result = await parseDocument(dataUrl, 'application/octet-stream', 'report.pdf');
      expect(result.text).toBe('Parsed PDF content');
    });
  });

  describe('DOCX parsing', () => {
    it('parses DOCX by mime type', async () => {
      const mime = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
      const dataUrl = toDataUrl(mime, 'fake-docx');
      const result = await parseDocument(dataUrl, mime, 'doc.docx');
      expect(result.text).toBe('Extracted DOCX text');
      expect(result.wordCount).toBe(3);
      expect(result.pageCount).toBeUndefined();
    });

    it('parses legacy .doc by extension', async () => {
      const dataUrl = toDataUrl('application/msword', 'fake-doc');
      const result = await parseDocument(dataUrl, 'application/msword', 'old.doc');
      expect(result.text).toBe('Extracted DOCX text');
    });
  });

  describe('Text parsing', () => {
    it('parses plain text', async () => {
      const text = 'Hello world from a text file';
      const dataUrl = toDataUrl('text/plain', text);
      const result = await parseDocument(dataUrl, 'text/plain', 'note.txt');
      expect(result.text).toBe(text);
      expect(result.wordCount).toBe(6);
    });

    it('parses markdown', async () => {
      const md = '# Title\n\nSome content';
      const dataUrl = toDataUrl('text/markdown', md);
      const result = await parseDocument(dataUrl, 'text/markdown', 'readme.md');
      expect(result.text).toBe(md);
    });

    it('parses JSON by mime type', async () => {
      const json = '{"key": "value"}';
      const dataUrl = toDataUrl('application/json', json);
      const result = await parseDocument(dataUrl, 'application/json', 'data.json');
      expect(result.text).toBe(json);
    });

    it('parses text file by extension fallback', async () => {
      const text = 'log entry';
      const dataUrl = toDataUrl('application/octet-stream', text);
      const result = await parseDocument(dataUrl, 'application/octet-stream', 'app.log');
      expect(result.text).toBe(text);
    });
  });

  describe('Unsupported types', () => {
    it('throws for unsupported mime type and extension', async () => {
      const dataUrl = toDataUrl('image/png', 'fake-image');
      await expect(
        parseDocument(dataUrl, 'image/png', 'photo.png')
      ).rejects.toThrow('Unsupported document type');
    });
  });

  describe('Word counting', () => {
    it('counts words correctly with multiple spaces', async () => {
      const text = '  hello   world  ';
      const dataUrl = toDataUrl('text/plain', text);
      const result = await parseDocument(dataUrl, 'text/plain', 'test.txt');
      expect(result.wordCount).toBe(2);
    });

    it('returns 0 words for empty document', async () => {
      const dataUrl = toDataUrl('text/plain', '   ');
      const result = await parseDocument(dataUrl, 'text/plain', 'empty.txt');
      expect(result.wordCount).toBe(0);
    });
  });
});
