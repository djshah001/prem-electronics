import assert from 'node:assert/strict';
import test from 'node:test';
import { bulkCategorySchema, bulkDiscountSchema, customerListQuerySchema, transactionListQuerySchema } from './admin.schema.js';
import { computeBulkDiscountPrice } from './bulkDiscount.js';

test('admin list schemas reject malformed paging, repeated values, and untrusted sorts', () => {
  assert.equal(customerListQuerySchema.safeParse({ page: '-1' }).success, false);
  assert.equal(customerListQuerySchema.safeParse({ page: '1.5' }).success, false);
  assert.equal(customerListQuerySchema.safeParse({ limit: '101' }).success, false);
  assert.equal(customerListQuerySchema.safeParse({ page: ['1', '2'] }).success, false);
  assert.equal(transactionListQuerySchema.safeParse({ sortBy: 'amountMinor desc; drop table users' }).success, false);
  const valid = customerListQuerySchema.parse({ page: '2', limit: '20', state: 'blocked' });
  assert.deepEqual({ page: valid.page, limit: valid.limit, state: valid.state }, { page: 2, limit: 20, state: 'blocked' });
});

test('bulkDiscountSchema validates modes, bounds, and scopes', () => {
  assert.equal(bulkDiscountSchema.safeParse({ mode: 'percentage', value: 10, scope: 'all' }).success, true);
  assert.equal(bulkDiscountSchema.safeParse({ mode: 'percentage', value: 0, scope: 'all' }).success, false);
  assert.equal(bulkDiscountSchema.safeParse({ mode: 'percentage', value: 100, scope: 'all' }).success, false);
  assert.equal(bulkDiscountSchema.safeParse({ mode: 'flat', value: 500, scope: 'all' }).success, true);
  assert.equal(bulkDiscountSchema.safeParse({ mode: 'flat', value: 0, scope: 'all' }).success, false);
  assert.equal(bulkDiscountSchema.safeParse({ mode: 'clear', scope: 'all' }).success, true);
  assert.equal(bulkDiscountSchema.safeParse({ mode: 'percentage', value: 15, scope: 'selected' }).success, false);
  assert.equal(bulkDiscountSchema.safeParse({ mode: 'percentage', value: 15, scope: 'category' }).success, false);
});

test('computeBulkDiscountPrice computes percentage, flat, and clear prices safely', () => {
  assert.deepEqual(computeBulkDiscountPrice('49990.00', 'percentage', 10), {
    salePrice: '44991.00',
    salePriceMinor: 4499100,
    skipped: false,
  });
  assert.deepEqual(computeBulkDiscountPrice('1000.00', 'flat', 250), {
    salePrice: '750.00',
    salePriceMinor: 75000,
    skipped: false,
  });
  assert.deepEqual(computeBulkDiscountPrice('500.00', 'flat', 500), {
    salePrice: null,
    salePriceMinor: null,
    skipped: true,
  });
  assert.deepEqual(computeBulkDiscountPrice('1000.00', 'clear'), {
    salePrice: null,
    salePriceMinor: null,
    skipped: false,
  });
});

test('bulkCategorySchema validates product IDs and target category UUID', () => {
  const validUuid = '6f106e5d-4bf8-4592-9ff8-10c75005359b';
  assert.equal(
    bulkCategorySchema.safeParse({ ids: [validUuid], categoryId: validUuid }).success,
    true,
  );
  assert.equal(
    bulkCategorySchema.safeParse({ ids: [], categoryId: validUuid }).success,
    false,
  );
  assert.equal(
    bulkCategorySchema.safeParse({ ids: [validUuid], categoryId: 'not-a-uuid' }).success,
    false,
  );
});
