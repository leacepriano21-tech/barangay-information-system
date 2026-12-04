import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ROLES } from '../lib/constants.js';
import { accessError, isSameOrigin, rejectCrossSiteRequest } from '../lib/http.js';
import { signSession, verifySession } from '../lib/session.js';

const SECRET = 'test-secret-with-enough-length-1234567890';
const STAFF = { id: 'U-002', username: 'staff', name: 'Demo Staff', role: 'staff' };
const ADMIN = { id: 'U-001', username: 'admin', name: 'Demo Admin', role: 'admin' };

/** A request as the route handler sees it; only the headers matter here. */
function request(headers) {
  return { headers: new Headers(headers) };
}

const SAME_ORIGIN = { host: 'bis.example', origin: 'https://bis.example', 'content-type': 'application/json' };

describe('accessError (who may call an API route)', () => {
  it('answers 401 when nobody is signed in', async () => {
    const response = accessError(null);
    assert.equal(response.status, 401);
    assert.deepEqual(await response.json(), { error: 'You need to sign in first.' });
  });

  it('answers 403 when a staff member calls an admin-only route', async () => {
    // The same path DELETE /api/residents/:id takes for a real staff session cookie.
    const staff = verifySession(signSession(STAFF, SECRET), SECRET);
    const response = accessError(staff, ROLES.ADMIN);
    assert.equal(response.status, 403);
    assert.deepEqual(await response.json(), { error: 'Your account is not allowed to do this.' });
  });

  it('lets staff use routes that need no role, and admins use admin routes', () => {
    assert.equal(accessError(STAFF), null);
    assert.equal(accessError(ADMIN, ROLES.ADMIN), null);
  });
});

describe('rejectCrossSiteRequest (CSRF)', () => {
  it('allows a JSON request from this site', () => {
    assert.equal(rejectCrossSiteRequest(request(SAME_ORIGIN)), null);
    assert.equal(
      rejectCrossSiteRequest(request({ ...SAME_ORIGIN, 'content-type': 'application/json; charset=utf-8' })),
      null,
    );
  });

  it('refuses another origin, including a sibling subdomain or another port', () => {
    for (const origin of ['https://evil.example', 'https://evil.bis.example', 'https://bis.example:8443', 'null']) {
      const response = rejectCrossSiteRequest(request({ ...SAME_ORIGIN, origin }));
      assert.equal(response?.status, 403, origin);
    }
  });

  it('refuses a body that is not JSON (what an HTML form can send)', () => {
    for (const type of ['text/plain', 'application/x-www-form-urlencoded', 'multipart/form-data; boundary=x', '']) {
      const response = rejectCrossSiteRequest(request({ ...SAME_ORIGIN, 'content-type': type }));
      assert.equal(response?.status, 415, type);
    }
  });

  it('does not require a body for DELETE and sign-out', () => {
    const { host, origin } = SAME_ORIGIN;
    assert.equal(rejectCrossSiteRequest(request({ host, origin }), { hasBody: false }), null);
    assert.equal(
      rejectCrossSiteRequest(request({ host, origin: 'https://evil.example' }), { hasBody: false })?.status,
      403,
    );
  });

  it('compares against the host a reverse proxy forwarded', () => {
    const headers = { host: '127.0.0.1:3000', 'x-forwarded-host': 'bis.example', origin: 'https://bis.example' };
    assert.equal(isSameOrigin(new Headers(headers)), true);
    assert.equal(isSameOrigin(new Headers({ ...headers, origin: 'http://127.0.0.1:3000' })), false);
  });

  it('falls back to Sec-Fetch-Site, and allows clients that are not browsers', () => {
    assert.equal(isSameOrigin(new Headers({ host: 'bis.example', 'sec-fetch-site': 'same-origin' })), true);
    assert.equal(isSameOrigin(new Headers({ host: 'bis.example', 'sec-fetch-site': 'same-site' })), false);
    assert.equal(isSameOrigin(new Headers({ host: 'bis.example', 'sec-fetch-site': 'cross-site' })), false);
    assert.equal(isSameOrigin(new Headers({ host: 'bis.example' })), true, 'curl sends neither header');
  });
});
