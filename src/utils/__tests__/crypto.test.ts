import { describe, it, expect } from 'vitest';
import { generateMasterPassword, hashCredential, verifyCredential } from '../crypto';

describe('generateMasterPassword', () => {
  it('generates a 16-character string by default', () => {
    const pw = generateMasterPassword();
    expect(pw).toHaveLength(16);
  });

  it('generates a string of specified length', () => {
    const pw = generateMasterPassword(8);
    expect(pw).toHaveLength(8);
  });

  it('only contains alphanumeric characters', () => {
    const pw = generateMasterPassword(100);
    expect(pw).toMatch(/^[A-Za-z0-9]+$/);
  });

  it('generates different passwords each time', () => {
    const passwords = new Set(Array.from({ length: 10 }, () => generateMasterPassword()));
    expect(passwords.size).toBeGreaterThan(1);
  });
});

describe('hashCredential', () => {
  it('returns a 64-character hex string (SHA-256)', async () => {
    const hash = await hashCredential('test');
    expect(hash).toHaveLength(64);
    expect(hash).toMatch(/^[0-9a-f]+$/);
  });

  it('produces consistent hashes for the same input', async () => {
    const hash1 = await hashCredential('hello');
    const hash2 = await hashCredential('hello');
    expect(hash1).toBe(hash2);
  });

  it('produces different hashes for different inputs', async () => {
    const hash1 = await hashCredential('password1');
    const hash2 = await hashCredential('password2');
    expect(hash1).not.toBe(hash2);
  });
});

describe('verifyCredential', () => {
  it('returns true when value matches hash', async () => {
    const hash = await hashCredential('myPin1234');
    const result = await verifyCredential('myPin1234', hash);
    expect(result).toBe(true);
  });

  it('returns false when value does not match hash', async () => {
    const hash = await hashCredential('correct');
    const result = await verifyCredential('wrong', hash);
    expect(result).toBe(false);
  });

  it('works with empty string', async () => {
    const hash = await hashCredential('');
    const result = await verifyCredential('', hash);
    expect(result).toBe(true);
  });
});
