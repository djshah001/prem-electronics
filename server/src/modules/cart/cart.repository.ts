import { and, asc, eq, inArray, or, sql } from 'drizzle-orm';
import { db } from '../../infrastructure/database/db.js';
import {
  carts,
  cartItems,
  cartMergeOperations,
  products,
  productVariants,
  productOptions,
  productOptionValues,
  variantOptionValues,
} from '../../infrastructure/database/schema/index.js';
import { formatSelectedVariantLabel } from '../../core/utils/variantDisplay.js';

type DatabaseExecutor = Parameters<Parameters<typeof db.transaction>[0]>[0];

const ensureCart = async (executor: typeof db | DatabaseExecutor, userId: string) => {
  await executor.insert(carts).values({ userId }).onConflictDoNothing({ target: carts.userId });
  const [cart] = await executor.select().from(carts).where(eq(carts.userId, userId)).limit(1);
  return cart;
};

export const cartRepository = {
  async getItems(userId: string) {
    const cart = await ensureCart(db, userId);
    const rows = await db.select({
      productId: products.id,
      variantId: cartItems.variantId,
      title: products.title,
      image: sql<string | null>`COALESCE(${productVariants.image}, ${products.images}->>0)`,
      price: sql<string>`COALESCE(${productVariants.price}, ${products.price})`,
      salePrice: sql<string | null>`COALESCE(${productVariants.salePrice}, ${products.salePrice})`,
      quantity: cartItems.quantity,
      slug: products.slug,
      stock: sql<number>`COALESCE(${productVariants.stockQuantity}, ${products.stock})`,
      isActive: sql<boolean>`${products.isActive} AND COALESCE(${productVariants.isActive}, true)`,
      sku: sql<string>`COALESCE(${productVariants.sku}, ${products.sku})`,
      optionCombinationKey: productVariants.optionCombinationKey,
    }).from(cartItems)
      .innerJoin(products, eq(products.id, cartItems.productId))
      .leftJoin(productVariants, eq(productVariants.id, cartItems.variantId))
      .where(eq(cartItems.cartId, cart.id))
      .orderBy(cartItems.createdAt);

    const variantIds = Array.from(new Set(rows.map((r) => r.variantId).filter((id): id is string => Boolean(id))));
    const optionMap = new Map<string, Array<{ name: string; value: string }>>();

    if (variantIds.length > 0) {
      const optionRows = await db
        .select({
          variantId: variantOptionValues.variantId,
          optionName: productOptions.name,
          valueLabel: productOptionValues.label,
        })
        .from(variantOptionValues)
        .innerJoin(productOptions, eq(productOptions.id, variantOptionValues.optionId))
        .innerJoin(productOptionValues, eq(productOptionValues.id, variantOptionValues.optionValueId))
        .where(inArray(variantOptionValues.variantId, variantIds))
        .orderBy(asc(productOptions.displayOrder), asc(productOptionValues.displayOrder));

      for (const row of optionRows) {
        const list = optionMap.get(row.variantId) ?? [];
        list.push({ name: row.optionName, value: row.valueLabel });
        optionMap.set(row.variantId, list);
      }
    }

    return rows.map((item) => {
      const variantOptions = item.variantId ? (optionMap.get(item.variantId) ?? []) : [];
      const variantLabel = formatSelectedVariantLabel(variantOptions, item.optionCombinationKey);
      return {
        ...item,
        variantOptions,
        variantLabel,
      };
    });
  },

  async mergeIdempotent(userId: string, idempotencyToken: string, guestItems: Array<{ productId: string; variantId?: string; quantity: number }>) {
    return db.transaction(async (tx) => {
      const inserted = await tx.insert(cartMergeOperations).values({ userId, idempotencyToken }).onConflictDoNothing({
        target: [cartMergeOperations.userId, cartMergeOperations.idempotencyToken],
      }).returning({ id: cartMergeOperations.id });
      if (inserted.length === 0) {
        const [prior] = await tx.select({ result: cartMergeOperations.result }).from(cartMergeOperations)
          .where(and(eq(cartMergeOperations.userId, userId), eq(cartMergeOperations.idempotencyToken, idempotencyToken))).limit(1);
        return { replayed: true, ...(prior?.result ?? { adjustments: [], rejected: [] }) };
      }
      const cart = await ensureCart(tx, userId);
      const adjustments: Array<Record<string, unknown>> = [];
      const rejected: Array<Record<string, unknown>> = [];
      for (const item of guestItems) {
        const [product] = await tx.select({ id: products.id, stock: products.stock, isActive: products.isActive })
          .from(products).where(eq(products.id, item.productId)).limit(1);
        if (!product?.isActive || product.stock < 1) {
          rejected.push({ productId: item.productId, variantId: item.variantId, reason: 'Product is inactive or unavailable.' });
          continue;
        }

        let resolvedVariantId = item.variantId;
        let availableStock = product.stock;
        if (!resolvedVariantId) {
          const [defaultVar] = await tx.select({ id: productVariants.id, stock: productVariants.stockQuantity, isActive: productVariants.isActive })
            .from(productVariants)
            .where(and(eq(productVariants.productId, item.productId), eq(productVariants.optionCombinationKey, 'default')))
            .limit(1);
          if (defaultVar) {
            resolvedVariantId = defaultVar.id;
            if (!defaultVar.isActive || defaultVar.stock < 1) {
              rejected.push({ productId: item.productId, reason: 'Default variant is inactive or unavailable.' });
              continue;
            }
            availableStock = defaultVar.stock;
          }
        } else {
          const [variant] = await tx.select({ id: productVariants.id, productId: productVariants.productId, stock: productVariants.stockQuantity, isActive: productVariants.isActive })
            .from(productVariants).where(eq(productVariants.id, resolvedVariantId)).limit(1);
          if (!variant || variant.productId !== item.productId || !variant.isActive || variant.stock < 1) {
            rejected.push({ productId: item.productId, variantId: resolvedVariantId, reason: 'Variant is invalid, inactive or unavailable.' });
            continue;
          }
          availableStock = variant.stock;
        }

        const condition = resolvedVariantId
          ? and(eq(cartItems.cartId, cart.id), eq(cartItems.variantId, resolvedVariantId))
          : and(eq(cartItems.cartId, cart.id), eq(cartItems.productId, item.productId));

        const [existing] = await tx.select().from(cartItems).where(condition).limit(1);

        const requestedQuantity = (existing?.quantity ?? 0) + item.quantity;
        const quantity = Math.min(requestedQuantity, availableStock, 99);
        if (quantity !== requestedQuantity) adjustments.push({ productId: item.productId, variantId: resolvedVariantId, requestedQuantity, quantity, reason: 'Quantity was capped to current stock or purchase limit.' });
        if (existing) {
          await tx.update(cartItems).set({ quantity, updatedAt: new Date() }).where(eq(cartItems.id, existing.id));
        } else {
          await tx.insert(cartItems).values({ cartId: cart.id, productId: item.productId, variantId: resolvedVariantId ?? null, quantity });
        }
      }
      await tx.update(carts).set({ updatedAt: new Date() }).where(eq(carts.id, cart.id));
      const result = { adjustments, rejected };
      await tx.update(cartMergeOperations).set({ result }).where(eq(cartMergeOperations.id, inserted[0].id));
      return { replayed: false, ...result };
    });
  },

  async setItem(userId: string, productId: string, quantity: number, variantId?: string) {
    await db.transaction(async (tx) => {
      const cart = await ensureCart(tx, userId);
      let resolvedVariantId = variantId;
      if (!resolvedVariantId) {
        const [defaultVar] = await tx.select({ id: productVariants.id })
          .from(productVariants)
          .where(and(eq(productVariants.productId, productId), eq(productVariants.optionCombinationKey, 'default')))
          .limit(1);
        resolvedVariantId = defaultVar?.id;
      }

      const condition = resolvedVariantId
        ? and(eq(cartItems.cartId, cart.id), eq(cartItems.variantId, resolvedVariantId))
        : and(eq(cartItems.cartId, cart.id), eq(cartItems.productId, productId));

      const [existing] = await tx.select().from(cartItems).where(condition).limit(1);
      if (existing) {
        await tx.update(cartItems).set({ quantity, updatedAt: new Date() }).where(eq(cartItems.id, existing.id));
      } else {
        await tx.insert(cartItems).values({ cartId: cart.id, productId, variantId: resolvedVariantId ?? null, quantity });
      }
      await tx.update(carts).set({ updatedAt: new Date() }).where(eq(carts.id, cart.id));
    });
  },

  async removeItem(userId: string, identifier: string) {
    const cart = await ensureCart(db, userId);
    await db.delete(cartItems).where(
      and(
        eq(cartItems.cartId, cart.id),
        or(eq(cartItems.productId, identifier), eq(cartItems.variantId, identifier), eq(cartItems.id, identifier))
      )
    );
    await db.update(carts).set({ updatedAt: new Date() }).where(eq(carts.id, cart.id));
  },

  async clear(userId: string) {
    const cart = await ensureCart(db, userId);
    await db.delete(cartItems).where(eq(cartItems.cartId, cart.id));
    await db.update(carts).set({ updatedAt: new Date() }).where(eq(carts.id, cart.id));
  },
};
