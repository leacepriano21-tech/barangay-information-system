import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { safeRedirectPath } from '../lib/http.js';
import {
  SESSION_MAX_AGE,
  getSessionSecret,
  sessionSecretProblem,
  signSession,
  verifySession,
} from '../lib/session.js';

const SECRET = 'test-secret-with-enough-length-1234567890';
const USER = { id: 'U-001', username: 'admin', name: 'Demo Admin', role: 'admin' };
const STAFF = { id: 'U-002', username: 'staff', name: 'Demo Staff', role: 'staff' };
const NOW = Date.UTC(2026, 11, 3, 1, 0, 0);

// Values that were published in this repository at some point.
const OLD_PLACEHOLDER = 'replace-this-with-a-long-random-string';
const OLD_FALLBACK = 'dev-only-insecure-secret-set-SESSION_SECRET-in-env';

/** Rewrites the payload of a token but keeps its original signature. */
function tamper(token, changes) {
  const [payload, signature] = token.split('.');
  const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
  const forged = Buffer.from(JSON.stringify({ ...data, ...changes })).toString('base64url');
  return `${forged}.${signature}`;
}

describe('session tokens', () => {
  it('round-trips the user', () => {
    const token = signSession(USER, SECRET, NOW);
    assert.deepEqual(verifySession(token, SECRET, NOW), USER);
  });

  it('rejects a token whose payload was changed', () => {
    const token = signSession(USER, SECRET, NOW);
    assert.equal(verifySession(tamper(token, { sub: 'U-999' }), SECRET, NOW), null);
  });

  it('rejects a staff token that was edited to claim the admin role', () => {
    const token = signSession(STAFF, SECRET, NOW);
    assert.equal(verifySession(token, SECRET, NOW).role, 'staff');
    assert.equal(verifySession(tamper(token, { role: 'admin' }), SECRET, NOW), null);
    // Moving the expiry forward is just as invalid.
    assert.equal(verifySession(tamper(token, { exp: 9_999_999_999 }), SECRET, NOW), null);
  });

  it('rejects a token signed with another secret', () => {
    const token = signSession(USER, 'some-other-secret', NOW);
    assert.equal(verifySession(token, SECRET, NOW), null);
  });

  it('expires after SESSION_MAX_AGE', () => {
    const token = signSession(USER, SECRET, NOW);
    assert.ok(verifySession(token, SECRET, NOW + (SESSION_MAX_AGE - 1) * 1000));
    assert.equal(verifySession(token, SECRET, NOW + SESSION_MAX_AGE * 1000), null);
  });

  it('rejects malformed tokens', () => {
    for (const token of [undefined, '', 'abc', 'a.b.c', '.sig', 'payload.']) {
      assert.equal(verifySession(token, SECRET, NOW), null);
    }
  });
});

describe('getSessionSecret', () => {
  it('returns a good secret as it is', () => {
    assert.equal(getSessionSecret({ NODE_ENV: 'production', SESSION_SECRET: SECRET }), SECRET);
    assert.equal(getSessionSecret({ NODE_ENV: 'development', SESSION_SECRET: SECRET }), SECRET);
  });

  it('refuses a missing, short or published secret in production', () => {
    for (const secret of [undefined, '', 'too-short', OLD_PLACEHOLDER, OLD_FALLBACK]) {
      assert.throws(
        () => getSessionSecret({ NODE_ENV: 'production', SESSION_SECRET: secret }),
        /SESSION_SECRET/,
        `should refuse ${JSON.stringify(secret)}`,
      );
    }
  });

  it('treats an unset or unknown NODE_ENV as production', () => {
    assert.throws(() => getSessionSecret({}), /not set/);
    assert.throws(() => getSessionSecret({ NODE_ENV: 'staging', SESSION_SECRET: OLD_PLACEHOLDER }), /published/);
  });

  it('uses one random secret per process in development, never a published value', (t) => {
    const warn = t.mock.method(console, 'warn', () => {});
    const unset = getSessionSecret({ NODE_ENV: 'development' });
    const placeholder = getSessionSecret({ NODE_ENV: 'development', SESSION_SECRET: OLD_PLACEHOLDER });

    assert.match(unset, /^[0-9a-f]{64}$/);
    assert.equal(placeholder, unset, 'the same secret for the whole process');
    assert.equal(sessionSecretProblem(unset), null);
    assert.equal(warn.mock.callCount(), 1, 'warns once');
    assert.match(warn.mock.calls[0].arguments[0], /random secret/);
  });

  it('a cookie signed with the old placeholder is not accepted', (t) => {
    t.mock.method(console, 'warn', () => {});
    const forged = signSession(USER, OLD_PLACEHOLDER, NOW);
    const secret = getSessionSecret({ NODE_ENV: 'development', SESSION_SECRET: OLD_PLACEHOLDER });
    assert.equal(verifySession(forged, secret, NOW), null);
  });
});

describe('safeRedirectPath', () => {
  const BASE = 'https://bis.example';

  it('keeps same-site paths', () => {
    assert.equal(safeRedirectPath('/residents?purok=Purok+1'), '/residents?purok=Purok+1');
    assert.equal(safeRedirectPath('/residents/R-0001/edit'), '/residents/R-0001/edit');
    assert.equal(safeRedirectPath('/certificates#recent-title'), '/certificates#recent-title');
  });

  it('falls back to "/" for external or missing targets', () => {
    assert.equal(safeRedirectPath('https://example.com'), '/');
    assert.equal(safeRedirectPath('//example.com'), '/');
    assert.equal(safeRedirectPath('/\\example.com'), '/');
    assert.equal(safeRedirectPath('javascript:alert(1)'), '/');
    assert.equal(safeRedirectPath('residents'), '/');
    assert.equal(safeRedirectPath(undefined), '/');
    assert.equal(safeRedirectPath(['/residents']), '/');
  });

  it('refuses tabs, newlines and other control characters, which browsers strip from URLs', () => {
    for (const value of [
      '/\t/evil.example',
      '/\n/evil.example',
      '/\r\n/evil.example',
      '/\t\t/evil.example',
      '/residents\u0000',
      '/\u0085/evil.example',
    ]) {
      assert.equal(safeRedirectPath(value), '/', JSON.stringify(value));
    }
  });

  it('refuses backslashes anywhere, which browsers read as "/"', () => {
    for (const value of ['/\\evil.example', '/\\\\evil.example', '/\t\\evil.example', '/residents\\..\\..\\x']) {
      assert.equal(safeRedirectPath(value), '/', JSON.stringify(value));
    }
  });

  it('refuses paths that resolve to "//host"', () => {
    assert.equal(safeRedirectPath('/..//evil.example'), '/');
    assert.equal(safeRedirectPath('/.//evil.example'), '/');
    assert.equal(safeRedirectPath('/residents/../..//evil.example'), '/');
  });

  it('keeps percent-encoded variants on this site', () => {
    // ?next=%2F%09%2Fevil.example arrives decoded as "/\t/evil.example" (refused above); encoded once
    // more, the browser keeps %09, %2F and %5C as literal path text and never leaves the site.
    for (const value of ['/%09/evil.example', '/%2F%2Fevil.example', '/%5C%5Cevil.example', '/%0a/evil.example']) {
      const result = safeRedirectPath(value);
      assert.ok(result.startsWith('/') && !result.startsWith('//'), `${value} → ${result}`);
      assert.equal(new URL(result, BASE).origin, BASE, `${value} → ${result}`);
    }
  });
});
