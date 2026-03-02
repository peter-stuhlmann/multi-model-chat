/**
 * Document text extraction service.
 * Supports PDF, DOCX, and plain text formats.
 */

import { PDFParse } from 'pdf-parse';
import mammoth from 'mammoth';

export interface ParsedDocument {
  text: string;
  pageCount?: number;
  wordCount: number;
}

const TEXT_MIME_TYPES = new Set([
  'text/plain',
  'text/markdown',
  'text/csv',
  'text/xml',
  'application/json',
  'application/xml',
]);

/**
 * Extract text content from a base64-encoded document.
 * @param dataUrl - The base64 data URL (e.g. "data:application/pdf;base64,...")
 * @param mimeType - The MIME type of the document
 * @param filename - The original filename (used as fallback for type detection)
 */
export async function parseDocument(
  dataUrl: string,
  mimeType: string,
  filename: string
): Promise<ParsedDocument> {
  // Strip the data URL prefix to get raw base64
  const base64 = dataUrl.replace(/^data:[^;]+;base64,/, '');
  const buffer = Buffer.from(base64, 'base64');

  if (mimeType === 'application/pdf' || filename.endsWith('.pdf')) {
    return parsePdf(buffer);
  }

  if (
    mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    filename.endsWith('.docx')
  ) {
    return parseDocx(buffer);
  }

  if (
    mimeType === 'application/msword' ||
    filename.endsWith('.doc')
  ) {
    // .doc (legacy) — try mammoth, it may partially work
    return parseDocx(buffer);
  }

  if (TEXT_MIME_TYPES.has(mimeType) || isTextFile(filename)) {
    return parseText(buffer);
  }

  throw new Error(`Unsupported document type: ${mimeType} (${filename})`);
}

async function parsePdf(buffer: Buffer): Promise<ParsedDocument> {
  const parser = new PDFParse({ data: buffer });
  const result = await parser.getText();
  const text = result.text.trim();
  return {
    text,
    pageCount: result.total,
    wordCount: countWords(text),
  };
}

async function parseDocx(buffer: Buffer): Promise<ParsedDocument> {
  const result = await mammoth.extractRawText({ buffer });
  const text = result.value.trim();
  return {
    text,
    wordCount: countWords(text),
  };
}

function parseText(buffer: Buffer): ParsedDocument {
  const text = buffer.toString('utf-8').trim();
  return {
    text,
    wordCount: countWords(text),
  };
}

function isTextFile(filename: string): boolean {
  const ext = filename.split('.').pop()?.toLowerCase();
  return ['txt', 'md', 'csv', 'json', 'xml', 'yaml', 'yml', 'log', 'ini', 'cfg', 'toml'].includes(ext || '');
}

function countWords(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}
