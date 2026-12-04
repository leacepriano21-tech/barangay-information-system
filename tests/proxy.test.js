import assert from 'node:assert/strict';
import { AsyncLocalStorage } from 'node:async_hooks';
import { after, describe, it } from 'node:test';
import { NextRequest } from 'next/server.js';
import { config, proxy } from '../proxy.js';
import { SESSION_COOKIE, signSession } from '../lib/session.js';

// Next.js sets this global before loading its own modules; its proxy test helpers expect it too.
globalThis.AsyncLocalStorage ??= AsyncLocalStorage;
const { default: testing } = await import('next/experimental/testing/server.js');

const SECRET = 'test-secret-with-enough-length-1234567890';
const STAFF = { id: 'U-002', username: 'staff', name: 'Demo Staff', role: 'staff' };
const savedEnv = { SESSION_SECRET: process.env.SESSION_SECRET, NODE_ENV: process.env.NODE_ENV };
process.env.SESSION_SECRET = SECRET;

after(() => {
  for (const [key, value] of Object.entries(savedEnv)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

function call(path, token) {
  const headers = token ? { cookie: `${SESSION_COOKIE}=${token}` } : {};
  return proxy(new NextRequest(`http://localhost:3000${path}`, { headers }));
}

function continues(response) {
  return response.headers.get('x-middleware-next') === '1';
}

describe('proxy', () => {
  it('sends anonymous page visits to the login page, remembering where they were going', () => {
    const response = call('/residents?purok=Purok+1');
    assert.equal(response.status, 307);
    const location = new URL(response.headers.get('location'));
    assert.equal(location.pathname, '/login');
    assert.equal(location.searchParams.get('next'), '/residents?purok=Purok+1');
  });

  it('does not add ?next= for the dashboard', () => {
    assert.equal(new URL(call('/').headers.get('location')).search, '');
  });

  it('answers anonymous API calls with 401 JSON', async () => {
    const response = call('/api/residents');
    assert.equal(response.status, 401);
    assert.deepEqual(await response.json(), { error: 'You need to sign in first.' });
  });

  it('lets signed-in users through', () => {
    const token = signSession(STAFF, SECRET);
    assert.ok(continues(call('/residents', token)));
    assert.ok(continues(call('/api/residents', token)));
  });

  it('treats a tampered or foreign token as anonymous', () => {
    const token = signSession(STAFF, SECRET);
    const [payload, signature] = token.split('.');
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    const forged = `${Buffer.from(JSON.stringify({ ...data, role: 'admin' })).toString('base64url')}.${signature}`;
    assert.equal(call('/api/residents', forged).status, 401);
    assert.equal(call('/api/residents', signSession(STAFF, 'replace-this-with-a-long-random-string')).status, 401);
  });

  it('keeps the sign-in routes public and sends signed-in users away from /login', () => {
    assert.ok(continues(call('/login')));
    assert.ok(continues(call('/api/auth/login')));
    const response = call('/login', signSession(STAFF, SECRET));
    assert.equal(response.status, 307);
    assert.equal(new URL(response.headers.get('location')).pathname, '/');
  });

  it('refuses to work in production with a published secret', () => {
    process.env.NODE_ENV = 'production';
    process.env.SESSION_SECRET = 'replace-this-with-a-long-random-string';
    try {
      assert.throws(() => call('/login'), /published/);
    } finally {
      process.env.SESSION_SECRET = SECRET;
      if (savedEnv.NODE_ENV === undefined) delete process.env.NODE_ENV;
      else process.env.NODE_ENV = savedEnv.NODE_ENV;
    }
  });

  it('runs on every page and API route, but not on build assets', () => {
    const matches = (url) => testing.unstable_doesMiddlewareMatch({ config, url });
    for (const url of ['/', '/residents', '/residents/R-0001/edit', '/certificates/CERT-0001', '/api/residents/R-0001']) {
      assert.equal(matches(url), true, url);
    }
    for (const url of ['/_next/static/chunks/app.js', '/_next/image', '/icon.svg']) {
      assert.equal(matches(url), false, url);
    }
  });
});
