import { describe, it, expect } from 'vitest';
import { hashCredential, verifyCredential } from '../auth';

describe('Auth Manager', () => {
  it('hashes a PIN correctly', async () => {
    const hash = await hashCredential('1234');
    expect(hash).toBeDefined();
    expect(hash).not.toBe('1234');
    expect(hash.length).toBeGreaterThan(20);
  });

  it('verifies correct PIN', async () => {
    const hash = await hashCredential('1234');
    const result = await verifyCredential('1234', hash);
    expect(result).toBe(true);
  });

  it('rejects incorrect PIN', async () => {
    const hash = await hashCredential('1234');
    const result = await verifyCredential('5678', hash);
    expect(result).toBe(false);
  });

  it('hashes a password correctly', async () => {
    const hash = await hashCredential('mySecurePassword!');
    expect(hash).toBeDefined();
    const result = await verifyCredential('mySecurePassword!', hash);
    expect(result).toBe(true);
  });

  it('different inputs produce different hashes', async () => {
    const hash1 = await hashCredential('1234');
    const hash2 = await hashCredential('5678');
    expect(hash1).not.toBe(hash2);
  });
});
