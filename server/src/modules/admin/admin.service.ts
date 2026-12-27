import { sql, eq, gte, desc, and, inArray } from 'drizzle-orm';
import { db } from '../../infrastructure/database/db.js';
import {
  orders,
  users,
  products,
  productVariants,
  categories,
  orderItems,
  reviews,
} from '../../infrastructure/database/schema/index.js';
import { reviewsService } from '../reviews/reviews.service.js';
import type { BulkCategoryInput, BulkDiscountInput } from './admin.schema.js';
import { computeBulkDiscountPrice } from './bulkDiscount.js';
import { ConflictError } from '../../core/errors/appError.js';

export const adminService = {
  async getDashboardMetrics() {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const [
      totalRevenueResult,
      totalOrdersResult,
      totalUsersResult,
      recentOrdersResult,
      topProductsResult,
      lowStockResult,
      revenueByDayResult,
    ] = await Promise.all([
      db.select({ total: sql<number>`sum(${orders.total})` })
        .from(orders)
        .where(eq(orders.paymentStatus, 'paid')),

      db.select({ count: sql<number>`count(*)` }).from(orders),

      db.select({ count: sql<number>`count(*)` }).from(users),

      db.select().from(orders).orderBy(desc(orders.createdAt)).limit(5),

      db.select({
        productId: orderItems.productId,
        totalSold: sql<number>`sum(${orderItems.quantity})`,
        revenue: sql<number>`sum(${orderItems.quantity} * ${orderItems.priceAtPurchase})`,
      })
        .from(orderItems)
        .groupBy(orderItems.productId)
        .orderBy(desc(sql`sum(${orderItems.quantity})`))
        .limit(5),

      db.select({ id: products.id, title: products.title, stock: products.stock, threshold: products.lowStockThreshold })
        .from(products)
        .where(and(sql`${products.stock} <= ${products.lowStockThreshold}`, eq(products.isActive, true)))
        .orderBy(products.stock)
        .limit(10),

      db.select({
        date: sql<string>`date(${orders.createdAt})`,
        revenue: sql<number>`sum(${orders.total})`,
        count: sql<number>`count(*)`,
      })
        .from(orders)
        .where(sql`${orders.createdAt} >= ${thirtyDaysAgo} and ${orders.paymentStatus} = 'paid'`)
        .groupBy(sql`date(${orders.createdAt})`)
        .orderBy(sql`date(${orders.createdAt})`),
    ]);

    return {
      revenue: {
        total: Number(totalRevenueResult[0]?.total ?? 0),
        last30Days: revenueByDayResult.reduce((sum, d) => sum + Number(d.revenue), 0),
        byDay: revenueByDayResult,
      },
      orders: {
        total: Number(totalOrdersResult[0].count),
        recent: recentOrdersResult,
      },
      users: {
        total: Number(totalUsersResult[0].count),
      },
      topProducts: topProductsResult,
      lowStockAlerts: lowStockResult,
    };
  },

  async getAnalytics(period: number = 30) {
    const from = new Date();
    from.setDate(from.getDate() - period);

    const [revenue, orderCounts, statusBreakdown] = await Promise.all([
      db.select({
        date: sql<string>`date(${orders.createdAt})`,
        revenue: sql<number>`coalesce(sum(${orders.total}), 0)`,
        orders: sql<number>`count(*)`,
      })
        .from(orders)
        .where(and(gte(orders.createdAt, from), eq(orders.paymentStatus, 'paid')))
        .groupBy(sql`date(${orders.createdAt})`)
        .orderBy(sql`date(${orders.createdAt})`),

      db.select({ count: sql<number>`count(*)` })
        .from(orders)
        .where(gte(orders.createdAt, from)),

      db.select({
        status: orders.status,
        count: sql<number>`count(*)`,
      })
        .from(orders)
        .where(gte(orders.createdAt, from))
        .groupBy(orders.status),
    ]);

    return {
      period,
      revenue,
      totalOrders: Number(orderCounts[0]?.count ?? 0),
      statusBreakdown,
    };
  },

  async getLowStock(threshold?: number) {
    const query = db.select({
      id: products.id,
      title: products.title,
      sku: products.sku,
      stock: products.stock,
      lowStockThreshold: products.lowStockThreshold,
      price: products.price,
      isActive: products.isActive,
    })
      .from(products)
      .where(
        and(
          sql`${products.stock} <= ${threshold ?? products.lowStockThreshold}`,
          eq(products.isActive, true)
        )
      )
      .orderBy(products.stock);

    return query;
  },

  async getCustomers(page: number, limit: number, search?: string) {
    const offset = (page - 1) * limit;

    const conditions = [eq(users.role, 'customer')];
    if (search) {
      conditions.push(
        sql`(${users.name} ilike ${'%' + search + '%'} or ${users.email} ilike ${'%' + search + '%'})` as any
      );
    }
    const whereClause = and(...conditions);

    const [customerList, total] = await Promise.all([
      db.select({
        id: users.id,
        name: users.name,
        email: users.email,
        isVerified: users.isVerified,
        isBlocked: users.isBlocked,
        createdAt: users.createdAt,
        orderCount: sql<number>`(select count(*) from ${orders} where ${orders.userId} = ${users.id})`,
        totalSpent: sql<number>`coalesce((select sum(${orders.total}) from ${orders} where ${orders.userId} = ${users.id} and ${orders.paymentStatus} = 'paid'), 0)`,
      })
        .from(users)
        .where(whereClause)
        .orderBy(desc(users.createdAt))
        .limit(limit)
        .offset(offset),

      db.select({ count: sql<number>`count(*)` }).from(users).where(whereClause),
    ]);

    return { data: customerList, total: Number(total[0].count) };
  },

  async toggleBlockCustomer(userId: string, block: boolean) {
    const result = await db
      .update(users)
      .set({ isBlocked: block, updatedAt: new Date() })
      .where(eq(users.id, userId))
      .returning({ id: users.id, isBlocked: users.isBlocked });
    return result[0];
  },

  async getPendingReviews(page: number, limit: number) {
    const offset = (page - 1) * limit;
    const [reviewList, total] = await Promise.all([
      db.select({
        id: reviews.id,
        productId: reviews.productId,
        userId: reviews.userId,
        rating: reviews.rating,
        title: reviews.title,
        body: reviews.body,
        isVerifiedBuyer: reviews.isVerifiedBuyer,
        isApproved: reviews.isApproved,
        createdAt: reviews.createdAt,
        productTitle: sql<string>`(select title from ${products} where ${products.id} = ${reviews.productId})`,
        userName: sql<string>`(select name from ${users} where ${users.id} = ${reviews.userId})`,
      })
        .from(reviews)
        .where(eq(reviews.isApproved, false))
        .orderBy(desc(reviews.createdAt))
        .limit(limit)
        .offset(offset),

      db.select({ count: sql<number>`count(*)` }).from(reviews).where(eq(reviews.isApproved, false)),
    ]);

    return { data: reviewList, total: Number(total[0].count) };
  },

  async approveReview(reviewId: string) {
    return reviewsService.approveReview(reviewId);
  },

  async rejectReview(reviewId: string) {
    return reviewsService.rejectReview(reviewId);
  },

  async updateStock(productId: string, stock: number) {
    const result = await db
      .update(products)
      .set({ stock, updatedAt: new Date() })
      .where(eq(products.id, productId))
      .returning({ id: products.id, stock: products.stock });
    return result[0];
  },

  // ─── Bulk Delete ────────────────────────────────────────────────────────────

  async bulkDeleteProducts(ids: string[]) {
    const archived = await db
      .update(products)
      .set({ isActive: false, updatedAt: new Date() })
      .where(inArray(products.id, ids))
      .returning({ id: products.id });
    return { archived: archived.length, ids: archived.map((item) => item.id) };
  },

  async bulkUpdateProductCategory(input: BulkCategoryInput) {
    const [targetCategory] = await db
      .select({ id: categories.id, name: categories.name, isActive: categories.isActive })
      .from(categories)
      .where(eq(categories.id, input.categoryId))
      .limit(1);

    if (!targetCategory || !targetCategory.isActive) {
      throw new ConflictError('Product category must exist and be active.');
    }

    const updated = await db
      .update(products)
      .set({ categoryId: targetCategory.id, updatedAt: new Date() })
      .where(inArray(products.id, input.ids))
      .returning({ id: products.id });

    return {
      updated: updated.length,
      ids: updated.map((item) => item.id),
      categoryId: targetCategory.id,
      categoryName: targetCategory.name,
    };
  },

  async bulkUpdateDiscount(input: BulkDiscountInput) {
    const chunkArray = <T,>(items: T[], size: number): T[][] => {
      const chunks: T[][] = [];
      for (let i = 0; i < items.length; i += size) {
        chunks.push(items.slice(i, i + size));
      }
      return chunks;
    };

    return db.transaction(async (tx) => {
      const conditions = [];

      if (input.scope === 'selected' && input.productIds) {
        conditions.push(inArray(products.id, input.productIds));
      } else if (input.scope === 'category' && input.categoryId) {
        // Include descendant subcategories so selecting a parent category updates its full subtree.
        const allCategories = await tx
          .select({ id: categories.id, parentId: categories.parentId })
          .from(categories);
        const childrenByParent = new Map<string, string[]>();
        for (const cat of allCategories) {
          if (!cat.parentId) continue;
          const list = childrenByParent.get(cat.parentId) ?? [];
          list.push(cat.id);
          childrenByParent.set(cat.parentId, list);
        }
        const categoryIds = [input.categoryId];
        for (let i = 0; i < categoryIds.length; i++) {
          const children = childrenByParent.get(categoryIds[i]);
          if (children) categoryIds.push(...children);
        }
        conditions.push(inArray(products.categoryId, categoryIds));
      }

      if (input.activeOnly) {
        conditions.push(eq(products.isActive, true));
      }

      const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
      const targetProducts = await tx
        .select({ id: products.id, price: products.price })
        .from(products)
        .where(whereClause);

      if (targetProducts.length === 0) {
        return {
          matchedProducts: 0,
          updatedProducts: 0,
          skippedProducts: 0,
          updatedVariants: 0,
          skippedVariants: 0,
        };
      }

      const targetProductIds = targetProducts.map((p) => p.id);
      const now = new Date();

      if (input.mode === 'clear') {
        let updatedVariants = 0;
        for (const idChunk of chunkArray(targetProductIds, 500)) {
          await tx
            .update(products)
            .set({ salePrice: null, updatedAt: now })
            .where(inArray(products.id, idChunk));
          const clearedVariants = await tx
            .update(productVariants)
            .set({ salePrice: null, salePriceMinor: null, updatedAt: now })
            .where(inArray(productVariants.productId, idChunk))
            .returning({ id: productVariants.id });
          updatedVariants += clearedVariants.length;
        }
        return {
          matchedProducts: targetProducts.length,
          updatedProducts: targetProducts.length,
          skippedProducts: 0,
          updatedVariants,
          skippedVariants: 0,
        };
      }

      const productUpdates: Array<{ id: string; salePrice: string }> = [];
      let skippedProducts = 0;
      for (const product of targetProducts) {
        const computed = computeBulkDiscountPrice(product.price, input.mode, input.value);
        if (computed.skipped || !computed.salePrice) {
          skippedProducts += 1;
        } else {
          productUpdates.push({ id: product.id, salePrice: computed.salePrice });
        }
      }

      const targetVariants: Array<{ id: string; price: string }> = [];
      for (const idChunk of chunkArray(targetProductIds, 500)) {
        const rows = await tx
          .select({ id: productVariants.id, price: productVariants.price })
          .from(productVariants)
          .where(inArray(productVariants.productId, idChunk));
        targetVariants.push(...rows);
      }

      const variantUpdates: Array<{ id: string; salePrice: string; salePriceMinor: number }> = [];
      let skippedVariants = 0;
      for (const variant of targetVariants) {
        const computed = computeBulkDiscountPrice(variant.price, input.mode, input.value);
        if (computed.skipped || !computed.salePrice || computed.salePriceMinor === null) {
          skippedVariants += 1;
        } else {
          variantUpdates.push({
            id: variant.id,
            salePrice: computed.salePrice,
            salePriceMinor: computed.salePriceMinor,
          });
        }
      }

      for (const chunk of chunkArray(productUpdates, 200)) {
        const saleCases = chunk.map((u) => sql`WHEN ${u.id}::uuid THEN ${u.salePrice}::numeric`);
        await tx
          .update(products)
          .set({
            salePrice: sql`CASE ${products.id} ${sql.join(saleCases, sql` `)} ELSE ${products.salePrice} END`,
            updatedAt: now,
          })
          .where(inArray(products.id, chunk.map((u) => u.id)));
      }

      for (const chunk of chunkArray(variantUpdates, 200)) {
        const saleCases = chunk.map((u) => sql`WHEN ${u.id}::uuid THEN ${u.salePrice}::numeric`);
        const minorCases = chunk.map((u) => sql`WHEN ${u.id}::uuid THEN ${u.salePriceMinor}::integer`);
        await tx
          .update(productVariants)
          .set({
            salePrice: sql`CASE ${productVariants.id} ${sql.join(saleCases, sql` `)} ELSE ${productVariants.salePrice} END`,
            salePriceMinor: sql`CASE ${productVariants.id} ${sql.join(minorCases, sql` `)} ELSE ${productVariants.salePriceMinor} END`,
            updatedAt: now,
          })
          .where(inArray(productVariants.id, chunk.map((u) => u.id)));
      }

      return {
        matchedProducts: targetProducts.length,
        updatedProducts: productUpdates.length,
        skippedProducts,
        updatedVariants: variantUpdates.length,
        skippedVariants,
      };
    });
  },

  async bulkDeleteCategories(ids: string[]) {
    const [productDependencies, childDependencies] = await Promise.all([
      db.select({ id: products.categoryId })
        .from(products)
        .where(and(inArray(products.categoryId, ids), eq(products.isActive, true))),
      db.select({ id: categories.parentId })
        .from(categories)
        .where(and(inArray(categories.parentId, ids), eq(categories.isActive, true))),
    ]);
    const blockedIds = new Set([
      ...productDependencies.map((item) => item.id).filter(Boolean),
      ...childDependencies.map((item) => item.id).filter(Boolean),
    ] as string[]);
    const eligibleIds = ids.filter((id) => !blockedIds.has(id));
    const archived = eligibleIds.length > 0
      ? await db.update(categories)
        .set({ isActive: false, updatedAt: new Date() })
        .where(inArray(categories.id, eligibleIds))
        .returning({ id: categories.id })
      : [];
    return {
      archived: archived.length,
      ids: archived.map((item) => item.id),
      failed: ids.filter((id) => blockedIds.has(id)).map((id) => ({
        id,
        reason: 'Category has active products or child categories.',
      })),
    };
  },

  async bulkDeleteUsers(ids: string[]) {
    const blocked = await db.update(users)
      .set({ isBlocked: true, updatedAt: new Date() })
      .where(and(inArray(users.id, ids), eq(users.role, 'customer')))
      .returning({ id: users.id });
    const blockedIds = new Set(blocked.map((item) => item.id));
    return {
      blocked: blocked.length,
      ids: [...blockedIds],
      failed: ids.filter((id) => !blockedIds.has(id)).map((id) => ({
        id,
        reason: 'Only customer accounts can be blocked by this bulk action.',
      })),
    };
  },

  async bulkDeleteOrders(ids: string[]) {
    const archived = await db.update(orders)
      .set({ isArchived: true, updatedAt: new Date() })
      .where(inArray(orders.id, ids))
      .returning({ id: orders.id });
    return { archived: archived.length, ids: archived.map((item) => item.id) };
  },

  // ─── Admin Categories ───────────────────────────────────────────────────────

  async getCategoriesAdmin(page: number, limit: number, search?: string) {
    const offset = (page - 1) * limit;
    const whereClause = search
      ? sql`(${categories.name} ilike ${'%' + search + '%'} or ${categories.slug} ilike ${'%' + search + '%'})`
      : undefined;

    const [data, total] = await Promise.all([
      db.select().from(categories).where(whereClause as any).orderBy(desc(categories.createdAt)).limit(limit).offset(offset),
      db.select({ count: sql<number>`count(*)` }).from(categories).where(whereClause as any),
    ]);
    return { data, total: Number(total[0].count) };
  },

  // ─── Admin Orders (server-side) ─────────────────────────────────────────────

  async getOrdersAdmin(page: number, limit: number, search?: string, status?: string, sortBy = 'createdAt', sortOrder: 'asc' | 'desc' = 'desc') {
    const offset = (page - 1) * limit;
    const conditions: any[] = [eq(orders.isArchived, false)];
    if (status) conditions.push(eq(orders.status, status as any));
    if (search) {
      conditions.push(
        sql`(${orders.orderNumber} ilike ${'%' + search + '%'})`
      );
    }
    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const sortCol = (orders as any)[sortBy] ?? orders.createdAt;
    const orderClause = sortOrder === 'asc' ? sql`${sortCol} asc` : sql`${sortCol} desc`;

    const [data, total] = await Promise.all([
      db.select().from(orders).where(whereClause).orderBy(orderClause).limit(limit).offset(offset),
      db.select({ count: sql<number>`count(*)` }).from(orders).where(whereClause),
    ]);

    const orderIds = data.map((o) => o.id);
    const itemsByOrderId = new Map<string, Array<{
      id: string;
      orderId: string;
      productTitle: string | null;
      quantity: number;
      skuSnapshot: string | null;
      variantSnapshot: Record<string, unknown> | null;
    }>>();

    if (orderIds.length > 0) {
      const orderItemRows = await db
        .select({
          id: orderItems.id,
          orderId: orderItems.orderId,
          productTitle: orderItems.productTitle,
          quantity: orderItems.quantity,
          skuSnapshot: orderItems.skuSnapshot,
          variantSnapshot: orderItems.variantSnapshot,
        })
        .from(orderItems)
        .where(inArray(orderItems.orderId, orderIds));

      for (const row of orderItemRows) {
        const list = itemsByOrderId.get(row.orderId) ?? [];
        list.push(row);
        itemsByOrderId.set(row.orderId, list);
      }
    }

    return {
      data: data.map((order) => ({
        ...order,
        items: itemsByOrderId.get(order.id) ?? [],
      })),
      total: Number(total[0].count),
    };
  },
};
