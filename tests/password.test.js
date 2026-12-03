import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { hashPassword, verifyPassword } from '../lib/password.js';

describe('password hashing', () => {
  it('stores scheme, salt and key, never the password itself', async () => {
    const hash = await hashPassword('Sample#Pass1');
    assert.match(hash, /^scrypt\$[0-9a-f]{32}\$[0-9a-f]{128}$/);
    assert.ok(!hash.includes('Sample#Pass1'));
  });

  it('uses a new random salt every time', async () => {
    const [first, second] = await Promise.all([hashPassword('same'), hashPassword('same')]);
    assert.notEqual(first, second);
  });

  it('verifies the right password and rejects a wrong one', async () => {
    const hash = await hashPassword('Sample#Pass1');
    assert.equal(await verifyPassword('Sample#Pass1', hash), true);
    assert.equal(await verifyPassword('sample#pass1', hash), false);
    assert.equal(await verifyPassword('', hash), false);
  });

  it('returns false for malformed hashes instead of throwing', async () => {
    assert.equal(await verifyPassword('x', 'not-a-hash'), false);
    assert.equal(await verifyPassword('x', 'scrypt$abcd$1234'), false);
    assert.equal(await verifyPassword('x', undefined), false);
  });

  it('refuses to hash an empty password', async () => {
    await assert.rejects(hashPassword(''), TypeError);
  });
});
