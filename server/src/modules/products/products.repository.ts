import { eq, and, gte, lte, ilike, or, sql, desc, asc, inArray, getTableColumns } from 'drizzle-orm';
import { db } from '../../infrastructure/database/db.js';
import {
  products,
  categories,
  productOptions,
  productOptionValues,
  productVariants,
  variantOptionValues,
  type Product,
  type NewProduct,
} from '../../infrastructure/database/schema/index.js';
import type { ProductQuery } from './products.schema.js';

type ProductWithVariantFlag = Product & { hasVariants: boolean };

const attachVariantFlags = async (productList: Product[]): Promise<ProductWithVariantFlag[]> => {
  if (productList.length === 0) return [];

  const optionOwners = await db
    .selectDistinct({ productId: productOptions.productId })
    .from(productOptions)
    .where(inArray(productOptions.productId, productList.map((product) => product.id)));
  const productsWithOptions = new Set(optionOwners.map(({ productId }) => productId));

  return productList.map((product) => ({
    ...product,
    hasVariants: product.productType === 'variable' || productsWithOptions.has(product.id),
  }));
};

export const productsRepository = {
  async getCategorySnapshot(categoryId: string | null) {
    if (!categoryId) return { id: null, name: 'Unknown / uncategorized' };
    const [category] = await db.select({ id: categories.id, name: categories.name })
      .from(categories).where(eq(categories.id, categoryId)).limit(1);
    return category ?? { id: null, name: 'Unknown / uncategorized' };
  },

  async findMany(query: ProductQuery): Promise<{ data: ProductWithVariantFlag[]; total: number }> {
    const {
      page,
      limit,
      search,
      categoryId,
      minPrice,
      maxPrice,
      brand,
      minRating,
      inStock,
      isFeatured,
      isNewArrival,
      isBestSeller,
      sortBy,
    } = query;
    const offset = (page - 1) * limit;

    const conditions = [eq(products.isActive, true)];

    if (search) {
      conditions.push(
        or(
          ilike(products.title, `%${search}%`),
          ilike(products.description ?? sql`''`, `%${search}%`),
          ilike(products.brand ?? sql`''`, `%${search}%`)
        )!
      );
    }
    if (categoryId) {
      const allCategories = await db
        .select({ id: categories.id, parentId: categories.parentId, slug: categories.slug })
        .from(categories)
        .where(eq(categories.isActive, true));

      const childrenByParent = new Map<string, string[]>();
      for (const cat of allCategories) {
        if (!cat.parentId) continue;
        const list = childrenByParent.get(cat.parentId) ?? [];
        list.push(cat.id);
        childrenByParent.set(cat.parentId, list);
      }

      const categoryIds = new Set<string>([categoryId]);
      const queue = [categoryId];
      for (let i = 0; i < queue.length; i++) {
        const children = childrenByParent.get(queue[i]);
        if (!children) continue;
        for (const childId of children) {
          if (!categoryIds.has(childId)) {
            categoryIds.add(childId);
            queue.push(childId);
          }
        }
      }

      if (categoryIds.size > 1) {
        conditions.push(inArray(products.categoryId, [...categoryIds]));
      } else {
        conditions.push(eq(products.categoryId, categoryId));
      }
    }
    if (minPrice !== undefined) conditions.push(gte(products.price, String(minPrice)));
    if (maxPrice !== undefined) conditions.push(lte(products.price, String(maxPrice)));
    if (brand) conditions.push(ilike(products.brand ?? sql`''`, `%${brand}%`));
    if (minRating !== undefined) conditions.push(gte(products.avgRating, String(minRating)));
    if (inStock) conditions.push(gte(products.stock, 1));
    if (isFeatured) conditions.push(eq(products.isFeatured, true));
    if (isNewArrival) conditions.push(eq(products.isNewArrival, true));
    if (isBestSeller) conditions.push(eq(products.isBestSeller, true));

    const whereClause = and(...conditions);

    const categoryPriority = sql<number>`
      CASE
        WHEN ${categories.slug} = 'full-frame-mirrorless-cameras' THEN 1
        WHEN ${categories.slug} IN ('aps-c-mirrorless-cameras', 'cinema-broadcast-cameras') THEN 2
        WHEN ${categories.slug} IN ('sony-fe-lenses', 'canon-rf-lenses', 'cinema-prime-lenses') THEN 3
        WHEN ${categories.slug} IN ('sony-aps-c-lenses', 'canon-rf-s-lenses') THEN 4
        WHEN ${categories.slug} = 'dslr-cameras' THEN 5
        WHEN ${categories.slug} = 'canon-ef-lenses' THEN 6
        WHEN ${categories.slug} = 'compact-vlog-cameras' THEN 7
        WHEN ${categories.slug} IN ('dji-action-series', 'dji-pocket-series', 'action-pocket-cameras') THEN 8
        WHEN ${categories.slug} IN ('dji-om-series', 'dji-ronin-stabilizers', 'gimbals-stabilizers') THEN 9
        WHEN ${categories.slug} IN (
          'batteries-chargers-grips',
          'memory-cards-readers',
          'camera-microphones',
          'photo-printers-consumables',
          'lens-converters-adapters',
          'camera-accessories-media'
        ) THEN 10
        ELSE 11
      END
    `;

    let orderClauses;
    switch (sortBy) {
      case 'price_asc':
        orderClauses = [asc(products.price), desc(products.id)];
        break;
      case 'price_desc':
        orderClauses = [desc(products.price), desc(products.id)];
        break;
      case 'rating':
        orderClauses = [desc(products.avgRating), desc(products.id)];
        break;
      case 'popular':
        orderClauses = [desc(products.reviewCount), desc(products.id)];
        break;
      case 'newest':
        orderClauses = [desc(products.createdAt), desc(products.id)];
        break;
      case 'featured':
      default:
        orderClauses = [
          asc(categoryPriority),
          desc(products.isFeatured),
          desc(products.createdAt),
          desc(products.id),
        ];
        break;
    }

    const [data, countResult] = await Promise.all([
      db
        .select(getTableColumns(products))
        .from(products)
        .leftJoin(categories, eq(products.categoryId, categories.id))
        .where(whereClause)
        .orderBy(...orderClauses)
        .limit(limit)
        .offset(offset),
      db.select({ count: sql<number>`count(*)` }).from(products).where(whereClause),
    ]);

    return { data: await attachVariantFlags(data), total: Number(countResult[0].count) };
  },

  async findBySlug(slug: string, activeOnly = true): Promise<Product | undefined> {
    const conditions = [eq(products.slug, slug)];
    if (activeOnly) conditions.push(eq(products.isActive, true));
    const result = await db.select().from(products).where(and(...conditions)).limit(1);
    return result[0];
  },

  async findBySlugWithVariants(slug: string, activeOnly = true) {
    const product = await this.findBySlug(slug, activeOnly);
    if (!product) return undefined;
    const variantsData = await this.getOptionsAndVariants(product.id);
    return {
      ...product,
      ...variantsData,
    };
  },

  async findById(id: string, activeOnly = false): Promise<Product | undefined> {
    const conditions = [eq(products.id, id)];
    if (activeOnly) conditions.push(eq(products.isActive, true));
    const result = await db.select().from(products).where(and(...conditions)).limit(1);
    return result[0];
  },

  async findByIdWithVariants(id: string, activeOnly = false) {
    const product = await this.findById(id, activeOnly);
    if (!product) return undefined;
    const variantsData = await this.getOptionsAndVariants(product.id);
    return {
      ...product,
      ...variantsData,
    };
  },

  async findBySku(sku: string): Promise<Product | undefined> {
    const result = await db.select().from(products).where(eq(products.sku, sku)).limit(1);
    return result[0];
  },

  async create(data: NewProduct): Promise<Product> {
    const result = await db.insert(products).values(data).returning();
    const product = result[0];

    // Automatically create a default variant for this product
    const priceMinor = Math.round(Number(product.price) * 100);
    const salePriceMinor = product.salePrice ? Math.round(Number(product.salePrice) * 100) : null;
    await db.insert(productVariants).values({
      productId: product.id,
      sku: product.sku,
      barcode: product.barcode,
      price: product.price,
      salePrice: product.salePrice,
      priceMinor,
      salePriceMinor,
      stockQuantity: product.stock,
      lowStockThreshold: product.lowStockThreshold,
      isActive: product.isActive,
      optionCombinationKey: 'default',
    }).onConflictDoNothing();

    return product;
  },

  async update(id: string, data: Partial<NewProduct>): Promise<Product> {
    return db.transaction(async (tx) => {
      const result = await tx
        .update(products)
        .set({ ...data, updatedAt: new Date() })
        .where(eq(products.id, id))
        .returning();
      const updated = result[0];

      if (updated && updated.productType === 'simple') {
        await tx.delete(productOptions).where(eq(productOptions.productId, id));

        const priceMinor = Math.round(Number(updated.price) * 100);
        const salePriceMinor = updated.salePrice ? Math.round(Number(updated.salePrice) * 100) : null;
        const [defaultVar] = await tx
          .select()
          .from(productVariants)
          .where(and(eq(productVariants.productId, id), eq(productVariants.optionCombinationKey, 'default')))
          .limit(1);

        // Archive any active non-default variants and release SKU if it matches parent SKU
        await tx
          .update(productVariants)
          .set({
            sku: sql`CASE WHEN ${productVariants.sku} = ${updated.sku} THEN left(${productVariants.sku} || '__arch_' || left(${productVariants.id}::text, 6), 100) ELSE ${productVariants.sku} END`,
            isActive: false,
            updatedAt: new Date(),
          })
          .where(and(
            eq(productVariants.productId, id),
            sql`${productVariants.optionCombinationKey} <> 'default'`
          ));

        if (defaultVar) {
          await tx
            .update(productVariants)
            .set({
              sku: updated.sku,
              barcode: updated.barcode,
              price: updated.price,
              salePrice: updated.salePrice,
              priceMinor,
              salePriceMinor,
              stockQuantity: updated.stock,
              lowStockThreshold: updated.lowStockThreshold,
              isActive: updated.isActive,
              updatedAt: new Date(),
            })
            .where(eq(productVariants.id, defaultVar.id));
        } else {
          await tx.insert(productVariants).values({
            productId: id,
            sku: updated.sku,
            barcode: updated.barcode,
            price: updated.price,
            salePrice: updated.salePrice,
            priceMinor,
            salePriceMinor,
            stockQuantity: updated.stock,
            lowStockThreshold: updated.lowStockThreshold,
            image: null,
            isActive: updated.isActive,
            optionCombinationKey: 'default',
          });
        }
      }

      return updated;
    });
  },

  async decrementStock(id: string, quantity: number): Promise<void> {
    await db
      .update(products)
      .set({ stock: sql`${products.stock} - ${quantity}`, updatedAt: new Date() })
      .where(eq(products.id, id));
  },

  async updateRating(id: string, avgRating: number, reviewCount: number): Promise<void> {
    await db
      .update(products)
      .set({ avgRating: String(avgRating), reviewCount, updatedAt: new Date() })
      .where(eq(products.id, id));
  },

  async delete(id: string): Promise<void> {
    await db.delete(products).where(eq(products.id, id));
  },

  async softDelete(id: string): Promise<Product> {
    const result = await db
      .update(products)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(products.id, id))
      .returning();
    return result[0];
  },

  async reactivate(id: string): Promise<Product> {
    const result = await db
      .update(products)
      .set({ isActive: true, updatedAt: new Date() })
      .where(eq(products.id, id))
      .returning();
    return result[0];
  },

  async findAllAdmin(page: number, limit: number, search?: string, isActive?: boolean, categoryId?: string, sortBy?: string, sortOrder?: 'asc' | 'desc') {
    const offset = (page - 1) * limit;
    const conditions = [];
    if (search) {
      conditions.push(or(ilike(products.title, `%${search}%`), ilike(products.sku, `%${search}%`))!);
    }
    if (isActive !== undefined) {
      conditions.push(eq(products.isActive, isActive));
    }
    if (categoryId) {
      conditions.push(eq(products.categoryId, categoryId));
    }
    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
    
    let orderCol = products.createdAt;
    if (sortBy === 'title') orderCol = products.title as any;
    if (sortBy === 'price') orderCol = products.price as any;
    if (sortBy === 'stock') orderCol = products.stock as any;
    if (sortBy === 'isActive') orderCol = products.isActive as any;
    
    const orderClause = sortOrder === 'asc' ? asc(orderCol) : desc(orderCol);

    const [data, countResult] = await Promise.all([
      db.select().from(products).where(whereClause).orderBy(orderClause).limit(limit).offset(offset),
      db.select({ count: sql<number>`count(*)` }).from(products).where(whereClause),
    ]);
    return { data, total: Number(countResult[0].count) };
  },

  async findFeatured(limit = 8): Promise<ProductWithVariantFlag[]> {
    const featuredProducts = await db.select().from(products)
      .where(and(eq(products.isFeatured, true), eq(products.isActive, true)))
      .orderBy(desc(products.createdAt))
      .limit(limit);
    return attachVariantFlags(featuredProducts);
  },

  async findLowStock(threshold = 5): Promise<Product[]> {
    return db.select().from(products)
      .where(and(lte(products.stock, threshold), eq(products.isActive, true)))
      .orderBy(asc(products.stock));
  },

  async bulkDelete(ids: string[]): Promise<void> {
    if (!ids || ids.length === 0) return;
    await db.update(products).set({ isActive: false, updatedAt: new Date() }).where(inArray(products.id, ids));
  },

  // ─── Variants & Options ──────────────────────────────────────────────────────

  async getOptionsAndVariants(productId: string) {
    const options = await db
      .select()
      .from(productOptions)
      .where(eq(productOptions.productId, productId))
      .orderBy(asc(productOptions.displayOrder));
    const optionIds = options.map((o) => o.id);

    const values = optionIds.length > 0
      ? await db
          .select()
          .from(productOptionValues)
          .where(inArray(productOptionValues.optionId, optionIds))
          .orderBy(asc(productOptionValues.displayOrder))
      : [];

    const variants = await db
      .select()
      .from(productVariants)
      .where(eq(productVariants.productId, productId))
      .orderBy(asc(productVariants.createdAt));
    const variantIds = variants.map((v) => v.id);

    const mappings = variantIds.length > 0
      ? await db
          .select()
          .from(variantOptionValues)
          .where(inArray(variantOptionValues.variantId, variantIds))
      : [];

    const variantsWithMappings = variants.map((v) => ({
      ...v,
      optionValues: mappings.filter((m) => m.variantId === v.id).map((m) => m.optionValueId),
    }));

    const visibleVariants = options.length > 0
      ? variantsWithMappings.filter((v) => v.optionValues.length > 0)
      : variantsWithMappings.filter((v) => v.optionCombinationKey === 'default');

    return {
      options: options.map((opt) => ({
        ...opt,
        values: values.filter((v) => v.optionId === opt.id),
      })),
      variants: visibleVariants,
    };
  },

  async saveOptionsAndVariants(
    productId: string,
    optionsData: Array<{
      name: string;
      displayOrder?: number;
      values: Array<{ label: string; colorSwatch?: string; displayOrder?: number }>;
    }>,
    variantsData: Array<{
      id?: string;
      sku: string;
      barcode?: string | null;
      price: number;
      salePrice?: number | null;
      stockQuantity: number;
      lowStockThreshold?: number;
      image?: string | null;
      isActive?: boolean;
      optionCombinationKey: string;
      optionValueLabels?: Array<{ optionName: string; valueLabel: string }>;
    }>
  ) {
    return db.transaction(async (tx) => {
      const [product] = await tx.select().from(products).where(eq(products.id, productId)).limit(1);
      if (!product) return;

      // 1. Delete existing options and option values (cascades to variantOptionValues)
      await tx.delete(productOptions).where(eq(productOptions.productId, productId));

      const existingVariants = await tx
        .select()
        .from(productVariants)
        .where(eq(productVariants.productId, productId));

      // Simple Product Mode: archive non-default variants (preserve for historical order_items FK)
      // and ensure an active 'default' variant matches the parent product fields.
      if (optionsData.length === 0) {
        const nonDefaultVariants = existingVariants.filter((v) => v.optionCombinationKey !== 'default');
        for (const v of nonDefaultVariants) {
          const archivedSku = v.sku === product.sku
            ? `${v.sku}__arch_${v.id.slice(0, 6)}`.slice(0, 100)
            : v.sku;
          await tx
            .update(productVariants)
            .set({
              sku: archivedSku,
              isActive: false,
              updatedAt: new Date(),
            })
            .where(eq(productVariants.id, v.id));
        }

        const priceMinor = Math.round(Number(product.price) * 100);
        const salePriceMinor = product.salePrice ? Math.round(Number(product.salePrice) * 100) : null;
        const defaultVariant = existingVariants.find((v) => v.optionCombinationKey === 'default');

        if (defaultVariant) {
          await tx.delete(variantOptionValues).where(eq(variantOptionValues.variantId, defaultVariant.id));
          await tx
            .update(productVariants)
            .set({
              sku: product.sku,
              barcode: product.barcode,
              price: product.price,
              salePrice: product.salePrice,
              priceMinor,
              salePriceMinor,
              stockQuantity: product.stock,
              lowStockThreshold: product.lowStockThreshold,
              image: null,
              isActive: product.isActive,
              updatedAt: new Date(),
            })
            .where(eq(productVariants.id, defaultVariant.id));
        } else {
          await tx.insert(productVariants).values({
            productId,
            sku: product.sku,
            barcode: product.barcode,
            price: product.price,
            salePrice: product.salePrice,
            priceMinor,
            salePriceMinor,
            stockQuantity: product.stock,
            lowStockThreshold: product.lowStockThreshold,
            image: null,
            isActive: product.isActive,
            optionCombinationKey: 'default',
          });
        }

        await tx
          .update(products)
          .set({ productType: 'simple', updatedAt: new Date() })
          .where(eq(products.id, productId));
        return;
      }

      // 2. Variable Product Mode: insert new options and values
      const labelToValueId = new Map<string, { optionId: string; valueId: string }>();

      for (let i = 0; i < optionsData.length; i++) {
        const opt = optionsData[i];
        const normalizedKey = opt.name.trim().toLowerCase().replace(/\s+/g, '-');
        const [insertedOpt] = await tx
          .insert(productOptions)
          .values({
            productId,
            name: opt.name.trim(),
            normalizedKey,
            displayOrder: opt.displayOrder ?? i,
          })
          .returning();

        for (let j = 0; j < opt.values.length; j++) {
          const val = opt.values[j];
          const normalizedVal = val.label.trim().toLowerCase().replace(/\s+/g, '-');
          const [insertedVal] = await tx
            .insert(productOptionValues)
            .values({
              optionId: insertedOpt.id,
              label: val.label.trim(),
              normalizedValue: normalizedVal,
              displayOrder: val.displayOrder ?? j,
              colorSwatch: val.colorSwatch ?? null,
            })
            .returning();

          labelToValueId.set(
            `${opt.name.trim().toLowerCase()}:::${val.label.trim().toLowerCase()}`,
            { optionId: insertedOpt.id, valueId: insertedVal.id }
          );
        }
      }

      // 3. Upsert submitted variants (match by id, then optionCombinationKey, then non-default sku)
      const existingById = new Map(existingVariants.map((v) => [v.id, v]));
      const existingNonDefaultBySku = new Map(
        existingVariants
          .filter((v) => v.optionCombinationKey !== 'default')
          .map((v) => [v.sku, v])
      );
      const existingBySku = new Map(existingVariants.map((v) => [v.sku, v]));
      const existingByCombo = new Map(
        existingVariants
          .filter((v) => v.optionCombinationKey !== 'default')
          .map((v) => [v.optionCombinationKey, v])
      );

      const matchedVariantTargets = new Map<number, typeof existingVariants[number]>();
      const keptExistingIds = new Set<string>();

      variantsData.forEach((v, idx) => {
        const idMatch = v.id ? existingById.get(v.id) : undefined;
        const match =
          (idMatch && idMatch.optionCombinationKey !== 'default' ? idMatch : undefined) ??
          existingByCombo.get(v.optionCombinationKey) ??
          existingNonDefaultBySku.get(v.sku);
        if (match && !keptExistingIds.has(match.id)) {
          matchedVariantTargets.set(idx, match);
          keptExistingIds.add(match.id);
        }
      });

      // Deactivate any unreferenced existing variants (including 'default' and removed combos)
      // and free up SKUs so newly assigned SKUs never violate uniqueness.
      const submittedSkus = new Set(variantsData.map((v) => v.sku));
      for (const oldVar of existingVariants) {
        if (!keptExistingIds.has(oldVar.id)) {
          const safeSku = submittedSkus.has(oldVar.sku)
            ? `${oldVar.sku}__arch_${oldVar.id.slice(0, 6)}`.slice(0, 100)
            : oldVar.sku;
          await tx
            .update(productVariants)
            .set({
              sku: safeSku,
              isActive: false,
              updatedAt: new Date(),
            })
            .where(eq(productVariants.id, oldVar.id));
        }
      }

      const activeSavedVariants: Array<{ price: number; salePrice: number | null; stockQuantity: number }> = [];

      for (let idx = 0; idx < variantsData.length; idx++) {
        const v = variantsData[idx];
        const priceMinor = Math.round(Number(v.price) * 100);
        const salePriceMinor = v.salePrice ? Math.round(Number(v.salePrice) * 100) : null;
        const normalizedImage = v.image && v.image.trim() !== '' ? v.image.trim() : null;
        const isActive = v.isActive ?? true;
        const existing = matchedVariantTargets.get(idx);

        // If another kept row temporarily holds v.sku, release it before updating
        const skuHolder = existingBySku.get(v.sku);
        if (skuHolder && (!existing || skuHolder.id !== existing.id) && keptExistingIds.has(skuHolder.id)) {
          await tx
            .update(productVariants)
            .set({ sku: `${skuHolder.sku}__tmp_${skuHolder.id.slice(0, 6)}`.slice(0, 100) })
            .where(eq(productVariants.id, skuHolder.id));
        }

        let variantId: string;
        if (existing) {
          const [updated] = await tx
            .update(productVariants)
            .set({
              sku: v.sku,
              barcode: v.barcode ?? null,
              price: String(v.price),
              salePrice: v.salePrice ? String(v.salePrice) : null,
              priceMinor,
              salePriceMinor,
              stockQuantity: v.stockQuantity,
              lowStockThreshold: v.lowStockThreshold ?? 5,
              image: normalizedImage,
              isActive,
              optionCombinationKey: v.optionCombinationKey,
              updatedAt: new Date(),
            })
            .where(eq(productVariants.id, existing.id))
            .returning();
          variantId = updated.id;
          await tx.delete(variantOptionValues).where(eq(variantOptionValues.variantId, variantId));
        } else {
          const [inserted] = await tx
            .insert(productVariants)
            .values({
              productId,
              sku: v.sku,
              barcode: v.barcode ?? null,
              price: String(v.price),
              salePrice: v.salePrice ? String(v.salePrice) : null,
              priceMinor,
              salePriceMinor,
              stockQuantity: v.stockQuantity,
              lowStockThreshold: v.lowStockThreshold ?? 5,
              image: normalizedImage,
              isActive,
              optionCombinationKey: v.optionCombinationKey,
            })
            .returning();
          variantId = inserted.id;
        }

        if (isActive) {
          activeSavedVariants.push({
            price: Number(v.price),
            salePrice: v.salePrice != null ? Number(v.salePrice) : null,
            stockQuantity: v.stockQuantity,
          });
        }

        if (v.optionValueLabels && v.optionValueLabels.length > 0) {
          for (const pair of v.optionValueLabels) {
            const key = `${pair.optionName.trim().toLowerCase()}:::${pair.valueLabel.trim().toLowerCase()}`;
            const target = labelToValueId.get(key);
            if (target) {
              await tx
                .insert(variantOptionValues)
                .values({
                  variantId,
                  optionId: target.optionId,
                  optionValueId: target.valueId,
                })
                .onConflictDoNothing();
            }
          }
        }
      }

      // 4. Update product aggregate stock, lowest price, and productType from active variants
      const totalStock = activeSavedVariants.reduce((sum, v) => sum + v.stockQuantity, 0);
      if (activeSavedVariants.length > 0) {
        const lowestVariant = activeSavedVariants.reduce((best, curr) => {
          const bestEff = best.salePrice ?? best.price;
          const currEff = curr.salePrice ?? curr.price;
          return currEff < bestEff ? curr : best;
        }, activeSavedVariants[0]);

        await tx
          .update(products)
          .set({
            productType: 'variable',
            stock: totalStock,
            price: String(lowestVariant.price),
            salePrice: lowestVariant.salePrice != null ? String(lowestVariant.salePrice) : null,
            updatedAt: new Date(),
          })
          .where(eq(products.id, productId));
      } else {
        await tx
          .update(products)
          .set({
            productType: 'variable',
            stock: 0,
            updatedAt: new Date(),
          })
          .where(eq(products.id, productId));
      }
    });
  },

  async findVariantById(variantId: string) {
    const result = await db.select().from(productVariants).where(eq(productVariants.id, variantId)).limit(1);
    return result[0];
  },
};
