// Stateless sessions: the cookie holds the user's id, name and role, plus an HMAC signature
// that only the server can produce. Changing any byte of the cookie invalidates it.
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

export const SESSION_COOKIE = 'bis_session';
export const SESSION_MAX_AGE = 8 * 60 * 60; // seconds: one working day

export const MIN_SECRET_LENGTH = 32;

// Values published in this repository (the old .env.example placeholder and the old built-in
// development fallback). Anyone can sign a cookie with them, so they are never accepted.
const PUBLISHED_SECRETS = new Set([
  'replace-this-with-a-long-random-string',
  'dev-only-insecure-secret-set-SESSION_SECRET-in-env',
]);

// Kept on globalThis because Next.js bundles proxy.js and the app separately: every copy of this
// module in the process must sign and verify with the same development secret.
const DEV_SECRET_KEY = Symbol.for('barangay-information-system.dev-session-secret');

/** Why `secret` must not sign sessions, or null when it is fine. */
export function sessionSecretProblem(secret) {
  if (!secret) return 'SESSION_SECRET is not set.';
  if (PUBLISHED_SECRETS.has(secret)) return 'SESSION_SECRET is an example value published in this repository.';
  if (secret.length < MIN_SECRET_LENGTH) {
    return `SESSION_SECRET is shorter than ${MIN_SECRET_LENGTH} characters.`;
  }
  return null;
}

/**
 * The secret that signs session cookies. It is checked when a request needs it, never at build time.
 * - Production (anything but NODE_ENV=development or test) refuses a missing, short or published
 *   secret: every request fails with an error until SESSION_SECRET is fixed.
 * - Development keeps working, but signs with a random secret made for this server process instead,
 *   so a value published in this repository can never sign a session.
 */
export function getSessionSecret(env = process.env) {
  const secret = env.SESSION_SECRET;
  const problem = sessionSecretProblem(secret);
  if (!problem) return secret;

  if (env.NODE_ENV !== 'development' && env.NODE_ENV !== 'test') {
    throw new Error(
      `${problem} Set it to a random string of at least ${MIN_SECRET_LENGTH} characters (see .env.example).`,
    );
  }
  if (!globalThis[DEV_SECRET_KEY]) {
    globalThis[DEV_SECRET_KEY] = randomBytes(32).toString('hex');
    console.warn(
      `[session] ${problem} Using a random secret for this development server instead; everyone is signed out when it restarts.`,
    );
  }
  return globalThis[DEV_SECRET_KEY];
}

function signature(data, secret) {
  return createHmac('sha256', secret).update(data).digest('base64url');
}

/** Creates a signed token "<payload>.<signature>" for the given user. */
export function signSession(user, secret, now = Date.now()) {
  const payload = {
    sub: user.id,
    username: user.username,
    name: user.name,
    role: user.role,
    exp: Math.floor(now / 1000) + SESSION_MAX_AGE,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  return `${encoded}.${signature(encoded, secret)}`;
}

/** Returns { id, username, name, role } for a valid, unexpired token, otherwise null. */
export function verifySession(token, secret, now = Date.now()) {
  if (typeof token !== 'string') return null;

  const parts = token.split('.');
  if (parts.length !== 2 || !parts[0] || !parts[1]) return null;
  const [encoded, received] = parts;

  const expected = Buffer.from(signature(encoded, secret));
  const actual = Buffer.from(received);
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;

  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (!Number.isFinite(payload.exp) || payload.exp * 1000 <= now) return null;
    return { id: payload.sub, username: payload.username, name: payload.name, role: payload.role };
  } catch {
    return null;
  }
}
