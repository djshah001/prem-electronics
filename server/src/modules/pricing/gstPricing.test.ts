import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateGstPricing } from './gstPricing.js';
import { indiaStateCode } from './stateCodes.js';
import {
  MAX_CHECKOUT_AMOUNT_INR,
  MAX_CHECKOUT_AMOUNT_MINOR,
  isCheckoutPaymentLimitExceeded,
} from './paymentLimit.js';

const lines = [{ id: 'line-1', quantity: 1, unitPriceMinor: 10_000, gstRateBps: 1800 }];

test('intra-state exclusive pricing splits tax into CGST and SGST', () => {
  const result = calculateGstPricing({ lines, discountMinor: 0, shippingMinor: 9900, taxMode: 'exclusive', supplierStateCode: '27', placeOfSupplyStateCode: '27' });
  assert.equal(result.taxableMinor, 10_000);
  assert.equal(result.cgstMinor, 900);
  assert.equal(result.sgstMinor, 900);
  assert.equal(result.igstMinor, 0);
  assert.equal(result.totalMinor, 21_700);
});

test('inter-state exclusive pricing assigns the same tax to IGST', () => {
  const result = calculateGstPricing({ lines, discountMinor: 0, shippingMinor: 0, taxMode: 'exclusive', supplierStateCode: '27', placeOfSupplyStateCode: '29' });
  assert.equal(result.cgstMinor, 0);
  assert.equal(result.sgstMinor, 0);
  assert.equal(result.igstMinor, 1800);
  assert.equal(result.totalMinor, 11_800);
});

test('discount allocation preserves the exact discount and inclusive total', () => {
  const result = calculateGstPricing({
    lines: [
      { id: 'a', quantity: 1, unitPriceMinor: 101, gstRateBps: 1800 },
      { id: 'b', quantity: 1, unitPriceMinor: 202, gstRateBps: 1800 },
    ],
    discountMinor: 100, shippingMinor: 0, taxMode: 'inclusive', supplierStateCode: '27', placeOfSupplyStateCode: '27',
  });
  assert.equal(result.lines.reduce((sum, line) => sum + line.discountMinor, 0), 100);
  assert.equal(result.totalMinor, 203);
  assert.equal(result.cgstMinor + result.sgstMinor, result.taxMinor);
});

test('checkout payment limit allows up to ₹5 lakhs and rejects amounts above ₹5 lakhs', () => {
  assert.equal(MAX_CHECKOUT_AMOUNT_INR, 500_000);
  assert.equal(MAX_CHECKOUT_AMOUNT_MINOR, 50_000_000);
  assert.equal(isCheckoutPaymentLimitExceeded(49_999_999), false);
  assert.equal(isCheckoutPaymentLimitExceeded(50_000_000), false);
  assert.equal(isCheckoutPaymentLimitExceeded(50_000_001), true);
});

test('Gujarat GST-inclusive checkout extracts 9% CGST + 9% SGST without adding duplicate tax', () => {
  const result = calculateGstPricing({
    lines: [{ id: 'cam-1', quantity: 1, unitPriceMinor: 118_000, gstRateBps: 1800 }],
    discountMinor: 0,
    shippingMinor: 0,
    taxMode: 'inclusive',
    supplierStateCode: '24',
    placeOfSupplyStateCode: '24',
  });
  assert.equal(result.jurisdiction, 'intra_state');
  assert.equal(result.taxableMinor, 100_000);
  assert.equal(result.cgstMinor, 9_000);
  assert.equal(result.sgstMinor, 9_000);
  assert.equal(result.igstMinor, 0);
  assert.equal(result.taxMinor, 18_000);
  assert.equal(result.totalMinor, 118_000);
});

test('Non-Gujarat GST-inclusive checkout extracts 18% IGST without adding duplicate tax', () => {
  const result = calculateGstPricing({
    lines: [{ id: 'cam-2', quantity: 1, unitPriceMinor: 59_000, gstRateBps: 1800 }],
    discountMinor: 0,
    shippingMinor: 9_900,
    taxMode: 'inclusive',
    supplierStateCode: '24',
    placeOfSupplyStateCode: '27',
  });
  assert.equal(result.jurisdiction, 'inter_state');
  assert.equal(result.taxableMinor, 50_000);
  assert.equal(result.cgstMinor, 0);
  assert.equal(result.sgstMinor, 0);
  assert.equal(result.igstMinor, 9_000);
  assert.equal(result.taxMinor, 9_000);
  assert.equal(result.totalMinor, 68_900);
});

test('indiaStateCode normalizes Gujarat and inter-state inputs consistently', () => {
  assert.equal(indiaStateCode('Gujarat'), '24');
  assert.equal(indiaStateCode(' gujarat (24) '), '24');
  assert.equal(indiaStateCode('GJ'), '24');
  assert.equal(indiaStateCode('Maharashtra'), '27');
  assert.equal(indiaStateCode('Delhi'), '07');
});
