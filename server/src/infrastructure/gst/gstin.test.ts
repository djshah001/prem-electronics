import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateGstinCheckDigit,
  computeGstinChecksum,
  isValidGstin,
  normalizeGstin,
  validateGstin,
} from './gstin.js';

const buildValidGstin = (first14: string) => `${first14}${computeGstinChecksum(first14)}`;

test('accepts valid GSTINs and extracts state code and state name', () => {
  assert.equal(computeGstinChecksum('27AAPFU0939F1Z'), 'V');
  assert.equal(calculateGstinCheckDigit('27AAPFU0939F1Z'), 'V');
  assert.equal(isValidGstin('27AAPFU0939F1ZV'), true);

  const gj = validateGstin('24AAFPI9545M1ZB');
  assert.equal(gj.valid, true);
  assert.equal(gj.stateCode, '24');
  assert.equal(gj.stateName, 'Gujarat');
  assert.equal(gj.pan, 'AAFPI9545M');
  assert.equal(gj.panEntityType, 'Individual / Person');

  const gjCompany = validateGstin('24AAICG4336Q1Z6');
  assert.equal(gjCompany.valid, true);
  assert.equal(gjCompany.stateCode, '24');
  assert.equal(gjCompany.stateName, 'Gujarat');
});

test('normalizes lowercase and whitespace before validating', () => {
  assert.equal(normalizeGstin('  24aafpi9545m1zb  '), '24AAFPI9545M1ZB');
  const lower = validateGstin('  24 aafpi9545m 1zb  ');
  assert.equal(lower.valid, true);
  assert.equal(lower.normalizedGstin, '24AAFPI9545M1ZB');
  assert.equal(lower.stateCode, '24');
  assert.equal(lower.stateName, 'Gujarat');
});

test('rejects fewer or more than 15 characters with INVALID_LENGTH', () => {
  const shortRes = validateGstin('24AAFPI9545M1Z');
  assert.equal(shortRes.valid, false);
  assert.equal(shortRes.errorCode, 'INVALID_LENGTH');

  const longRes = validateGstin('24AAFPI9545M1ZBB');
  assert.equal(longRes.valid, false);
  assert.equal(longRes.errorCode, 'INVALID_LENGTH');
});

test('rejects invalid state code with INVALID_STATE_CODE', () => {
  const zeroState = validateGstin(buildValidGstin('00AAFPI9545M1Z'));
  assert.equal(zeroState.valid, false);
  assert.equal(zeroState.errorCode, 'INVALID_STATE_CODE');

  const unknownState = validateGstin(buildValidGstin('98AAFPI9545M1Z'));
  assert.equal(unknownState.valid, false);
  assert.equal(unknownState.errorCode, 'INVALID_STATE_CODE');
});

test('accepts legacy and special Indian GST state codes (25, 28, 97, 99)', () => {
  const damanLegacy = validateGstin(buildValidGstin('25AAICP1234C1Z'));
  assert.equal(damanLegacy.valid, true);
  assert.equal(damanLegacy.stateCode, '25');
  assert.equal(damanLegacy.stateName, 'Daman and Diu');

  const apLegacy = validateGstin(buildValidGstin('28AAICP1234C1Z'));
  assert.equal(apLegacy.valid, true);
  assert.equal(apLegacy.stateCode, '28');
  assert.equal(apLegacy.stateName, 'Andhra Pradesh');

  const otherTerritory = validateGstin(buildValidGstin('97AAICP1234C1Z'));
  assert.equal(otherTerritory.valid, true);
  assert.equal(otherTerritory.stateName, 'Other Territory');
});

test('rejects invalid PAN structure, entity type, registration digit, Z marker, and checksum', () => {
  // Invalid PAN structure (digits where letters belong)
  const badPan = validateGstin(buildValidGstin('24123456789M1Z'));
  assert.equal(badPan.valid, false);
  assert.equal(badPan.errorCode, 'INVALID_PAN_STRUCTURE');

  // Invalid PAN entity type ('E' is not an official PAN 4th-char entity code)
  const badEntityType = validateGstin(buildValidGstin('24AAFEI9545M1Z'));
  assert.equal(badEntityType.valid, false);
  assert.equal(badEntityType.errorCode, 'INVALID_PAN_ENTITY_TYPE');

  // Invalid entity registration character ('0' is not allowed in position 13)
  const badRegNum = validateGstin(buildValidGstin('24AAFPI9545M0Z'));
  assert.equal(badRegNum.valid, false);
  assert.equal(badRegNum.errorCode, 'INVALID_ENTITY_NUMBER');

  // Missing/incorrect 'Z' at position 14
  const badZ = validateGstin(buildValidGstin('24AAFPI9545M1A'));
  assert.equal(badZ.valid, false);
  assert.equal(badZ.errorCode, 'INVALID_DEFAULT_Z');

  // Incorrect checksum character at position 15
  const badCheck = validateGstin('24AAFPI9545M1ZA');
  assert.equal(badCheck.valid, false);
  assert.equal(badCheck.errorCode, 'INVALID_CHECKSUM');
});
