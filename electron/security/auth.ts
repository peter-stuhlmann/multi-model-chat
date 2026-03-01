import bcrypt from 'bcryptjs';

const SALT_ROUNDS = 12;

export async function hashCredential(credential: string): Promise<string> {
  return bcrypt.hash(credential, SALT_ROUNDS);
}

export async function verifyCredential(
  credential: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(credential, hash);
}
