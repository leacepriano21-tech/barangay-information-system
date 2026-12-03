import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const scryptAsync = promisify(scrypt);

const KEY_LENGTH = 64;
const SALT_BYTES = 16;

// Stored format: "scrypt$<salt as hex>$<derived key as hex>". Each password gets its own random salt.
export async function hashPassword(password) {
  if (typeof password !== 'string' || password.length === 0) {
    throw new TypeError('Password must be a non-empty string.');
  }
  const salt = randomBytes(SALT_BYTES);
  const key = await scryptAsync(password.normalize('NFKC'), salt, KEY_LENGTH);
  return `scrypt$${salt.toString('hex')}$${key.toString('hex')}`;
}

/** True when `password` matches a hash produced by hashPassword. Never throws on bad input. */
export async function verifyPassword(password, storedHash) {
  if (typeof password !== 'string' || typeof storedHash !== 'string') return false;

  const [scheme, saltHex, keyHex] = storedHash.split('$');
  if (scheme !== 'scrypt' || !saltHex || !keyHex) return false;

  const expected = Buffer.from(keyHex, 'hex');
  if (expected.length !== KEY_LENGTH) return false;

  const actual = await scryptAsync(password.normalize('NFKC'), Buffer.from(saltHex, 'hex'), KEY_LENGTH);
  // Constant-time comparison so response timing does not reveal how close a guess was.
  return timingSafeEqual(actual, expected);
}
