const CHARSET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';

export function generateMasterPassword(length = 16): string {
  const values = crypto.getRandomValues(new Uint8Array(length));
  return Array.from(values, (v) => CHARSET[v % CHARSET.length]).join('');
}

export async function hashCredential(value: string): Promise<string> {
  const data = new TextEncoder().encode(value);
  const buffer = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(buffer), (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function verifyCredential(value: string, hash: string): Promise<boolean> {
  const valueHash = await hashCredential(value);
  return valueHash === hash;
}
