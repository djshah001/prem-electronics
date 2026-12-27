import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { db, pool } from '../../infrastructure/database/db.js';
import { users } from '../../infrastructure/database/schema/index.js';
import { createBusinessSchema } from './businesses.schema.js';
import { businessesService } from './businesses.service.js';

const validAddress = {
  building: 'Unit 7, Shivakruti Complex',
  street: 'Shivaji Road',
  locality: 'Dandia Bazar',
  city: 'Vadodara',
  district: 'Vadodara',
  state: 'Gujarat',
  stateCode: '24',
  pincode: '390001',
  country: 'India',
  source: 'customer' as const,
};

test('manual offline GSTIN registration validates GSTIN, extracts state, and remains account-scoped', async (t) => {
  const suffix = randomUUID();
  const created = await db
    .insert(users)
    .values([
      {
        name: 'Business A',
        email: `business-a-${suffix}@example.test`,
        passwordHash: 'not-a-real-password-hash',
        isVerified: true,
      },
      {
        name: 'Business B',
        email: `business-b-${suffix}@example.test`,
        passwordHash: 'not-a-real-password-hash',
        isVerified: true,
      },
    ])
    .returning();

  t.after(async () => {
    await db.delete(users).where(eq(users.id, created[0].id));
    await db.delete(users).where(eq(users.id, created[1].id));
    await pool.end();
  });

  // Invalid GSTIN must be rejected by backend schema & service
  assert.throws(() =>
    createBusinessSchema.parse({
      gstin: '24AAFPI9545M1ZA', // bad checksum
      legalName: 'Bad GST Business',
      tradeName: 'Bad GST',
      taxpayerType: 'Proprietorship',
      registeredAddress: validAddress,
    }),
  );

  // Lowercase + whitespace GSTIN normalized and state extracted offline
  const parsedInput = createBusinessSchema.parse({
    gstin: ' 24aafpi9545m1zb ',
    legalName: 'Prem Electronics Hardware',
    tradeName: 'Prem Electronics',
    taxpayerType: 'Partnership',
    registeredAddress: { ...validAddress, state: 'Gujarat', stateCode: '24' },
    isDefault: true,
  });

  const profileA = await businessesService.create(created[0].id, parsedInput);
  assert.equal(profileA.gstin, '24AAFPI9545M1ZB');
  assert.equal(profileA.registrationStateCode, '24');
  assert.equal(profileA.registrationStateName, 'Gujarat');
  assert.equal(profileA.legalName, 'Prem Electronics Hardware');
  assert.equal(profileA.tradeName, 'Prem Electronics');
  assert.equal(profileA.taxpayerType, 'Partnership');
  assert.equal(profileA.registeredAddress?.building, 'Unit 7, Shivakruti Complex');
  assert.equal(profileA.registeredAddress?.district, 'Vadodara');

  const profileB = await businessesService.create(created[1].id, parsedInput);
  assert.equal(profileA.gstin, profileB.gstin);
  assert.notEqual(profileA.userId, profileB.userId);
});
