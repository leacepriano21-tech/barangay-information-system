// Stateless sessions: the cookie holds the user's id, name and role, plus an HMAC signature
// that only the server can produce. Changing any byte of the cookie invalidates it.
import { createHmac, timingSafeEqual } from 'node:crypto';

export const SESSION_COOKIE = 'bis_session';
export const SESSION_MAX_AGE = 8 * 60 * 60; // seconds: one working day

// DEVELOPMENT FALLBACK ONLY, so the demo runs without setup.
// Set SESSION_SECRET (see .env.example) anywhere the app is reachable by other people.
const DEV_FALLBACK_SECRET = 'dev-only-insecure-secret-set-SESSION_SECRET-in-env';

export function getSessionSecret() {
  return process.env.SESSION_SECRET || DEV_FALLBACK_SECRET;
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
