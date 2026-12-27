import test from 'node:test';
import assert from 'node:assert/strict';
import { formatOptionCombinationKey, formatSelectedVariantLabel } from '../../core/utils/variantDisplay.js';
import { normalizePostalResponse } from './locations.routes.js';
import { indiaStateNameByCode } from '../pricing/stateCodes.js';

test('variantDisplay formats selected options and optionCombinationKey consistently', () => {
  assert.equal(formatSelectedVariantLabel([{ name: 'Capacity', value: '1TB' }], 'capacity:1tb'), 'Capacity: 1TB');
  assert.equal(
    formatSelectedVariantLabel(
      [{ name: 'Color', value: 'Frost Blue' }, { name: 'Storage', value: '128GB' }],
      'color:frost-blue;storage:128gb',
    ),
    'Color: Frost Blue · Storage: 128GB',
  );
  assert.equal(formatOptionCombinationKey('capacity:4tb'), 'Capacity: 4TB');
  assert.equal(formatOptionCombinationKey('color:candy-pink'), 'Color: Candy Pink');
  assert.equal(formatOptionCombinationKey('default'), null);
  assert.equal(formatSelectedVariantLabel([], 'default'), null);
});

test('normalizePostalResponse extracts city, district, state, stateCode cleanly', () => {
  const gujarat = normalizePostalResponse('390001', [
    {
      Status: 'Success',
      PostOffice: [
        { Name: 'Vadodara H.O', District: 'Vadodara', Block: 'Vadodara', State: 'Gujarat' },
        { Name: 'Raopura', District: 'Vadodara', Block: 'Vadodara', State: 'Gujarat' },
      ],
    },
  ]);
  assert.deepEqual(gujarat, {
    pincode: '390001',
    city: 'Vadodara',
    district: 'Vadodara',
    state: 'Gujarat',
    stateCode: '24',
    country: 'India',
    areas: ['Vadodara H.O', 'Raopura'],
  });

  const delhi = normalizePostalResponse('110001', [
    {
      Status: 'Success',
      PostOffice: [
        { Name: 'Connaught Place', District: 'Central Delhi', Block: 'New Delhi', State: 'Delhi' },
      ],
    },
  ]);
  assert.equal(delhi?.city, 'New Delhi');
  assert.equal(delhi?.district, 'Central Delhi');
  assert.equal(delhi?.state, 'Delhi');
  assert.equal(delhi?.stateCode, '07');

  const missing = normalizePostalResponse('000000', [{ Status: 'Error', PostOffice: null }]);
  assert.equal(missing, null);
});

test('indiaStateNameByCode resolves GST state codes', () => {
  assert.equal(indiaStateNameByCode('24'), 'Gujarat');
  assert.equal(indiaStateNameByCode('27'), 'Maharashtra');
});
