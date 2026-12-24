import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { db, pool } from '../../infrastructure/database/db.js';
import {
  categories,
  orderItems,
  orders,
  productOptions,
  productVariants,
  products,
  users,
} from '../../infrastructure/database/schema/index.js';
import { productsRepository } from './products.repository.js';
import { productsService } from './products.service.js';
import { cartRepository } from '../cart/cart.repository.js';
import { cartService } from '../cart/cart.service.js';

test('variant image persistence/fallback and Simple <-> Variable switching preserve historical orders', async (t) => {
  const suffix = randomUUID().slice(0, 8);
  const parentImg = `https://example.com/parent-${suffix}.webp`;
  const variantAImg = `https://example.com/variant-a-${suffix}.webp`;

  const [cat] = await db.select().from(categories).limit(1);
  assert.ok(cat, 'Expected at least one category in database');

  const [user] = await db
    .insert(users)
    .values({
      name: 'Variant Test User',
      email: `var-test-${suffix}@example.test`,
      passwordHash: 'not-a-real-password-hash',
      isVerified: true,
    })
    .returning();

  const product = await productsService.create({
    title: `Variant Switch Fixture ${suffix}`,
    slug: `variant-switch-fixture-${suffix}`,
    sku: `VFIX-${suffix}`,
    barcode: null,
    description: null,
    brand: null,
    price: 5000,
    salePrice: null,
    stock: 10,
    lowStockThreshold: 2,
    images: [parentImg],
    tags: [],
    attributes: [],
    productType: 'variable',
    categoryId: cat.id,
    isActive: true,
    isFeatured: false,
    isNewArrival: false,
    isBestSeller: false,
  });

  t.after(async () => {
    await db.delete(orders).where(eq(orders.userId, user.id));
    await db.delete(products).where(eq(products.id, product.id));
    await db.delete(users).where(eq(users.id, user.id));
    await pool.end();
  });

  // 1. Save two variants: Red with specific image, Blue without variant image (fallback to parentImg)
  const savedVarData = await productsService.saveVariants(product.id, {
    options: [
      {
        name: 'Color',
        values: [{ label: 'Red' }, { label: 'Blue' }],
      },
    ],
    variants: [
      {
        sku: `VFIX-${suffix}`,
        price: 5000,
        salePrice: 4500,
        stockQuantity: 4,
        image: variantAImg,
        isActive: true,
        optionCombinationKey: 'color:red',
        optionValueLabels: [{ optionName: 'Color', valueLabel: 'Red' }],
      },
      {
        sku: `VFIX-${suffix}-BLU`,
        price: 5200,
        salePrice: null,
        stockQuantity: 6,
        image: null,
        isActive: true,
        optionCombinationKey: 'color:blue',
        optionValueLabels: [{ optionName: 'Color', valueLabel: 'Blue' }],
      },
    ],
  });

  assert.equal(savedVarData.options.length, 1);
  assert.equal(savedVarData.variants.length, 2);

  const redVar = savedVarData.variants.find((v) => v.optionCombinationKey === 'color:red')!;
  const blueVar = savedVarData.variants.find((v) => v.optionCombinationKey === 'color:blue')!;
  assert.equal(redVar.image, variantAImg);
  assert.equal(blueVar.image, null);

  // Add both variants to DB cart and verify COALESCE fallback + validateCart snapshots
  await cartService.addItem(user.id, product.id, 1, redVar.id);
  await cartService.addItem(user.id, product.id, 1, blueVar.id);
  const cartRows = await cartRepository.getItems(user.id);
  const cartRed = cartRows.find((r) => r.variantId === redVar.id)!;
  const cartBlue = cartRows.find((r) => r.variantId === blueVar.id)!;
  assert.equal(cartRed.image, variantAImg);
  assert.equal(cartBlue.image, parentImg);

  const validated = await cartService.validateCart(
    {
      items: [
        { productId: product.id, variantId: redVar.id, quantity: 1 },
        { productId: product.id, variantId: blueVar.id, quantity: 1 },
      ],
      purchaseType: 'personal',
      placeOfSupplyStateCode: '24',
    },
    user.id,
  );
  assert.equal(validated.items[0].image, variantAImg);
  assert.equal(validated.items[1].image, parentImg);

  // 2. Create historical order referencing redVar
  const [historicalOrder] = await db
    .insert(orders)
    .values({
      userId: user.id,
      orderNumber: `PE-TEST-${suffix}`,
      subtotal: '4500.00',
      discount: '0.00',
      tax: '686.44',
      shipping: '0.00',
      total: '4500.00',
      amountMinor: 450_000,
      shippingAddress: {
        fullName: 'Test User',
        phone: '9999999999',
        street: '123 Road',
        city: 'Ahmedabad',
        state: 'Gujarat',
        pincode: '380001',
        country: 'India',
      },
    })
    .returning();

  const [historicalItem] = await db
    .insert(orderItems)
    .values({
      orderId: historicalOrder.id,
      productId: product.id,
      variantId: redVar.id,
      productTitle: product.title,
      imageSnapshot: variantAImg,
      skuSnapshot: redVar.sku,
      priceAtPurchase: '4500.00',
      unitPriceMinor: 450_000,
      quantity: 1,
      lineTotalMinor: 450_000,
    })
    .returning();

  // 3. Switch Variable -> Simple (update parent + clear variants)
  await productsService.update(product.id, {
    productType: 'simple',
    price: 4999,
    salePrice: null,
    stock: 20,
  });
  const simpleState = await productsService.saveVariants(product.id, { options: [], variants: [] });

  const [reloadedSimple] = await db.select().from(products).where(eq(products.id, product.id));
  assert.equal(reloadedSimple.productType, 'simple');
  assert.equal(simpleState.options.length, 0);
  assert.equal(simpleState.variants.length, 1);
  assert.equal(simpleState.variants[0].optionCombinationKey, 'default');
  assert.equal(simpleState.variants[0].sku, `VFIX-${suffix}`);
  assert.equal(simpleState.variants[0].stockQuantity, 20);
  assert.equal(Number(simpleState.variants[0].price), 4999);

  // Verify old variant still exists inactive in DB & historical orderItem untouched
  const [archivedRed] = await db.select().from(productVariants).where(eq(productVariants.id, redVar.id));
  assert.equal(archivedRed.isActive, false);
  const [intactOrderItem] = await db.select().from(orderItems).where(eq(orderItems.id, historicalItem.id));
  assert.equal(intactOrderItem.variantId, redVar.id);
  assert.equal(intactOrderItem.imageSnapshot, variantAImg);

  // Verify Simple product update syncs default variant
  await productsService.update(product.id, { price: 5499, stock: 25 });
  const syncedSimple = await productsRepository.getOptionsAndVariants(product.id);
  assert.equal(Number(syncedSimple.variants[0].price), 5499);
  assert.equal(syncedSimple.variants[0].stockQuantity, 25);

  // 4. Switch Simple -> Variable again cleanly
  const backToVariable = await productsService.saveVariants(product.id, {
    options: [{ name: 'Color', values: [{ label: 'Red' }, { label: 'Blue' }] }],
    variants: [
      {
        sku: `VFIX-${suffix}`,
        price: 5100,
        salePrice: null,
        stockQuantity: 7,
        image: variantAImg,
        isActive: true,
        optionCombinationKey: 'color:red',
        optionValueLabels: [{ optionName: 'Color', valueLabel: 'Red' }],
      },
      {
        sku: `VFIX-${suffix}-BLU`,
        price: 5300,
        salePrice: null,
        stockQuantity: 8,
        image: null,
        isActive: true,
        optionCombinationKey: 'color:blue',
        optionValueLabels: [{ optionName: 'Color', valueLabel: 'Blue' }],
      },
    ],
  });

  const [reloadedVarProd] = await db.select().from(products).where(eq(products.id, product.id));
  assert.equal(reloadedVarProd.productType, 'variable');
  assert.equal(reloadedVarProd.stock, 15);
  assert.equal(Number(reloadedVarProd.price), 5100);
  assert.equal(backToVariable.options.length, 1);
  assert.equal(backToVariable.variants.length, 2);
  const optsInDb = await db.select().from(productOptions).where(eq(productOptions.productId, product.id));
  assert.equal(optsInDb.length, 1);
});
