import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { safeRedirectPath } from '../lib/http.js';
import { SESSION_MAX_AGE, signSession, verifySession } from '../lib/session.js';

const SECRET = 'test-secret-with-enough-length-1234567890';
const USER = { id: 'U-001', username: 'admin', name: 'Demo Admin', role: 'admin' };
const NOW = Date.UTC(2026, 11, 3, 1, 0, 0);

describe('session tokens', () => {
  it('round-trips the user', () => {
    const token = signSession(USER, SECRET, NOW);
    assert.deepEqual(verifySession(token, SECRET, NOW), USER);
  });

  it('rejects a token whose payload was changed', () => {
    const token = signSession(USER, SECRET, NOW);
    const [payload, signature] = token.split('.');
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    const forged = Buffer.from(JSON.stringify({ ...data, role: 'admin', sub: 'U-999' })).toString(
      'base64url',
    );
    assert.equal(verifySession(`${forged}.${signature}`, SECRET, NOW), null);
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

describe('safeRedirectPath', () => {
  it('keeps same-site paths', () => {
    assert.equal(safeRedirectPath('/residents?purok=Purok+1'), '/residents?purok=Purok+1');
  });

  it('falls back to "/" for external or missing targets', () => {
    assert.equal(safeRedirectPath('https://example.com'), '/');
    assert.equal(safeRedirectPath('//example.com'), '/');
    assert.equal(safeRedirectPath('/\\example.com'), '/');
    assert.equal(safeRedirectPath(undefined), '/');
  });
});
