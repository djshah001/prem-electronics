import assert from 'node:assert/strict';
import test from 'node:test';
import { hashPassword, verifyPassword } from './password.js';

test('hashPassword and verifyPassword round-trip correctly and reject wrong passwords', async () => {
  const hash = await hashPassword('StrongPass@123');
  assert.match(hash, /^scrypt\$[a-f0-9]+\$[a-f0-9]+$/);
  assert.equal(await verifyPassword('StrongPass@123', hash), true);
  assert.equal(await verifyPassword('WrongPass@123', hash), false);
  assert.equal(await verifyPassword('StrongPass@123', 'invalid-format'), false);
});
