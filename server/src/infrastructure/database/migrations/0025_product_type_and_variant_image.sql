ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "product_type" varchar(20) DEFAULT 'simple' NOT NULL;
ALTER TABLE "product_variants" ADD COLUMN IF NOT EXISTS "image" varchar(2048);

UPDATE "products" p
SET "product_type" = 'variable'
WHERE EXISTS (
  SELECT 1 FROM "product_options" po WHERE po.product_id = p.id
);
