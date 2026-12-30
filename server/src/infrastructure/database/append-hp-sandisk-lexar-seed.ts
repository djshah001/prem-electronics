/**
 * Standalone non-destructive seed script containing ONLY verified Indian-market
 * HP (USB Pen Drives), SanDisk (USB Pen Drives & full-size SDXC Camera Memory Cards),
 * and Lexar (full-size SDXC Camera Memory Cards only) products (79 products total).
 *
 * Strict format compliance:
 * - Only two product types: USB Pen Drives & Standard full-size SDXC Memory Cards (64GB+).
 * - Zero microSD / microSDXC / SDHC (<=32GB) / CFexpress / Portable SSDs / card readers.
 * - Zero Lexar USB drives; zero HP microSDXC cards with adapters.
 *
 * Reuses `Camera Accessories & Media` (`camera-accessories-media`) and its existing
 * `Memory Cards & Readers` (`memory-cards-readers`) subcategory, and creates one new
 * subcategory `USB Pen Drives` (`usb-pen-drives`) via ON CONFLICT DO NOTHING so all
 * existing seed files, categories, products, users, and orders remain untouched.
 *
 * Run from `server/`:
 *   npx tsx src/infrastructure/database/append-hp-sandisk-lexar-seed.ts
 */
import { eq } from 'drizzle-orm';
import logger from '../../core/logger/logger.js';
import { db, pool } from './db.js';
import { categories, products, productVariants } from './schema/index.js';
import { consolidateSplitVariants } from './variantAuditConsolidator.js';

const toAttrs = (obj: Record<string, string>): Array<{ name: string; value: string }> =>
  Object.entries(obj).map(([name, value]) => ({ name, value: String(value) }));

interface SeedProductInput {
  title: string;
  slug: string;
  sku: string;
  description: string;
  price: string;
  salePrice: string | null;
  stock: number;
  lowStockThreshold: number;
  images: string[];
  tags: string[];
  attributes: Array<{ name: string; value: string }>;
  brand: string;
  hsnCode: string;
  gstRateBps: number;
  categorySlug: string;
  isActive: boolean;
  isFeatured: boolean;
  isNewArrival: boolean;
  isBestSeller: boolean;
  barcode: string;
}

const slugify = (text: string): string =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

async function seedHpSandiskLexar() {
  logger.info(
    '🌱 Starting standalone seed for HP (USB Pen Drives), SanDisk (USB Pen Drives & SDXC), and Lexar (SDXC)...',
  );

  // ─── 1. Ensure Parent Category & Subcategories Exist (Non-Destructive) ──
  const requiredParent = {
    name: 'Camera Accessories & Media',
    slug: 'camera-accessories-media',
    description:
      'CFexpress & UHS-II memory cards, batteries, chargers, grips, flashes, lighting, tripods, microphones, and USB flash drives',
    bannerImage: 'https://images.unsplash.com/photo-1542038784456-1ea8e935640e?w=1200',
  };

  const requiredSubCategories = [
    {
      name: 'Memory Cards & Readers',
      slug: 'memory-cards-readers',
      parentSlug: 'camera-accessories-media',
      description: 'CFexpress, SDXC UHS-I / UHS-II memory cards, and high-speed card readers',
      bannerImage: 'https://images.unsplash.com/photo-1542038784456-1ea8e935640e?w=1200',
    },
    {
      name: 'USB Pen Drives',
      slug: 'usb-pen-drives',
      parentSlug: 'camera-accessories-media',
      description:
        'High-speed USB 2.0, USB 3.0, USB 3.2 Gen 1, dual Type-C OTG, and Lightning flash drives for media backup and workflow transfer',
      bannerImage: 'https://images.unsplash.com/photo-1588508065123-287b28e013da?w=1200',
    },
  ];

  await db.insert(categories).values(requiredParent).onConflictDoNothing();
  await db
    .insert(categories)
    .values(requiredSubCategories.map(({ parentSlug: _parentSlug, ...rest }) => rest))
    .onConflictDoNothing();

  const allCategories = await db.select().from(categories);
  const categoryBySlug = new Map(allCategories.map((c) => [c.slug, c]));

  for (const sub of requiredSubCategories) {
    const child = categoryBySlug.get(sub.slug);
    const parent = categoryBySlug.get(sub.parentSlug);
    if (child && parent && !child.parentId) {
      await db.update(categories).set({ parentId: parent.id }).where(eq(categories.id, child.id));
    }
  }

  // ─── 2. Vetted Category Image Sets & Product Builder Helper ───────────────
  const CATEGORY_ANGLES: Record<string, string[]> = {
    'memory-cards-readers': [
      'https://images.unsplash.com/photo-1542038784456-1ea8e935640e?w=800',
      'https://images.unsplash.com/photo-1628191010210-a59de33e5941?w=800',
      'https://images.unsplash.com/photo-1588508065123-287b28e013da?w=800',
      'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800',
    ],
    'usb-pen-drives': [
      'https://images.unsplash.com/photo-1588508065123-287b28e013da?w=800',
      'https://images.unsplash.com/photo-1628191010210-a59de33e5941?w=800',
      'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800',
      'https://images.unsplash.com/photo-1542038784456-1ea8e935640e?w=800',
    ],
  };

  let barcodeSeq = 890202690001;
  const nextBarcode = () => String(barcodeSeq++);

  const makeProduct = (opts: {
    title: string;
    sku: string;
    price: string;
    salePrice?: string | null;
    brand: 'HP' | 'SanDisk' | 'Lexar';
    categorySlug: 'usb-pen-drives' | 'memory-cards-readers';
    description: string;
    attrs: Record<string, string>;
    tags?: string[];
    stock?: number;
    isFeatured?: boolean;
    isNewArrival?: boolean;
    isBestSeller?: boolean;
  }): SeedProductInput => ({
    title: opts.title,
    slug: slugify(`${opts.title}-${opts.sku}`),
    sku: opts.sku,
    description: opts.description,
    price: opts.price,
    salePrice: opts.salePrice ?? null,
    stock: opts.stock ?? 25,
    lowStockThreshold: 5,
    images: CATEGORY_ANGLES[opts.categorySlug],
    tags: opts.tags ?? [opts.brand.toLowerCase(), opts.categorySlug, opts.sku.toLowerCase()],
    attributes: toAttrs({
      Brand: opts.brand,
      SKU: opts.sku,
      ...opts.attrs,
    }),
    brand: opts.brand,
    hsnCode: '85235100',
    gstRateBps: 1800,
    categorySlug: opts.categorySlug,
    isActive: true,
    isFeatured: opts.isFeatured ?? false,
    isNewArrival: opts.isNewArrival ?? false,
    isBestSeller: opts.isBestSeller ?? false,
    barcode: nextBarcode(),
  });

  // ─── 3. Product Catalog Definitions (79 Verified Products) ────────────────
  const rawProducts: SeedProductInput[] = [
    // =========================================================================
    // A. HP USB PEN DRIVES (12 Products — Verified India Stock)
    // =========================================================================
    makeProduct({
      title: 'HP v236w 32GB USB 2.0 Metal Pen Drive',
      sku: 'HP-V236W-32GB',
      brand: 'HP',
      categorySlug: 'usb-pen-drives',
      price: '925',
      salePrice: '719',
      stock: 40,
      description:
        'Compact capless HP v236w 32GB metallic USB 2.0 flash drive with integrated key-ring loop, durable brushed steel housing, and shock-resistant portability for documents and photos.',
      attrs: {
        ProductType: 'USB Pen Drive',
        Capacity: '32GB',
        Interface: 'USB 2.0 Type-A',
        BodyMaterial: 'Brushed Metal Housing',
        Warranty: '2 Years HP Flash India Warranty',
      },
      tags: ['hp', 'v236w', 'usb-pen-drive', '32gb', 'usb-2.0', 'metal'],
      isBestSeller: true,
    }),
    makeProduct({
      title: 'HP v236w 64GB USB 2.0 Metal Pen Drive',
      sku: 'HP-V236W-64GB',
      brand: 'HP',
      categorySlug: 'usb-pen-drives',
      price: '1500',
      salePrice: '829',
      stock: 35,
      description:
        'Rugged HP v236w 64GB USB 2.0 flash drive built in a sleek metallic frame with integrated lanyard hook for everyday file transfers, client deliverables, and portable backups.',
      attrs: {
        ProductType: 'USB Pen Drive',
        Capacity: '64GB',
        Interface: 'USB 2.0 Type-A',
        BodyMaterial: 'Brushed Metal Housing',
        Warranty: '2 Years HP Flash India Warranty',
      },
      tags: ['hp', 'v236w', 'usb-pen-drive', '64gb', 'usb-2.0', 'metal'],
      isBestSeller: true,
    }),
    makeProduct({
      title: 'HP v236w 128GB USB 2.0 Metal Pen Drive',
      sku: 'HP-V236W-128GB',
      brand: 'HP',
      categorySlug: 'usb-pen-drives',
      price: '3200',
      salePrice: '1359',
      stock: 28,
      description:
        'High-capacity 128GB HP v236w metal USB 2.0 flash drive delivering reliable capless storage for large photo archives, presentations, and audio/video deliverables.',
      attrs: {
        ProductType: 'USB Pen Drive',
        Capacity: '128GB',
        Interface: 'USB 2.0 Type-A',
        BodyMaterial: 'Brushed Metal Housing',
        Warranty: '2 Years HP Flash India Warranty',
      },
      tags: ['hp', 'v236w', 'usb-pen-drive', '128gb', 'usb-2.0', 'metal'],
    }),
    makeProduct({
      title: 'HP v222w 32GB Mini Metal USB 2.0 Pen Drive',
      sku: 'HP-V222W-32GB',
      brand: 'HP',
      categorySlug: 'usb-pen-drives',
      price: '639',
      salePrice: null,
      stock: 35,
      description:
        'Ultra-miniature HP v222w 32GB metal USB 2.0 flash drive featuring a low-profile capless metallic casing designed to stay sleek on notebooks and media players.',
      attrs: {
        ProductType: 'USB Pen Drive',
        Capacity: '32GB',
        Interface: 'USB 2.0 Type-A',
        FormFactor: 'Ultra-Compact Mini Metal',
        Warranty: '2 Years HP Flash India Warranty',
      },
      tags: ['hp', 'v222w', 'usb-pen-drive', '32gb', 'mini', 'usb-2.0'],
    }),
    makeProduct({
      title: 'HP v222w 64GB Mini Metal USB 2.0 Pen Drive',
      sku: 'HP-V222W-64GB',
      brand: 'HP',
      categorySlug: 'usb-pen-drives',
      price: '759',
      salePrice: null,
      stock: 30,
      description:
        'Pocket-sized HP v222w 64GB mini metal USB 2.0 pen drive combining scratch-resistant metallic construction with dependable plug-and-play file storage.',
      attrs: {
        ProductType: 'USB Pen Drive',
        Capacity: '64GB',
        Interface: 'USB 2.0 Type-A',
        FormFactor: 'Ultra-Compact Mini Metal',
        Warranty: '2 Years HP Flash India Warranty',
      },
      tags: ['hp', 'v222w', 'usb-pen-drive', '64gb', 'mini', 'usb-2.0'],
    }),
    makeProduct({
      title: 'HP x740w 32GB USB 3.1 Metal Pen Drive',
      sku: 'HP-X740W-32GB',
      brand: 'HP',
      categorySlug: 'usb-pen-drives',
      price: '899',
      salePrice: null,
      stock: 25,
      description:
        'Sleek titanium-finish HP x740w 32GB USB 3.1 pen drive engineered for high-speed data transfer with a detachable loop clip for easy keychain carry.',
      attrs: {
        ProductType: 'USB Pen Drive',
        Capacity: '32GB',
        Interface: 'USB 3.1 Gen 1 / USB 3.0 Type-A',
        BodyMaterial: 'Metallic Housing',
        Warranty: '2 Years HP Flash India Warranty',
      },
      tags: ['hp', 'x740w', 'usb-pen-drive', '32gb', 'usb-3.1'],
    }),
    makeProduct({
      title: 'HP x740w 64GB USB 3.1 Metal Pen Drive',
      sku: 'HP-X740W-64GB',
      brand: 'HP',
      categorySlug: 'usb-pen-drives',
      price: '1800',
      salePrice: null,
      stock: 22,
      description:
        'High-speed 64GB HP x740w USB 3.1 metal flash drive offering brisk transfer rates for RAW stills, project backups, and high-bitrate media files.',
      attrs: {
        ProductType: 'USB Pen Drive',
        Capacity: '64GB',
        Interface: 'USB 3.1 Gen 1 / USB 3.0 Type-A',
        BodyMaterial: 'Metallic Housing',
        Warranty: '2 Years HP Flash India Warranty',
      },
      tags: ['hp', 'x740w', 'usb-pen-drive', '64gb', 'usb-3.1'],
    }),
    makeProduct({
      title: 'HP x796w 64GB USB 3.2 Gen 1 Metal Push-Pull Pen Drive',
      sku: 'HP-X796W-64GB',
      brand: 'HP',
      categorySlug: 'usb-pen-drives',
      price: '1700',
      salePrice: '980',
      stock: 30,
      description:
        'Durable retractable HP x796w 64GB USB 3.2 Gen 1 flash drive delivering read speeds up to 100 MB/s inside a protective brushed metal sliding body.',
      attrs: {
        ProductType: 'USB Pen Drive',
        Capacity: '64GB',
        Interface: 'USB 3.2 Gen 1 (Backward Compatible USB 2.0)',
        ReadSpeed: 'Up to 100 MB/s',
        Design: 'Capless Push-Pull Metal Casing',
        Warranty: '2 Years HP Flash India Warranty',
      },
      tags: ['hp', 'x796w', 'usb-pen-drive', '64gb', 'usb-3.2', '100mbps'],
      isFeatured: true,
      isBestSeller: true,
    }),
    makeProduct({
      title: 'HP x796w 128GB USB 3.2 Gen 1 Metal Push-Pull Pen Drive',
      sku: 'HP-X796W-128GB',
      brand: 'HP',
      categorySlug: 'usb-pen-drives',
      price: '6000',
      salePrice: '1069',
      stock: 25,
      description:
        '128GB HP x796w USB 3.2 Gen 1 push-pull metallic pen drive built for rapid high-volume file offload with backward compatibility across USB 3.0 and USB 2.0 ports.',
      attrs: {
        ProductType: 'USB Pen Drive',
        Capacity: '128GB',
        Interface: 'USB 3.2 Gen 1 Type-A',
        ReadSpeed: 'Up to 100 MB/s',
        Design: 'Capless Push-Pull Metal Casing',
        Warranty: '2 Years HP Flash India Warranty',
      },
      tags: ['hp', 'x796w', 'usb-pen-drive', '128gb', 'usb-3.2'],
      isNewArrival: true,
    }),
    makeProduct({
      title: 'HP x796w 256GB USB 3.2 Gen 1 Metal Push-Pull Pen Drive',
      sku: 'HP-X796W-256GB',
      brand: 'HP',
      categorySlug: 'usb-pen-drives',
      price: '5199',
      salePrice: '1599',
      stock: 20,
      description:
        'Spacious 256GB HP x796w USB 3.2 Gen 1 flash drive featuring a sturdy retractable metal chassis for carrying large 4K editing assets and photography libraries.',
      attrs: {
        ProductType: 'USB Pen Drive',
        Capacity: '256GB',
        Interface: 'USB 3.2 Gen 1 Type-A',
        ReadSpeed: 'Up to 100 MB/s',
        Design: 'Capless Push-Pull Metal Casing',
        Warranty: '2 Years HP Flash India Warranty',
      },
      tags: ['hp', 'x796w', 'usb-pen-drive', '256gb', 'usb-3.2'],
    }),
    makeProduct({
      title: 'HP v150w 32GB USB 2.0 Sliding Pen Drive',
      sku: 'HP-V150W-32GB',
      brand: 'HP',
      categorySlug: 'usb-pen-drives',
      price: '700',
      salePrice: null,
      stock: 30,
      description:
        'Lightweight blue HP v150w 32GB sliding capless USB 2.0 pen drive designed for convenient everyday office, academic, and media transfer tasks.',
      attrs: {
        ProductType: 'USB Pen Drive',
        Capacity: '32GB',
        Interface: 'USB 2.0 Type-A',
        Design: 'Sliding Capless Connector',
        Warranty: '2 Years HP Flash India Warranty',
      },
      tags: ['hp', 'v150w', 'usb-pen-drive', '32gb', 'usb-2.0'],
    }),
    makeProduct({
      title: 'HP v150w 128GB USB 2.0 Sliding Pen Drive',
      sku: 'HP-V150W-128GB',
      brand: 'HP',
      categorySlug: 'usb-pen-drives',
      price: '1900',
      salePrice: null,
      stock: 22,
      description:
        '128GB HP v150w retractable USB 2.0 flash drive with integrated keyring loop, offering reliable high-capacity portable storage without loose caps.',
      attrs: {
        ProductType: 'USB Pen Drive',
        Capacity: '128GB',
        Interface: 'USB 2.0 Type-A',
        Design: 'Sliding Capless Connector',
        Warranty: '2 Years HP Flash India Warranty',
      },
      tags: ['hp', 'v150w', 'usb-pen-drive', '128gb', 'usb-2.0'],
    }),

    // =========================================================================
    // B. SANDISK USB PEN DRIVES (26 Products — Verified India Stock)
    // =========================================================================
    makeProduct({
      title: 'SanDisk Cruzer Blade 32GB USB 2.0 Pen Drive (SDCZ50-032G-I35)',
      sku: 'SANDISK-SDCZ50-032G-I35',
      brand: 'SanDisk',
      categorySlug: 'usb-pen-drives',
      price: '2900',
      salePrice: '649',
      stock: 60,
      description:
        'Ultra-compact and portable SanDisk Cruzer Blade 32GB USB 2.0 flash drive for quick drag-and-drop file sharing across computers and media players.',
      attrs: {
        ProductType: 'USB Pen Drive',
        ModelCode: 'SDCZ50-032G-I35',
        Capacity: '32GB',
        Interface: 'USB 2.0 Type-A',
        Warranty: '5 Years SanDisk India Warranty',
      },
      tags: ['sandisk', 'cruzer-blade', 'sdcz50', '32gb', 'usb-pen-drive'],
      isBestSeller: true,
    }),
    makeProduct({
      title: 'SanDisk Cruzer Blade 64GB USB 2.0 Pen Drive (SDCZ50-064G-I35)',
      sku: 'SANDISK-SDCZ50-064G-I35',
      brand: 'SanDisk',
      categorySlug: 'usb-pen-drives',
      price: '3800',
      salePrice: '899',
      stock: 55,
      description:
        'Reliable SanDisk Cruzer Blade 64GB USB 2.0 thumb drive featuring a contoured pocket-friendly shell and generous capacity for everyday documents and photo collections.',
      attrs: {
        ProductType: 'USB Pen Drive',
        ModelCode: 'SDCZ50-064G-I35',
        Capacity: '64GB',
        Interface: 'USB 2.0 Type-A',
        Warranty: '5 Years SanDisk India Warranty',
      },
      tags: ['sandisk', 'cruzer-blade', 'sdcz50', '64gb', 'usb-pen-drive'],
      isBestSeller: true,
    }),
    makeProduct({
      title: 'SanDisk Cruzer Blade 128GB USB 2.0 Pen Drive (SDCZ50-128G-I35)',
      sku: 'SANDISK-SDCZ50-128G-I35',
      brand: 'SanDisk',
      categorySlug: 'usb-pen-drives',
      price: '6100',
      salePrice: '1459',
      stock: 35,
      description:
        'Compact 128GB SanDisk Cruzer Blade USB 2.0 flash drive providing ample space for HD movies, wedding photo galleries, and project archives.',
      attrs: {
        ProductType: 'USB Pen Drive',
        ModelCode: 'SDCZ50-128G-I35',
        Capacity: '128GB',
        Interface: 'USB 2.0 Type-A',
        Warranty: '5 Years SanDisk India Warranty',
      },
      tags: ['sandisk', 'cruzer-blade', 'sdcz50', '128gb', 'usb-pen-drive'],
    }),
    makeProduct({
      title: 'SanDisk Ultra Flair 32GB USB 3.0 Metal Pen Drive (SDCZ73-032G-I35)',
      sku: 'SANDISK-SDCZ73-032G-I35',
      brand: 'SanDisk',
      categorySlug: 'usb-pen-drives',
      price: '1029',
      salePrice: '864',
      stock: 40,
      description:
        'Durable all-metal SanDisk Ultra Flair 32GB USB 3.0 flash drive delivering read speeds up to 150 MB/s with password protection support.',
      attrs: {
        ProductType: 'USB Pen Drive',
        ModelCode: 'SDCZ73-032G-I35',
        Capacity: '32GB',
        Interface: 'USB 3.0 Type-A',
        ReadSpeed: 'Up to 150 MB/s',
        BodyMaterial: 'Metal Casing',
        Warranty: '5 Years SanDisk India Warranty',
      },
      tags: ['sandisk', 'ultra-flair', 'sdcz73', '32gb', 'usb-3.0'],
    }),
    makeProduct({
      title: 'SanDisk Ultra Flair 64GB USB 3.0 Metal Pen Drive (SDCZ73-064G-I35)',
      sku: 'SANDISK-SDCZ73-064G-I35',
      brand: 'SanDisk',
      categorySlug: 'usb-pen-drives',
      price: '4500',
      salePrice: '1199',
      stock: 45,
      description:
        'SanDisk Ultra Flair 64GB USB 3.0 metal flash drive engineered to transfer a full-length movie in under 30 seconds with speeds up to 150 MB/s.',
      attrs: {
        ProductType: 'USB Pen Drive',
        ModelCode: 'SDCZ73-064G-I35',
        Capacity: '64GB',
        Interface: 'USB 3.0 Type-A',
        ReadSpeed: 'Up to 150 MB/s',
        BodyMaterial: 'Metal Casing',
        Warranty: '5 Years SanDisk India Warranty',
      },
      tags: ['sandisk', 'ultra-flair', 'sdcz73', '64gb', 'usb-3.0'],
      isFeatured: true,
      isBestSeller: true,
    }),
    makeProduct({
      title: 'SanDisk Ultra Flair 128GB USB 3.0 Metal Pen Drive (SDCZ73-128G-I35)',
      sku: 'SANDISK-SDCZ73-128G-I35',
      brand: 'SanDisk',
      categorySlug: 'usb-pen-drives',
      price: '7000',
      salePrice: '1899',
      stock: 35,
      description:
        '128GB SanDisk Ultra Flair USB 3.0 sleek metal pen drive combining knock-resistant metallic construction with fast 150 MB/s read transfer speeds.',
      attrs: {
        ProductType: 'USB Pen Drive',
        ModelCode: 'SDCZ73-128G-I35',
        Capacity: '128GB',
        Interface: 'USB 3.0 Type-A',
        ReadSpeed: 'Up to 150 MB/s',
        BodyMaterial: 'Metal Casing',
        Warranty: '5 Years SanDisk India Warranty',
      },
      tags: ['sandisk', 'ultra-flair', 'sdcz73', '128gb', 'usb-3.0'],
      isBestSeller: true,
    }),
    makeProduct({
      title: 'SanDisk Ultra Flair 256GB USB 3.0 Metal Pen Drive (SDCZ73-256G-I35)',
      sku: 'SANDISK-SDCZ73-256G-I35',
      brand: 'SanDisk',
      categorySlug: 'usb-pen-drives',
      price: '3999',
      salePrice: null,
      stock: 20,
      description:
        'High-capacity 256GB SanDisk Ultra Flair USB 3.0 metal flash drive built for creators transporting large photo batches and high-speed media assets.',
      attrs: {
        ProductType: 'USB Pen Drive',
        ModelCode: 'SDCZ73-256G-I35',
        Capacity: '256GB',
        Interface: 'USB 3.0 Type-A',
        ReadSpeed: 'Up to 150 MB/s',
        BodyMaterial: 'Metal Casing',
        Warranty: '5 Years SanDisk India Warranty',
      },
      tags: ['sandisk', 'ultra-flair', 'sdcz73', '256gb', 'usb-3.0'],
    }),
    makeProduct({
      title: 'SanDisk Ultra Flair 512GB USB 3.0 Metal Pen Drive (SDCZ73-512G-I35)',
      sku: 'SANDISK-SDCZ73-512G-I35',
      brand: 'SanDisk',
      categorySlug: 'usb-pen-drives',
      price: '3671',
      salePrice: null,
      stock: 15,
      description:
        'Massive 512GB SanDisk Ultra Flair USB 3.0 flash drive with durable metal shell and 150 MB/s read speeds for backing up full shoot archives in your pocket.',
      attrs: {
        ProductType: 'USB Pen Drive',
        ModelCode: 'SDCZ73-512G-I35',
        Capacity: '512GB',
        Interface: 'USB 3.0 Type-A',
        ReadSpeed: 'Up to 150 MB/s',
        BodyMaterial: 'Metal Casing',
        Warranty: '5 Years SanDisk India Warranty',
      },
      tags: ['sandisk', 'ultra-flair', 'sdcz73', '512gb', 'usb-3.0'],
    }),
    makeProduct({
      title: 'SanDisk Ultra Dual Drive m3.0 32GB USB 3.0 & Micro-USB Pen Drive (SDDD3-032G-I35)',
      sku: 'SANDISK-SDDD3-032G-I35',
      brand: 'SanDisk',
      categorySlug: 'usb-pen-drives',
      price: '1300',
      salePrice: '411',
      stock: 30,
      description:
        'Dual-connector 32GB OTG flash drive featuring retractable Micro-USB and high-speed USB 3.0 Type-A connectors with read speeds up to 150 MB/s.',
      attrs: {
        ProductType: 'USB Pen Drive (OTG)',
        ModelCode: 'SDDD3-032G-I35',
        Capacity: '32GB',
        Interface: 'USB 3.0 Type-A & Micro-USB OTG',
        ReadSpeed: 'Up to 150 MB/s',
        Warranty: '5 Years SanDisk India Warranty',
      },
      tags: ['sandisk', 'ultra-dual-drive-m3', 'sddd3', '32gb', 'otg'],
    }),
    makeProduct({
      title: 'SanDisk Ultra Dual Drive m3.0 64GB USB 3.0 & Micro-USB Pen Drive (SDDD3-064G-I35)',
      sku: 'SANDISK-SDDD3-064G-I35',
      brand: 'SanDisk',
      categorySlug: 'usb-pen-drives',
      price: '1500',
      salePrice: '521',
      stock: 30,
      description:
        '64GB SanDisk Ultra Dual Drive m3.0 retractable OTG pen drive making it effortless to free up storage on Micro-USB Android devices and move files to PCs at USB 3.0 speeds.',
      attrs: {
        ProductType: 'USB Pen Drive (OTG)',
        ModelCode: 'SDDD3-064G-I35',
        Capacity: '64GB',
        Interface: 'USB 3.0 Type-A & Micro-USB OTG',
        ReadSpeed: 'Up to 150 MB/s',
        Warranty: '5 Years SanDisk India Warranty',
      },
      tags: ['sandisk', 'ultra-dual-drive-m3', 'sddd3', '64gb', 'otg'],
    }),
    makeProduct({
      title: 'SanDisk Ultra Dual Drive m3.0 128GB USB 3.0 & Micro-USB Pen Drive (SDDD3-128G-I35)',
      sku: 'SANDISK-SDDD3-128G-I35',
      brand: 'SanDisk',
      categorySlug: 'usb-pen-drives',
      price: '2300',
      salePrice: '899',
      stock: 25,
      description:
        '128GB SanDisk Ultra Dual Drive m3.0 flash drive offering dual Micro-USB and USB 3.0 connectivity with 150 MB/s PC read performance.',
      attrs: {
        ProductType: 'USB Pen Drive (OTG)',
        ModelCode: 'SDDD3-128G-I35',
        Capacity: '128GB',
        Interface: 'USB 3.0 Type-A & Micro-USB OTG',
        ReadSpeed: 'Up to 150 MB/s',
        Warranty: '5 Years SanDisk India Warranty',
      },
      tags: ['sandisk', 'ultra-dual-drive-m3', 'sddd3', '128gb', 'otg'],
    }),
    makeProduct({
      title: 'SanDisk Ultra Dual Drive Go 64GB USB Type-C & Type-A Pen Drive (SDDDC3-064G)',
      sku: 'SANDISK-SDDDC3-064G-I46',
      brand: 'SanDisk',
      categorySlug: 'usb-pen-drives',
      price: '1329',
      salePrice: null,
      stock: 40,
      description:
        '2-in-1 swivel SanDisk Ultra Dual Drive Go 64GB flash drive allowing seamless file transfers between USB Type-C smartphones, tablets, Macs, and USB Type-A laptops.',
      attrs: {
        ProductType: 'USB Pen Drive (Dual Type-C & Type-A)',
        ModelCode: 'SDDDC3-064G',
        Capacity: '64GB',
        Interface: 'USB 3.2 Gen 1 (Type-C & Type-A)',
        ReadSpeed: 'Up to 150 MB/s',
        Warranty: '5 Years SanDisk India Warranty',
      },
      tags: ['sandisk', 'ultra-dual-drive-go', 'sdddc3', '64gb', 'type-c'],
    }),
    makeProduct({
      title: 'SanDisk Ultra Dual Drive Go 128GB USB Type-C & Type-A Pen Drive (SDDDC3-128G-I46PD)',
      sku: 'SANDISK-SDDDC3-128G-I46PD',
      brand: 'SanDisk',
      categorySlug: 'usb-pen-drives',
      price: '7300',
      salePrice: '1899',
      stock: 35,
      description:
        'Dual-connector 128GB SanDisk Ultra Dual Drive Go with reversible USB Type-C and Type-A swivel design plus automatic mobile backup via the SanDisk Memory Zone app.',
      attrs: {
        ProductType: 'USB Pen Drive (Dual Type-C & Type-A)',
        ModelCode: 'SDDDC3-128G-I46PD',
        Capacity: '128GB',
        Interface: 'USB 3.2 Gen 1 (Type-C & Type-A)',
        ReadSpeed: 'Up to 400 MB/s',
        Warranty: '5 Years SanDisk India Warranty',
      },
      tags: ['sandisk', 'ultra-dual-drive-go', 'sdddc3', '128gb', 'type-c'],
      isFeatured: true,
      isBestSeller: true,
    }),
    makeProduct({
      title: 'SanDisk Ultra Dual Drive Go 256GB USB Type-C & Type-A Pen Drive (SDDDC3-256G-I46NPD)',
      sku: 'SANDISK-SDDDC3-256G-I46NPD',
      brand: 'SanDisk',
      categorySlug: 'usb-pen-drives',
      price: '13300',
      salePrice: '3999',
      stock: 22,
      description:
        'High-speed 256GB SanDisk Ultra Dual Drive Go USB Type-C and Type-A OTG drive built to rapidly offload 4K mobile footage and high-res camera captures.',
      attrs: {
        ProductType: 'USB Pen Drive (Dual Type-C & Type-A)',
        ModelCode: 'SDDDC3-256G-I46NPD',
        Capacity: '256GB',
        Interface: 'USB 3.2 Gen 1 (Type-C & Type-A)',
        ReadSpeed: 'Up to 400 MB/s',
        Warranty: '5 Years SanDisk India Warranty',
      },
      tags: ['sandisk', 'ultra-dual-drive-go', 'sdddc3', '256gb', 'type-c'],
    }),
    makeProduct({
      title: 'SanDisk Ultra Dual Drive Go 512GB USB Type-C & Type-A Pen Drive (SDDDC3-512G-I46GPD)',
      sku: 'SANDISK-SDDDC3-512G-I46GPD',
      brand: 'SanDisk',
      categorySlug: 'usb-pen-drives',
      price: '7799',
      salePrice: '6199',
      stock: 15,
      description:
        'Massive 512GB SanDisk Ultra Dual Drive Go 2-in-1 flash drive engineered for mobile filmmakers and photographers moving big project folders across Type-C and Type-A hosts.',
      attrs: {
        ProductType: 'USB Pen Drive (Dual Type-C & Type-A)',
        ModelCode: 'SDDDC3-512G-I46GPD',
        Capacity: '512GB',
        Interface: 'USB 3.2 Gen 1 (Type-C & Type-A)',
        ReadSpeed: 'Up to 400 MB/s',
        Warranty: '5 Years SanDisk India Warranty',
      },
      tags: ['sandisk', 'ultra-dual-drive-go', 'sdddc3', '512gb', 'type-c'],
      isNewArrival: true,
    }),
    makeProduct({
      title: 'SanDisk Ultra Dual Drive Luxe 64GB All-Metal USB Type-C & Type-A (SDDDC4-064G)',
      sku: 'SANDISK-SDDDC4-064G',
      brand: 'SanDisk',
      categorySlug: 'usb-pen-drives',
      price: '4999',
      salePrice: '1879',
      stock: 30,
      description:
        'Premium all-metal SanDisk Ultra Dual Drive Luxe 64GB flash drive combining reversible USB Type-C and Type-A connectors inside a durable swivel keyring chassis.',
      attrs: {
        ProductType: 'USB Pen Drive (Dual Type-C & Type-A)',
        ModelCode: 'SDDDC4-064G',
        Capacity: '64GB',
        Interface: 'USB 3.2 Gen 1 (Type-C & Type-A)',
        ReadSpeed: 'Up to 400 MB/s',
        BodyMaterial: 'All-Metal Swivel Chassis',
        Warranty: '5 Years SanDisk India Warranty',
      },
      tags: ['sandisk', 'ultra-dual-drive-luxe', 'sdddc4', '64gb', 'metal', 'type-c'],
    }),
    makeProduct({
      title: 'SanDisk Ultra Dual Drive Luxe 128GB All-Metal USB Type-C & Type-A (SDDDC4-128G)',
      sku: 'SANDISK-SDDDC4-128G',
      brand: 'SanDisk',
      categorySlug: 'usb-pen-drives',
      price: '7800',
      salePrice: '2629',
      stock: 30,
      description:
        '128GB all-metal SanDisk Ultra Dual Drive Luxe with fast USB 3.2 Gen 1 speeds up to 400 MB/s for seamless studio-to-smartphone file workflows.',
      attrs: {
        ProductType: 'USB Pen Drive (Dual Type-C & Type-A)',
        ModelCode: 'SDDDC4-128G',
        Capacity: '128GB',
        Interface: 'USB 3.2 Gen 1 (Type-C & Type-A)',
        ReadSpeed: 'Up to 400 MB/s',
        BodyMaterial: 'All-Metal Swivel Chassis',
        Warranty: '5 Years SanDisk India Warranty',
      },
      tags: ['sandisk', 'ultra-dual-drive-luxe', 'sdddc4', '128gb', 'metal', 'type-c'],
      isFeatured: true,
      isBestSeller: true,
    }),
    makeProduct({
      title: 'SanDisk Ultra Dual Drive Luxe 256GB All-Metal USB Type-C & Type-A (SDDDC4-256G)',
      sku: 'SANDISK-SDDDC4-256G',
      brand: 'SanDisk',
      categorySlug: 'usb-pen-drives',
      price: '4699',
      salePrice: null,
      stock: 20,
      description:
        '256GB SanDisk Ultra Dual Drive Luxe full-metal 2-in-1 flash drive engineered with USB 3.2 Gen 1 performance up to 400 MB/s and automatic phone photo backup.',
      attrs: {
        ProductType: 'USB Pen Drive (Dual Type-C & Type-A)',
        ModelCode: 'SDDDC4-256G',
        Capacity: '256GB',
        Interface: 'USB 3.2 Gen 1 (Type-C & Type-A)',
        ReadSpeed: 'Up to 400 MB/s',
        BodyMaterial: 'All-Metal Swivel Chassis',
        Warranty: '5 Years SanDisk India Warranty',
      },
      tags: ['sandisk', 'ultra-dual-drive-luxe', 'sdddc4', '256gb', 'metal', 'type-c'],
    }),
    makeProduct({
      title: 'SanDisk Ultra Dual Drive Luxe 512GB All-Metal USB Type-C & Type-A (SDDDC4-512G)',
      sku: 'SANDISK-SDDDC4-512G',
      brand: 'SanDisk',
      categorySlug: 'usb-pen-drives',
      price: '6999',
      salePrice: null,
      stock: 14,
      description:
        'Flagship 512GB SanDisk Ultra Dual Drive Luxe all-metal OTG drive offering desktop-scale capacity for cross-device workflows between USB-C cameras/phones and PCs.',
      attrs: {
        ProductType: 'USB Pen Drive (Dual Type-C & Type-A)',
        ModelCode: 'SDDDC4-512G',
        Capacity: '512GB',
        Interface: 'USB 3.2 Gen 1 (Type-C & Type-A)',
        ReadSpeed: 'Up to 400 MB/s',
        BodyMaterial: 'All-Metal Swivel Chassis',
        Warranty: '5 Years SanDisk India Warranty',
      },
      tags: ['sandisk', 'ultra-dual-drive-luxe', 'sdddc4', '512gb', 'metal', 'type-c'],
      isNewArrival: true,
    }),
    makeProduct({
      title: 'SanDisk Ultra Shift 128GB USB 3.2 Gen 1 Pen Drive (SDCZ410-128G-I35)',
      sku: 'SANDISK-SDCZ410-128G-I35',
      brand: 'SanDisk',
      categorySlug: 'usb-pen-drives',
      price: '850',
      salePrice: null,
      stock: 30,
      description:
        'Streamlined capless SanDisk Ultra Shift 128GB USB 3.2 Gen 1 flash drive delivering rapid 100 MB/s read speeds in a slim everyday carry body.',
      attrs: {
        ProductType: 'USB Pen Drive',
        ModelCode: 'SDCZ410-128G-I35',
        Capacity: '128GB',
        Interface: 'USB 3.2 Gen 1 Type-A',
        ReadSpeed: 'Up to 100 MB/s',
        Warranty: '5 Years SanDisk India Warranty',
      },
      tags: ['sandisk', 'ultra-shift', 'sdcz410', '128gb', 'usb-3.2'],
    }),
    makeProduct({
      title: 'SanDisk Ultra Fit 64GB USB 3.2 Gen 1 Low-Profile Flash Drive (SDCZ430-064G-I35)',
      sku: 'SANDISK-SDCZ430-064G-I35',
      brand: 'SanDisk',
      categorySlug: 'usb-pen-drives',
      price: '4700',
      salePrice: '1013',
      stock: 30,
      description:
        'Plug-and-stay SanDisk Ultra Fit 64GB low-profile USB 3.2 Gen 1 flash drive designed for ultrabooks, tablets, car audio, and studio consoles with read speeds up to 400 MB/s.',
      attrs: {
        ProductType: 'USB Pen Drive (Low-Profile)',
        ModelCode: 'SDCZ430-064G-I35',
        Capacity: '64GB',
        Interface: 'USB 3.2 Gen 1 Type-A',
        ReadSpeed: 'Up to 400 MB/s',
        Warranty: '5 Years SanDisk India Warranty',
      },
      tags: ['sandisk', 'ultra-fit', 'sdcz430', '64gb', 'plug-and-stay'],
    }),
    makeProduct({
      title: 'SanDisk Ultra Fit 128GB USB 3.2 Gen 1 Low-Profile Flash Drive (SDCZ430-128G-I35)',
      sku: 'SANDISK-SDCZ430-128G-I35',
      brand: 'SanDisk',
      categorySlug: 'usb-pen-drives',
      price: '2211',
      salePrice: null,
      stock: 25,
      description:
        'High-speed 128GB SanDisk Ultra Fit nano USB 3.2 Gen 1 thumb drive that adds massive storage to laptops without protruding.',
      attrs: {
        ProductType: 'USB Pen Drive (Low-Profile)',
        ModelCode: 'SDCZ430-128G-I35',
        Capacity: '128GB',
        Interface: 'USB 3.2 Gen 1 Type-A',
        ReadSpeed: 'Up to 400 MB/s',
        Warranty: '5 Years SanDisk India Warranty',
      },
      tags: ['sandisk', 'ultra-fit', 'sdcz430', '128gb', 'plug-and-stay'],
    }),
    makeProduct({
      title: 'SanDisk Extreme PRO 128GB USB 3.2 Solid State Flash Drive (SDCZ880-128G-G46)',
      sku: 'SANDISK-SDCZ880-128G-G46',
      brand: 'SanDisk',
      categorySlug: 'usb-pen-drives',
      price: '6500',
      salePrice: null,
      stock: 15,
      description:
        'Pro-grade SSD-speed SanDisk Extreme PRO 128GB USB 3.2 solid-state flash drive reaching up to 420 MB/s read and 380 MB/s write inside an aluminum housing.',
      attrs: {
        ProductType: 'USB Solid State Pen Drive',
        ModelCode: 'SDCZ880-128G-G46',
        Capacity: '128GB',
        Interface: 'USB 3.2 Gen 1 Type-A',
        ReadSpeed: 'Up to 420 MB/s',
        WriteSpeed: 'Up to 380 MB/s',
        BodyMaterial: 'Sophisticated Aluminum Metal',
        Warranty: 'Lifetime Limited SanDisk Warranty',
      },
      tags: ['sandisk', 'extreme-pro', 'sdcz880', '128gb', '420mbps'],
      isFeatured: true,
    }),
    makeProduct({
      title: 'SanDisk Extreme PRO 256GB USB 3.2 Solid State Flash Drive (SDCZ880-256G-G46)',
      sku: 'SANDISK-SDCZ880-256G-G46',
      brand: 'SanDisk',
      categorySlug: 'usb-pen-drives',
      price: '7238',
      salePrice: null,
      stock: 12,
      description:
        '256GB SanDisk Extreme PRO solid-state USB pen drive engineered to move 4K cinema clips and massive RAW photo libraries at up to 420 MB/s read speeds.',
      attrs: {
        ProductType: 'USB Solid State Pen Drive',
        ModelCode: 'SDCZ880-256G-G46',
        Capacity: '256GB',
        Interface: 'USB 3.2 Gen 1 Type-A',
        ReadSpeed: 'Up to 420 MB/s',
        WriteSpeed: 'Up to 380 MB/s',
        BodyMaterial: 'Aluminum Metal Chassis',
        Warranty: 'Lifetime Limited SanDisk Warranty',
      },
      tags: ['sandisk', 'extreme-pro', 'sdcz880', '256gb', '420mbps'],
      isFeatured: true,
    }),
    makeProduct({
      title: 'SanDisk Extreme PRO 512GB USB 3.2 Solid State Flash Drive (SDCZ880-512G)',
      sku: 'SANDISK-SDCZ880-512G',
      brand: 'SanDisk',
      categorySlug: 'usb-pen-drives',
      price: '12399',
      salePrice: '7119',
      stock: 10,
      description:
        'Flagship 512GB SanDisk Extreme PRO solid-state thumb drive offering SSD-class 420 MB/s read and 380 MB/s write transfers with SecureAccess encryption software.',
      attrs: {
        ProductType: 'USB Solid State Pen Drive',
        ModelCode: 'SDCZ880-512G',
        Capacity: '512GB',
        Interface: 'USB 3.2 Gen 1 Type-A',
        ReadSpeed: 'Up to 420 MB/s',
        WriteSpeed: 'Up to 380 MB/s',
        BodyMaterial: 'Aluminum Metal Chassis',
        Warranty: 'Lifetime Limited SanDisk Warranty',
      },
      tags: ['sandisk', 'extreme-pro', 'sdcz880', '512gb', '420mbps'],
    }),
    makeProduct({
      title: 'SanDisk iXpand Flash Drive Luxe 128GB (Lightning & USB Type-C) (SDIX70N-128G-GN6NE)',
      sku: 'SANDISK-SDIX70N-128G-GN6NE',
      brand: 'SanDisk',
      categorySlug: 'usb-pen-drives',
      price: '4999',
      salePrice: null,
      stock: 18,
      description:
        'All-metal 2-in-1 128GB SanDisk iXpand Luxe flash drive equipped with Lightning and USB Type-C connectors for direct backup from iPhone/iPad to USB-C computers.',
      attrs: {
        ProductType: 'USB Pen Drive (Lightning & USB Type-C)',
        ModelCode: 'SDIX70N-128G-GN6NE',
        Capacity: '128GB',
        Interface: 'Apple Lightning & USB 3.1 Type-C',
        BodyMaterial: 'All-Metal Swivel Chassis',
        Warranty: '2 Years SanDisk India Warranty',
      },
      tags: ['sandisk', 'ixpand-luxe', 'sdix70n', '128gb', 'lightning', 'type-c'],
    }),

    // =========================================================================
    // C. SANDISK STANDARD SDXC CAMERA MEMORY CARDS (16 Products — 64GB+ SDXC ONLY)
    // =========================================================================
    makeProduct({
      title: 'SanDisk Ultra 64GB SDXC UHS-I Camera Memory Card (120 MB/s) (SDSDUN4-064G-GN6IN)',
      sku: 'SANDISK-SDSDUN4-064G-GN6IN',
      brand: 'SanDisk',
      categorySlug: 'memory-cards-readers',
      price: '1500',
      salePrice: null,
      stock: 40,
      description:
        'Reliable standard full-size SanDisk Ultra 64GB SDXC UHS-I memory card delivering up to 120 MB/s read speeds for point-and-shoot cameras, compact DSLRs, and Full HD recording.',
      attrs: {
        ProductType: 'SDXC Camera Memory Card',
        ModelCode: 'SDSDUN4-064G-GN6IN',
        Capacity: '64GB',
        Format: 'Standard SDXC (Full-Size)',
        BusInterface: 'UHS-I',
        SpeedClass: 'Class 10 / U1',
        ReadSpeed: 'Up to 120 MB/s',
        Warranty: '10 Years SanDisk India Warranty',
      },
      tags: ['sandisk', 'ultra-sdxc', 'sdsdun4', '64gb', 'uhs-i', 'sdxc'],
    }),
    makeProduct({
      title: 'SanDisk Ultra 128GB SDXC UHS-I Camera Memory Card (120 MB/s) (SDSDUN4-128G-GN6IN)',
      sku: 'SANDISK-SDSDUN4-128G-GN6IN',
      brand: 'SanDisk',
      categorySlug: 'memory-cards-readers',
      price: '3000',
      salePrice: '1459',
      stock: 35,
      description:
        'Standard full-size 128GB SanDisk Ultra SDXC UHS-I memory card built for uninterrupted Full HD video and everyday photography on SDXC-compatible cameras.',
      attrs: {
        ProductType: 'SDXC Camera Memory Card',
        ModelCode: 'SDSDUN4-128G-GN6IN',
        Capacity: '128GB',
        Format: 'Standard SDXC (Full-Size)',
        BusInterface: 'UHS-I',
        SpeedClass: 'Class 10 / U1',
        ReadSpeed: 'Up to 120 MB/s',
        Warranty: '10 Years SanDisk India Warranty',
      },
      tags: ['sandisk', 'ultra-sdxc', 'sdsdun4', '128gb', 'uhs-i', 'sdxc'],
      isBestSeller: true,
    }),
    makeProduct({
      title: 'SanDisk Extreme 64GB SDXC UHS-I V30 Memory Card (SDSDXVA-064G-GNCIN)',
      sku: 'SANDISK-SDSDXVA-064G-GNCIN',
      brand: 'SanDisk',
      categorySlug: 'memory-cards-readers',
      price: '3499',
      salePrice: '2590',
      stock: 30,
      description:
        'Enthusiast full-size SanDisk Extreme 64GB SDXC UHS-I card rated U3 and V30 for stutter-free 4K UHD video capture and rapid RAW burst photography.',
      attrs: {
        ProductType: 'SDXC Camera Memory Card',
        ModelCode: 'SDSDXVA-064G-GNCIN',
        Capacity: '64GB',
        Format: 'Standard SDXC (Full-Size)',
        BusInterface: 'UHS-I',
        SpeedClass: 'Class 10 / U3',
        VideoSpeedClass: 'V30',
        ReadSpeed: 'Up to 180 MB/s',
        Warranty: 'Lifetime Limited SanDisk Warranty',
      },
      tags: ['sandisk', 'extreme-sdxc', 'sdsdxva', '64gb', 'v30', '4k-uhd'],
    }),
    makeProduct({
      title: 'SanDisk Extreme 128GB SDXC UHS-I V30 Memory Card (SDSDXVA-128G-GNCIN)',
      sku: 'SANDISK-SDSDXVA-128G-GNCIN',
      brand: 'SanDisk',
      categorySlug: 'memory-cards-readers',
      price: '5200',
      salePrice: '3999',
      stock: 28,
      description:
        'High-speed 128GB SanDisk Extreme SDXC UHS-I camera memory card offering U3/V30 sustained performance and temperature/water/X-ray durability for outdoor shoots.',
      attrs: {
        ProductType: 'SDXC Camera Memory Card',
        ModelCode: 'SDSDXVA-128G-GNCIN',
        Capacity: '128GB',
        Format: 'Standard SDXC (Full-Size)',
        BusInterface: 'UHS-I',
        SpeedClass: 'Class 10 / U3',
        VideoSpeedClass: 'V30',
        ReadSpeed: 'Up to 180 MB/s',
        Warranty: 'Lifetime Limited SanDisk Warranty',
      },
      tags: ['sandisk', 'extreme-sdxc', 'sdsdxva', '128gb', 'v30', '4k-uhd'],
      isBestSeller: true,
    }),
    makeProduct({
      title: 'SanDisk Extreme PRO 64GB SDXC UHS-I V30 Memory Card (200 MB/s) (SDSDXXD-064G-GN4IN)',
      sku: 'SANDISK-SDSDXXD-064G-GN4IN',
      brand: 'SanDisk',
      categorySlug: 'memory-cards-readers',
      price: '3790',
      salePrice: '2990',
      stock: 32,
      description:
        'Professional 64GB SanDisk Extreme PRO SDXC UHS-I memory card leveraging QuickFlow Technology for up to 200 MB/s read offload speeds and V30 4K UHD reliability.',
      attrs: {
        ProductType: 'SDXC Camera Memory Card',
        ModelCode: 'SDSDXXD-064G-GN4IN',
        Capacity: '64GB',
        Format: 'Standard SDXC (Full-Size)',
        BusInterface: 'UHS-I',
        SpeedClass: 'Class 10 / U3',
        VideoSpeedClass: 'V30',
        ReadSpeed: 'Up to 200 MB/s',
        WriteSpeed: 'Up to 90 MB/s',
        Warranty: 'Lifetime Limited SanDisk Warranty',
      },
      tags: ['sandisk', 'extreme-pro', 'sdsdxxd', '64gb', 'v30', '200mbps'],
      isBestSeller: true,
    }),
    makeProduct({
      title: 'SanDisk Extreme PRO 128GB SDXC UHS-I V30 Memory Card (200 MB/s) (SDSDXXD-128G-GN4IN)',
      sku: 'SANDISK-SDSDXXD-128G-GN4IN',
      brand: 'SanDisk',
      categorySlug: 'memory-cards-readers',
      price: '4949',
      salePrice: '3800',
      stock: 30,
      description:
        'Flagship UHS-I 128GB SanDisk Extreme PRO SDXC card built for Sony, Fujifilm, Nikon, and Canon mirrorless/DSLR bodies capturing continuous RAW bursts and 4K UHD video.',
      attrs: {
        ProductType: 'SDXC Camera Memory Card',
        ModelCode: 'SDSDXXD-128G-GN4IN',
        Capacity: '128GB',
        Format: 'Standard SDXC (Full-Size)',
        BusInterface: 'UHS-I',
        SpeedClass: 'Class 10 / U3',
        VideoSpeedClass: 'V30',
        ReadSpeed: 'Up to 200 MB/s',
        WriteSpeed: 'Up to 90 MB/s',
        Warranty: 'Lifetime Limited SanDisk Warranty',
      },
      tags: ['sandisk', 'extreme-pro', 'sdsdxxd', '128gb', 'v30', '200mbps'],
      isFeatured: true,
      isBestSeller: true,
    }),
    makeProduct({
      title: 'SanDisk Extreme PRO 256GB SDXC UHS-I V30 Memory Card (200 MB/s) (SDSDXXD-256G-GN4IN)',
      sku: 'SANDISK-SDSDXXD-256G-GN4IN',
      brand: 'SanDisk',
      categorySlug: 'memory-cards-readers',
      price: '12600',
      salePrice: '7200',
      stock: 20,
      description:
        'High-capacity 256GB SanDisk Extreme PRO SDXC UHS-I card with V30 sustained write performance and up to 200 MB/s read speed for long-form wedding and documentary shoots.',
      attrs: {
        ProductType: 'SDXC Camera Memory Card',
        ModelCode: 'SDSDXXD-256G-GN4IN',
        Capacity: '256GB',
        Format: 'Standard SDXC (Full-Size)',
        BusInterface: 'UHS-I',
        SpeedClass: 'Class 10 / U3',
        VideoSpeedClass: 'V30',
        ReadSpeed: 'Up to 200 MB/s',
        WriteSpeed: 'Up to 140 MB/s',
        Warranty: 'Lifetime Limited SanDisk Warranty',
      },
      tags: ['sandisk', 'extreme-pro', 'sdsdxxd', '256gb', 'v30', '200mbps'],
      isFeatured: true,
    }),
    makeProduct({
      title: 'SanDisk Extreme PRO 512GB SDXC UHS-I V30 Memory Card (200 MB/s) (SDSDXXD-512G-GN4IN)',
      sku: 'SANDISK-SDSDXXD-512G-GN4IN',
      brand: 'SanDisk',
      categorySlug: 'memory-cards-readers',
      price: '22000',
      salePrice: '10990',
      stock: 14,
      description:
        'Studio-capacity 512GB SanDisk Extreme PRO SDXC UHS-I V30 memory card offering up to 200 MB/s read speed and reliable all-day 4K UHD capture without frequent card swaps.',
      attrs: {
        ProductType: 'SDXC Camera Memory Card',
        ModelCode: 'SDSDXXD-512G-GN4IN',
        Capacity: '512GB',
        Format: 'Standard SDXC (Full-Size)',
        BusInterface: 'UHS-I',
        SpeedClass: 'Class 10 / U3',
        VideoSpeedClass: 'V30',
        ReadSpeed: 'Up to 200 MB/s',
        WriteSpeed: 'Up to 140 MB/s',
        Warranty: 'Lifetime Limited SanDisk Warranty',
      },
      tags: ['sandisk', 'extreme-pro', 'sdsdxxd', '512gb', 'v30', '200mbps'],
    }),
    makeProduct({
      title: 'SanDisk Extreme PRO 2TB SDXC UHS-I V30 Memory Card (250 MB/s) (SDSDXXD-2T00-GN4IN)',
      sku: 'SANDISK-SDSDXXD-2T00-GN4IN',
      brand: 'SanDisk',
      categorySlug: 'memory-cards-readers',
      price: '58999',
      salePrice: null,
      stock: 5,
      description:
        'Ultra-high-capacity 2TB SanDisk Extreme PRO SDXC UHS-I V30 card delivering up to 250 MB/s read and 150 MB/s write for massive multi-day 4K production storage.',
      attrs: {
        ProductType: 'SDXC Camera Memory Card',
        ModelCode: 'SDSDXXD-2T00-GN4IN',
        Capacity: '2TB',
        Format: 'Standard SDXC (Full-Size)',
        BusInterface: 'UHS-I',
        SpeedClass: 'Class 10 / U3',
        VideoSpeedClass: 'V30',
        ReadSpeed: 'Up to 250 MB/s',
        WriteSpeed: 'Up to 150 MB/s',
        Warranty: 'Lifetime Limited SanDisk Warranty',
      },
      tags: ['sandisk', 'extreme-pro', 'sdsdxxd', '2tb', 'v30', '250mbps'],
      isNewArrival: true,
    }),
    makeProduct({
      title: 'SanDisk Extreme PRO 64GB SDXC UHS-II V60 Memory Card (280 MB/s) (SDSDXEP-064G-GN4IN)',
      sku: 'SANDISK-SDSDXEP-064G-GN4IN',
      brand: 'SanDisk',
      categorySlug: 'memory-cards-readers',
      price: '8999',
      salePrice: '4999',
      stock: 18,
      description:
        'Cinema-ready 64GB SanDisk Extreme PRO SDXC UHS-II V60 card engineered for sustained 6K and 4K UHD recording alongside fast buffer clearing on UHS-II mirrorless bodies.',
      attrs: {
        ProductType: 'SDXC Camera Memory Card',
        ModelCode: 'SDSDXEP-064G-GN4IN',
        Capacity: '64GB',
        Format: 'Standard SDXC (Full-Size)',
        BusInterface: 'UHS-II',
        SpeedClass: 'Class 10 / U3',
        VideoSpeedClass: 'V60',
        ReadSpeed: 'Up to 280 MB/s',
        WriteSpeed: 'Up to 100 MB/s',
        Warranty: 'Lifetime Limited SanDisk Warranty',
      },
      tags: ['sandisk', 'extreme-pro', 'sdsdxep', '64gb', 'uhs-ii', 'v60'],
    }),
    makeProduct({
      title: 'SanDisk Extreme PRO 128GB SDXC UHS-II V60 Memory Card (280 MB/s) (SDSDXEP-128G-GN4IN)',
      sku: 'SANDISK-SDSDXEP-128G-GN4IN',
      brand: 'SanDisk',
      categorySlug: 'memory-cards-readers',
      price: '11499',
      salePrice: '7999',
      stock: 20,
      description:
        '128GB SanDisk Extreme PRO SDXC UHS-II V60 memory card sustaining minimum 60 MB/s write speeds for reliable 6K cinema capture and rapid 280 MB/s offload.',
      attrs: {
        ProductType: 'SDXC Camera Memory Card',
        ModelCode: 'SDSDXEP-128G-GN4IN',
        Capacity: '128GB',
        Format: 'Standard SDXC (Full-Size)',
        BusInterface: 'UHS-II',
        SpeedClass: 'Class 10 / U3',
        VideoSpeedClass: 'V60',
        ReadSpeed: 'Up to 280 MB/s',
        WriteSpeed: 'Up to 150 MB/s',
        Warranty: 'Lifetime Limited SanDisk Warranty',
      },
      tags: ['sandisk', 'extreme-pro', 'sdsdxep', '128gb', 'uhs-ii', 'v60'],
      isFeatured: true,
    }),
    makeProduct({
      title: 'SanDisk Extreme PRO 256GB SDXC UHS-II V60 Memory Card (280 MB/s) (SDSDXEP-256G-GN4IN)',
      sku: 'SANDISK-SDSDXEP-256G-GN4IN',
      brand: 'SanDisk',
      categorySlug: 'memory-cards-readers',
      price: '18199',
      salePrice: '8089',
      stock: 15,
      description:
        'High-capacity 256GB SanDisk Extreme PRO SDXC UHS-II V60 card built for hybrid shooters demanding high-bitrate 4K/6K codecs and fast RAW burst clearance.',
      attrs: {
        ProductType: 'SDXC Camera Memory Card',
        ModelCode: 'SDSDXEP-256G-GN4IN',
        Capacity: '256GB',
        Format: 'Standard SDXC (Full-Size)',
        BusInterface: 'UHS-II',
        SpeedClass: 'Class 10 / U3',
        VideoSpeedClass: 'V60',
        ReadSpeed: 'Up to 280 MB/s',
        WriteSpeed: 'Up to 150 MB/s',
        Warranty: 'Lifetime Limited SanDisk Warranty',
      },
      tags: ['sandisk', 'extreme-pro', 'sdsdxep', '256gb', 'uhs-ii', 'v60'],
    }),
    makeProduct({
      title: 'SanDisk Extreme PRO 1TB SDXC UHS-II V60 Memory Card (280 MB/s) (SDSDXEP-1T00-GN4IN)',
      sku: 'SANDISK-SDSDXEP-1T00-GN4IN',
      brand: 'SanDisk',
      categorySlug: 'memory-cards-readers',
      price: '89199',
      salePrice: null,
      stock: 6,
      description:
        'Flagship 1TB SanDisk Extreme PRO SDXC UHS-II V60 card combining massive 1-terabyte archival capacity with cinema-grade V60 speed and 280 MB/s transfer throughput.',
      attrs: {
        ProductType: 'SDXC Camera Memory Card',
        ModelCode: 'SDSDXEP-1T00-GN4IN',
        Capacity: '1TB',
        Format: 'Standard SDXC (Full-Size)',
        BusInterface: 'UHS-II',
        SpeedClass: 'Class 10 / U3',
        VideoSpeedClass: 'V60',
        ReadSpeed: 'Up to 280 MB/s',
        WriteSpeed: 'Up to 150 MB/s',
        Warranty: 'Lifetime Limited SanDisk Warranty',
      },
      tags: ['sandisk', 'extreme-pro', 'sdsdxep', '1tb', 'uhs-ii', 'v60'],
      isNewArrival: true,
    }),
    makeProduct({
      title: 'SanDisk Extreme PRO 64GB SDXC UHS-II V90 Memory Card (300 MB/s) (SDSDXDK-064G-GN4IN)',
      sku: 'SANDISK-SDSDXDK-064G-GN4IN',
      brand: 'SanDisk',
      categorySlug: 'memory-cards-readers',
      price: '9769',
      salePrice: '7200',
      stock: 15,
      description:
        'Ultra-fast 64GB SanDisk Extreme PRO SDXC UHS-II V90 memory card engineered with 300 MB/s read and 260 MB/s write speeds for 8K cinema and pro sports bursts.',
      attrs: {
        ProductType: 'SDXC Camera Memory Card',
        ModelCode: 'SDSDXDK-064G-GN4IN',
        Capacity: '64GB',
        Format: 'Standard SDXC (Full-Size)',
        BusInterface: 'UHS-II',
        SpeedClass: 'Class 10 / U3',
        VideoSpeedClass: 'V90',
        ReadSpeed: 'Up to 300 MB/s',
        WriteSpeed: 'Up to 260 MB/s',
        Warranty: 'Lifetime Limited SanDisk Warranty',
      },
      tags: ['sandisk', 'extreme-pro', 'sdsdxdk', '64gb', 'uhs-ii', 'v90', '300mbps'],
    }),
    makeProduct({
      title: 'SanDisk Extreme PRO 128GB SDXC UHS-II V90 Memory Card (300 MB/s) (SDSDXDK-128G-GN4IN)',
      sku: 'SANDISK-SDSDXDK-128G-GN4IN',
      brand: 'SanDisk',
      categorySlug: 'memory-cards-readers',
      price: '13500',
      salePrice: '10800',
      stock: 12,
      description:
        'Professional 128GB SanDisk Extreme PRO SDXC UHS-II V90 memory card delivering up to 300 MB/s read and 260 MB/s write for All-I 4K/8K codecs and continuous sports bursts.',
      attrs: {
        ProductType: 'SDXC Camera Memory Card',
        ModelCode: 'SDSDXDK-128G-GN4IN',
        Capacity: '128GB',
        Format: 'Standard SDXC (Full-Size)',
        BusInterface: 'UHS-II',
        SpeedClass: 'Class 10 / U3',
        VideoSpeedClass: 'V90',
        ReadSpeed: 'Up to 300 MB/s',
        WriteSpeed: 'Up to 260 MB/s',
        Warranty: 'Lifetime Limited SanDisk Warranty',
      },
      tags: ['sandisk', 'extreme-pro', 'sdsdxdk', '128gb', 'uhs-ii', 'v90', '300mbps'],
      isFeatured: true,
    }),
    makeProduct({
      title: 'SanDisk Extreme PRO 256GB SDXC UHS-II V90 Memory Card (300 MB/s) (SDSDXDK-256G-GN4IN)',
      sku: 'SANDISK-SDSDXDK-256G-GN4IN',
      brand: 'SanDisk',
      categorySlug: 'memory-cards-readers',
      price: '23500',
      salePrice: '18200',
      stock: 10,
      description:
        'Cinema-grade 256GB SanDisk Extreme PRO SDXC UHS-II V90 memory card rated up to 300 MB/s read and 260 MB/s write for sustained 8K, 4K120, and high-framerate RAW workflows.',
      attrs: {
        ProductType: 'SDXC Camera Memory Card',
        ModelCode: 'SDSDXDK-256G-GN4IN',
        Capacity: '256GB',
        Format: 'Standard SDXC (Full-Size)',
        BusInterface: 'UHS-II',
        SpeedClass: 'Class 10 / U3',
        VideoSpeedClass: 'V90',
        ReadSpeed: 'Up to 300 MB/s',
        WriteSpeed: 'Up to 260 MB/s',
        Warranty: 'Lifetime Limited SanDisk Warranty',
      },
      tags: ['sandisk', 'extreme-pro', 'sdsdxdk', '256gb', 'uhs-ii', 'v90', '300mbps'],
    }),

    // =========================================================================
    // D. LEXAR STANDARD SDXC CAMERA MEMORY CARDS ONLY (25 Products — 64GB+ SDXC ONLY)
    // =========================================================================
    makeProduct({
      title: 'Lexar Professional 2000x 64GB UHS-II V90 SDXC GOLD Series Card (300 MB/s)',
      sku: 'LEXAR-2000X-GOLD-64GB',
      brand: 'Lexar',
      categorySlug: 'memory-cards-readers',
      price: '13470',
      salePrice: '9990',
      stock: 16,
      description:
        'Flagship Lexar Professional 2000x 64GB SDXC UHS-II V90 GOLD Series card built for rapid RAW continuous bursts and broadcast-quality 8K and 4K cinema video up to 300 MB/s read.',
      attrs: {
        ProductType: 'SDXC Camera Memory Card',
        Series: 'Professional 2000x GOLD',
        Capacity: '64GB',
        Format: 'Standard SDXC (Full-Size)',
        BusInterface: 'UHS-II',
        SpeedClass: 'Class 10 / U3',
        VideoSpeedClass: 'V90',
        ReadSpeed: 'Up to 300 MB/s',
        WriteSpeed: 'Up to 260 MB/s',
        Warranty: 'Lifetime Limited Lexar India Warranty',
      },
      tags: ['lexar', '2000x', 'gold-series', 'sdxc', '64gb', 'uhs-ii', 'v90'],
    }),
    makeProduct({
      title: 'Lexar Professional 2000x 128GB UHS-II V90 SDXC GOLD Series Card (LSD128GCBNA2000)',
      sku: 'LEXAR-LSD128GCBNA2000',
      brand: 'Lexar',
      categorySlug: 'memory-cards-readers',
      price: '27995',
      salePrice: '17990',
      stock: 14,
      description:
        'Studio-standard 128GB Lexar Professional 2000x GOLD UHS-II V90 SDXC memory card reaching 300 MB/s read and 260 MB/s write for demanding All-Intra 4K and 8K mirrorless cameras.',
      attrs: {
        ProductType: 'SDXC Camera Memory Card',
        ModelCode: 'LSD128GCBNA2000',
        Series: 'Professional 2000x GOLD',
        Capacity: '128GB',
        Format: 'Standard SDXC (Full-Size)',
        BusInterface: 'UHS-II',
        SpeedClass: 'Class 10 / U3',
        VideoSpeedClass: 'V90',
        ReadSpeed: 'Up to 300 MB/s',
        WriteSpeed: 'Up to 260 MB/s',
        Warranty: 'Lifetime Limited Lexar India Warranty',
      },
      tags: ['lexar', '2000x', 'gold-series', 'sdxc', '128gb', 'uhs-ii', 'v90'],
      isFeatured: true,
      isBestSeller: true,
    }),
    makeProduct({
      title: 'Lexar Professional 2000x 256GB UHS-II V90 SDXC GOLD Series Card (LSD256GCBNA2000)',
      sku: 'LEXAR-LSD256GCBNA2000',
      brand: 'Lexar',
      categorySlug: 'memory-cards-readers',
      price: '33000',
      salePrice: '22849',
      stock: 8,
      description:
        'Cinema-tier 256GB Lexar Professional 2000x UHS-II V90 SDXC GOLD Series memory card offering sustained V90 speed for prolonged 8K, 4K120, and high-framerate RAW production.',
      attrs: {
        ProductType: 'SDXC Camera Memory Card',
        ModelCode: 'LSD256GCBNA2000',
        Series: 'Professional 2000x GOLD',
        Capacity: '256GB',
        Format: 'Standard SDXC (Full-Size)',
        BusInterface: 'UHS-II',
        SpeedClass: 'Class 10 / U3',
        VideoSpeedClass: 'V90',
        ReadSpeed: 'Up to 300 MB/s',
        WriteSpeed: 'Up to 260 MB/s',
        Warranty: 'Lifetime Limited Lexar India Warranty',
      },
      tags: ['lexar', '2000x', 'gold-series', 'sdxc', '256gb', 'uhs-ii', 'v90'],
      isFeatured: true,
    }),
    makeProduct({
      title: 'Lexar Professional 1800x 64GB UHS-II V60 SDXC GOLD Series Card (LSD1800064G)',
      sku: 'LEXAR-LSD1800064G',
      brand: 'Lexar',
      categorySlug: 'memory-cards-readers',
      price: '3500',
      salePrice: '2849',
      stock: 22,
      description:
        'Compact 64GB Lexar Professional 1800x GOLD Series UHS-II V60 SDXC card delivering 280 MB/s read and 210 MB/s write for crisp Full HD and 4K camera workflows.',
      attrs: {
        ProductType: 'SDXC Camera Memory Card',
        ModelCode: 'LSD1800064G',
        Series: 'Professional 1800x GOLD',
        Capacity: '64GB',
        Format: 'Standard SDXC (Full-Size)',
        BusInterface: 'UHS-II',
        SpeedClass: 'Class 10 / U3',
        VideoSpeedClass: 'V60',
        ReadSpeed: 'Up to 280 MB/s',
        WriteSpeed: 'Up to 210 MB/s',
        Warranty: 'Lifetime Limited Lexar India Warranty',
      },
      tags: ['lexar', '1800x', 'gold-series', 'sdxc', '64gb', 'uhs-ii', 'v60'],
    }),
    makeProduct({
      title: 'Lexar Professional 1800x 128GB UHS-II V60 SDXC GOLD Series Card (LSD1800128G)',
      sku: 'LEXAR-LSD1800128G',
      brand: 'Lexar',
      categorySlug: 'memory-cards-readers',
      price: '13200',
      salePrice: '9100',
      stock: 24,
      description:
        'Bestselling 128GB Lexar Professional 1800x GOLD UHS-II V60 SDXC card delivering 280 MB/s read and 210 MB/s write with water, temperature, shock, and X-ray protection.',
      attrs: {
        ProductType: 'SDXC Camera Memory Card',
        ModelCode: 'LSD1800128G',
        Series: 'Professional 1800x GOLD',
        Capacity: '128GB',
        Format: 'Standard SDXC (Full-Size)',
        BusInterface: 'UHS-II',
        SpeedClass: 'Class 10 / U3',
        VideoSpeedClass: 'V60',
        ReadSpeed: 'Up to 280 MB/s',
        WriteSpeed: 'Up to 210 MB/s',
        Warranty: 'Lifetime Limited Lexar India Warranty',
      },
      tags: ['lexar', '1800x', 'gold-series', 'sdxc', '128gb', 'uhs-ii', 'v60'],
      isFeatured: true,
      isBestSeller: true,
    }),
    makeProduct({
      title: 'Lexar Professional 1800x 256GB UHS-II V60 SDXC GOLD Series Card (LSD1800256G)',
      sku: 'LEXAR-LSD1800256G',
      brand: 'Lexar',
      categorySlug: 'memory-cards-readers',
      price: '16990',
      salePrice: '16250',
      stock: 15,
      description:
        'High-capacity 256GB Lexar Professional 1800x GOLD UHS-II V60 SDXC card built for Sony Alpha, Fujifilm X/GFX, and Nikon Z cameras shooting 10-bit 4K video.',
      attrs: {
        ProductType: 'SDXC Camera Memory Card',
        ModelCode: 'LSD1800256G',
        Series: 'Professional 1800x GOLD',
        Capacity: '256GB',
        Format: 'Standard SDXC (Full-Size)',
        BusInterface: 'UHS-II',
        SpeedClass: 'Class 10 / U3',
        VideoSpeedClass: 'V60',
        ReadSpeed: 'Up to 280 MB/s',
        WriteSpeed: 'Up to 210 MB/s',
        Warranty: 'Lifetime Limited Lexar India Warranty',
      },
      tags: ['lexar', '1800x', 'gold-series', 'sdxc', '256gb', 'uhs-ii', 'v60'],
    }),
    makeProduct({
      title: 'Lexar Professional 1667x 64GB UHS-II V60 SDXC SILVER Series Card (LSD64GCBNA1667)',
      sku: 'LEXAR-LSD64GCBNA1667',
      brand: 'Lexar',
      categorySlug: 'memory-cards-readers',
      price: '3400',
      salePrice: null,
      stock: 22,
      description:
        'Versatile 64GB Lexar Professional 1667x SILVER UHS-II V60 SDXC card achieving up to 250 MB/s read speeds for rapid post-production offload and crisp 4K video.',
      attrs: {
        ProductType: 'SDXC Camera Memory Card',
        ModelCode: 'LSD64GCBNA1667',
        Series: 'Professional 1667x SILVER',
        Capacity: '64GB',
        Format: 'Standard SDXC (Full-Size)',
        BusInterface: 'UHS-II',
        SpeedClass: 'Class 10 / U3',
        VideoSpeedClass: 'V60',
        ReadSpeed: 'Up to 250 MB/s',
        WriteSpeed: 'Up to 120 MB/s',
        Warranty: '10 Years Limited Lexar India Warranty',
      },
      tags: ['lexar', '1667x', 'silver-series', 'sdxc', '64gb', 'uhs-ii', 'v60'],
    }),
    makeProduct({
      title: 'Lexar Professional 1667x 128GB UHS-II V60 SDXC SILVER Series Card (LSD128CBNA1667)',
      sku: 'LEXAR-LSD128CBNA1667',
      brand: 'Lexar',
      categorySlug: 'memory-cards-readers',
      price: '3739',
      salePrice: '3649',
      stock: 26,
      description:
        'Popular 128GB Lexar Professional 1667x UHS-II V60 SDXC memory card combining reliable V60 4K recording performance with UHS-I backward compatibility.',
      attrs: {
        ProductType: 'SDXC Camera Memory Card',
        ModelCode: 'LSD128CBNA1667',
        Series: 'Professional 1667x SILVER',
        Capacity: '128GB',
        Format: 'Standard SDXC (Full-Size)',
        BusInterface: 'UHS-II',
        SpeedClass: 'Class 10 / U3',
        VideoSpeedClass: 'V60',
        ReadSpeed: 'Up to 250 MB/s',
        WriteSpeed: 'Up to 120 MB/s',
        Warranty: '10 Years Limited Lexar India Warranty',
      },
      tags: ['lexar', '1667x', 'silver-series', 'sdxc', '128gb', 'uhs-ii', 'v60'],
      isBestSeller: true,
    }),
    makeProduct({
      title: 'Lexar Professional 1667x 256GB UHS-II V60 SDXC SILVER Series Card',
      sku: 'LEXAR-1667X-SILVER-256GB',
      brand: 'Lexar',
      categorySlug: 'memory-cards-readers',
      price: '10500',
      salePrice: '9990',
      stock: 16,
      description:
        '256GB Lexar Professional 1667x UHS-II SDXC card providing high-speed 250 MB/s read / 120 MB/s write capability and V60 certification for 4K/Full HD mirrorless shooters.',
      attrs: {
        ProductType: 'SDXC Camera Memory Card',
        Series: 'Professional 1667x SILVER',
        Capacity: '256GB',
        Format: 'Standard SDXC (Full-Size)',
        BusInterface: 'UHS-II',
        SpeedClass: 'Class 10 / U3',
        VideoSpeedClass: 'V60',
        ReadSpeed: 'Up to 250 MB/s',
        WriteSpeed: 'Up to 120 MB/s',
        Warranty: '10 Years Limited Lexar India Warranty',
      },
      tags: ['lexar', '1667x', 'silver-series', 'sdxc', '256gb', 'uhs-ii', 'v60'],
    }),
    makeProduct({
      title: 'Lexar Professional SILVER PRO 64GB UHS-II V60 SDXC Card (LSDSIPR064G-BNNNG)',
      sku: 'LEXAR-LSDSIPR064G-BNNNG',
      brand: 'Lexar',
      categorySlug: 'memory-cards-readers',
      price: '3000',
      salePrice: null,
      stock: 20,
      description:
        '64GB Lexar Professional SILVER PRO SDXC UHS-II V60 card offering speeds up to 280 MB/s read for smooth 4K video and snappy RAW burst capture.',
      attrs: {
        ProductType: 'SDXC Camera Memory Card',
        ModelCode: 'LSDSIPR064G-BNNNG',
        Series: 'Professional SILVER PRO',
        Capacity: '64GB',
        Format: 'Standard SDXC (Full-Size)',
        BusInterface: 'UHS-II',
        SpeedClass: 'Class 10 / U3',
        VideoSpeedClass: 'V60',
        ReadSpeed: 'Up to 280 MB/s',
        Warranty: 'Lifetime Limited Lexar India Warranty',
      },
      tags: ['lexar', 'silver-pro', 'lsdsipr', '64gb', 'uhs-ii', 'v60'],
    }),
    makeProduct({
      title: 'Lexar Professional SILVER PRO 128GB UHS-II V60 SDXC Card (LSDSIPR128G)',
      sku: 'LEXAR-LSDSIPR128G',
      brand: 'Lexar',
      categorySlug: 'memory-cards-readers',
      price: '8399',
      salePrice: '5600',
      stock: 20,
      description:
        '128GB Lexar Professional SILVER PRO UHS-II V60 SDXC card balancing pro-level 280 MB/s read speeds and 160 MB/s write speeds for Sony, Nikon, Canon, and Fujifilm cameras.',
      attrs: {
        ProductType: 'SDXC Camera Memory Card',
        ModelCode: 'LSDSIPR128G',
        Series: 'Professional SILVER PRO',
        Capacity: '128GB',
        Format: 'Standard SDXC (Full-Size)',
        BusInterface: 'UHS-II',
        SpeedClass: 'Class 10 / U3',
        VideoSpeedClass: 'V60',
        ReadSpeed: 'Up to 280 MB/s',
        WriteSpeed: 'Up to 160 MB/s',
        Warranty: 'Lifetime Limited Lexar India Warranty',
      },
      tags: ['lexar', 'silver-pro', 'lsdsipr', '128gb', 'uhs-ii', 'v60'],
      isNewArrival: true,
    }),
    makeProduct({
      title: 'Lexar Professional SILVER PRO 256GB UHS-II V60 SDXC Card (LSDSIPR256G-BNNNG)',
      sku: 'LEXAR-LSDSIPR256G-BNNNG',
      brand: 'Lexar',
      categorySlug: 'memory-cards-readers',
      price: '10500',
      salePrice: null,
      stock: 14,
      description:
        'High-capacity 256GB Lexar Professional SILVER PRO UHS-II V60 SDXC card rated up to 280 MB/s read for uninterrupted 4K video and extended event shoots.',
      attrs: {
        ProductType: 'SDXC Camera Memory Card',
        ModelCode: 'LSDSIPR256G-BNNNG',
        Series: 'Professional SILVER PRO',
        Capacity: '256GB',
        Format: 'Standard SDXC (Full-Size)',
        BusInterface: 'UHS-II',
        SpeedClass: 'Class 10 / U3',
        VideoSpeedClass: 'V60',
        ReadSpeed: 'Up to 280 MB/s',
        Warranty: 'Lifetime Limited Lexar India Warranty',
      },
      tags: ['lexar', 'silver-pro', 'lsdsipr', '256gb', 'uhs-ii', 'v60'],
    }),
    makeProduct({
      title: 'Lexar Professional SILVER PLUS 64GB UHS-I V30 SDXC Card (LSDSIPL064G-BNNNG)',
      sku: 'LEXAR-LSDSIPL064G-BNNNG',
      brand: 'Lexar',
      categorySlug: 'memory-cards-readers',
      price: '2000',
      salePrice: null,
      stock: 25,
      description:
        'Fast 64GB Lexar Professional SILVER PLUS SDXC UHS-I V30 card reaching up to 205 MB/s read speeds for DSLR and mirrorless 4K UHD video.',
      attrs: {
        ProductType: 'SDXC Camera Memory Card',
        ModelCode: 'LSDSIPL064G-BNNNG',
        Series: 'Professional SILVER PLUS',
        Capacity: '64GB',
        Format: 'Standard SDXC (Full-Size)',
        BusInterface: 'UHS-I',
        SpeedClass: 'Class 10 / U3',
        VideoSpeedClass: 'V30',
        ReadSpeed: 'Up to 205 MB/s',
        Warranty: 'Lifetime Limited Lexar India Warranty',
      },
      tags: ['lexar', 'silver-plus', 'lsdsipl', '64gb', 'uhs-i', 'v30'],
    }),
    makeProduct({
      title: 'Lexar Professional SILVER PLUS 128GB UHS-I V30 SDXC Card (LSDSIPL128G)',
      sku: 'LEXAR-LSDSIPL128G',
      brand: 'Lexar',
      categorySlug: 'memory-cards-readers',
      price: '7980',
      salePrice: '4850',
      stock: 22,
      description:
        '128GB Lexar Professional SILVER PLUS UHS-I V30 SDXC card offering up to 205 MB/s read and 150 MB/s write speeds with Lexar Recovery Tool support.',
      attrs: {
        ProductType: 'SDXC Camera Memory Card',
        ModelCode: 'LSDSIPL128G',
        Series: 'Professional SILVER PLUS',
        Capacity: '128GB',
        Format: 'Standard SDXC (Full-Size)',
        BusInterface: 'UHS-I',
        SpeedClass: 'Class 10 / U3',
        VideoSpeedClass: 'V30',
        ReadSpeed: 'Up to 205 MB/s',
        WriteSpeed: 'Up to 150 MB/s',
        Warranty: 'Lifetime Limited Lexar India Warranty',
      },
      tags: ['lexar', 'silver-plus', 'lsdsipl', '128gb', 'uhs-i', 'v30'],
      isNewArrival: true,
    }),
    makeProduct({
      title: 'Lexar Professional SILVER PLUS 256GB UHS-I V30 SDXC Card (LSDSIPL256G-BNNNG)',
      sku: 'LEXAR-LSDSIPL256G-BNNNG',
      brand: 'Lexar',
      categorySlug: 'memory-cards-readers',
      price: '4625',
      salePrice: null,
      stock: 18,
      description:
        'High-capacity 256GB Lexar Professional SILVER PLUS UHS-I V30 SDXC card built for long-duration 4K UHD capture with 205 MB/s read transfers.',
      attrs: {
        ProductType: 'SDXC Camera Memory Card',
        ModelCode: 'LSDSIPL256G-BNNNG',
        Series: 'Professional SILVER PLUS',
        Capacity: '256GB',
        Format: 'Standard SDXC (Full-Size)',
        BusInterface: 'UHS-I',
        SpeedClass: 'Class 10 / U3',
        VideoSpeedClass: 'V30',
        ReadSpeed: 'Up to 205 MB/s',
        Warranty: 'Lifetime Limited Lexar India Warranty',
      },
      tags: ['lexar', 'silver-plus', 'lsdsipl', '256gb', 'uhs-i', 'v30'],
    }),
    makeProduct({
      title: 'Lexar Professional SILVER PLUS 1TB UHS-I V30 SDXC Card (LSDSIPL001T-BNNNG)',
      sku: 'LEXAR-LSDSIPL001T-BNNNG',
      brand: 'Lexar',
      categorySlug: 'memory-cards-readers',
      price: '18750',
      salePrice: null,
      stock: 8,
      description:
        'Terabyte-scale 1TB Lexar Professional SILVER PLUS UHS-I V30 SDXC card providing up to 205 MB/s read throughput for uninterrupted multi-day video production.',
      attrs: {
        ProductType: 'SDXC Camera Memory Card',
        ModelCode: 'LSDSIPL001T-BNNNG',
        Series: 'Professional SILVER PLUS',
        Capacity: '1TB',
        Format: 'Standard SDXC (Full-Size)',
        BusInterface: 'UHS-I',
        SpeedClass: 'Class 10 / U3',
        VideoSpeedClass: 'V30',
        ReadSpeed: 'Up to 205 MB/s',
        Warranty: 'Lifetime Limited Lexar India Warranty',
      },
      tags: ['lexar', 'silver-plus', 'lsdsipl', '1tb', 'uhs-i', 'v30'],
      isNewArrival: true,
    }),
    makeProduct({
      title: 'Lexar ARMOR GOLD 128GB UHS-II V60 Stainless Steel SDXC Memory Card',
      sku: 'LEXAR-ARMOR-GOLD-128GB',
      brand: 'Lexar',
      categorySlug: 'memory-cards-readers',
      price: '16250',
      salePrice: '14000',
      stock: 10,
      description:
        'World-class ruggedized 128GB Lexar ARMOR GOLD UHS-II V60 SDXC card constructed in IP68 waterproof and dustproof 316 stainless steel without fragile write-protect switches.',
      attrs: {
        ProductType: 'SDXC Camera Memory Card',
        Series: 'ARMOR GOLD Rugged Stainless Steel',
        Capacity: '128GB',
        Format: 'Standard SDXC (Full-Size)',
        BusInterface: 'UHS-II',
        VideoSpeedClass: 'V60',
        Durability: 'IP68 Waterproof/Dustproof 316 Stainless Steel',
        Warranty: 'Lifetime Limited Lexar India Warranty',
      },
      tags: ['lexar', 'armor-gold', 'stainless-steel', 'ip68', '128gb', 'uhs-ii', 'v60'],
      isFeatured: true,
      isNewArrival: true,
    }),
    makeProduct({
      title: 'Lexar ARMOR GOLD 256GB UHS-II V60 Stainless Steel SDXC Memory Card',
      sku: 'LEXAR-ARMOR-GOLD-256GB',
      brand: 'Lexar',
      categorySlug: 'memory-cards-readers',
      price: '20000',
      salePrice: '17500',
      stock: 8,
      description:
        'Ultra-rugged 256GB Lexar ARMOR GOLD stainless-steel UHS-II V60 SDXC card built to withstand 37x higher pressure than standard cards in harsh wildlife and field conditions.',
      attrs: {
        ProductType: 'SDXC Camera Memory Card',
        Series: 'ARMOR GOLD Rugged Stainless Steel',
        Capacity: '256GB',
        Format: 'Standard SDXC (Full-Size)',
        BusInterface: 'UHS-II',
        VideoSpeedClass: 'V60',
        Durability: 'IP68 Waterproof/Dustproof 316 Stainless Steel',
        Warranty: 'Lifetime Limited Lexar India Warranty',
      },
      tags: ['lexar', 'armor-gold', 'stainless-steel', 'ip68', '256gb', 'uhs-ii', 'v60'],
      isNewArrival: true,
    }),
    makeProduct({
      title: 'Lexar ARMOR SILVER PRO 128GB UHS-II V60 Stainless Steel SDXC Card (LSDAMSP128G-RNNNG)',
      sku: 'LEXAR-LSDAMSP128G-RNNNG',
      brand: 'Lexar',
      categorySlug: 'memory-cards-readers',
      price: '6199',
      salePrice: '4999',
      stock: 15,
      description:
        '128GB Lexar ARMOR SILVER PRO stainless steel UHS-II V60 SDXC card engineered with an IP68 waterproof/dustproof ribless design and pro V60 video speed ratings.',
      attrs: {
        ProductType: 'SDXC Camera Memory Card',
        ModelCode: 'LSDAMSP128G-RNNNG',
        Series: 'ARMOR SILVER PRO Rugged Stainless Steel',
        Capacity: '128GB',
        Format: 'Standard SDXC (Full-Size)',
        BusInterface: 'UHS-II',
        VideoSpeedClass: 'V60',
        Durability: 'IP68 Waterproof/Dustproof Stainless Steel',
        Warranty: 'Lifetime Limited Lexar India Warranty',
      },
      tags: ['lexar', 'armor-silver-pro', 'lsdamsp128g', 'stainless-steel', '128gb', 'v60'],
      isNewArrival: true,
    }),
    makeProduct({
      title: 'Lexar Professional 1066x 64GB UHS-I V30 SDXC SILVER Series Card (LSD1066064G)',
      sku: 'LEXAR-LSD1066064G',
      brand: 'Lexar',
      categorySlug: 'memory-cards-readers',
      price: '2499',
      salePrice: null,
      stock: 25,
      description:
        'Dependable 64GB Lexar Professional 1066x SILVER UHS-I V30 SDXC card delivering read speeds up to 160 MB/s for DSLR and mirrorless 4K photography.',
      attrs: {
        ProductType: 'SDXC Camera Memory Card',
        ModelCode: 'LSD1066064G',
        Series: 'Professional 1066x SILVER',
        Capacity: '64GB',
        Format: 'Standard SDXC (Full-Size)',
        BusInterface: 'UHS-I',
        SpeedClass: 'Class 10 / U3',
        VideoSpeedClass: 'V30',
        ReadSpeed: 'Up to 160 MB/s',
        Warranty: '10 Years Limited Lexar India Warranty',
      },
      tags: ['lexar', '1066x', 'silver-series', 'sdxc', '64gb', 'v30'],
    }),
    makeProduct({
      title: 'Lexar Professional 1066x 128GB UHS-I V30 SDXC SILVER Series Card (LSD1066128G)',
      sku: 'LEXAR-LSD1066128G',
      brand: 'Lexar',
      categorySlug: 'memory-cards-readers',
      price: '2500',
      salePrice: '1899',
      stock: 28,
      description:
        '128GB Lexar Professional 1066x SILVER Series UHS-I V30 SDXC card offering 160 MB/s read throughput for uninterrupted 4K UHD video and burst mode shooting.',
      attrs: {
        ProductType: 'SDXC Camera Memory Card',
        ModelCode: 'LSD1066128G',
        Series: 'Professional 1066x SILVER',
        Capacity: '128GB',
        Format: 'Standard SDXC (Full-Size)',
        BusInterface: 'UHS-I',
        SpeedClass: 'Class 10 / U3',
        VideoSpeedClass: 'V30',
        ReadSpeed: 'Up to 160 MB/s',
        Warranty: '10 Years Limited Lexar India Warranty',
      },
      tags: ['lexar', '1066x', 'silver-series', 'sdxc', '128gb', 'v30'],
      isBestSeller: true,
    }),
    makeProduct({
      title: 'Lexar Professional 1066x 256GB UHS-I V30 SDXC SILVER Series Card (LSD1066256G-BNNNG)',
      sku: 'LEXAR-LSD1066256G-BNNNG',
      brand: 'Lexar',
      categorySlug: 'memory-cards-readers',
      price: '4900',
      salePrice: null,
      stock: 18,
      description:
        '256GB Lexar Professional 1066x SILVER UHS-I V30 SDXC card rated up to 160 MB/s read for extended outdoor 4K UHD video and RAW photography.',
      attrs: {
        ProductType: 'SDXC Camera Memory Card',
        ModelCode: 'LSD1066256G-BNNNG',
        Series: 'Professional 1066x SILVER',
        Capacity: '256GB',
        Format: 'Standard SDXC (Full-Size)',
        BusInterface: 'UHS-I',
        SpeedClass: 'Class 10 / U3',
        VideoSpeedClass: 'V30',
        ReadSpeed: 'Up to 160 MB/s',
        Warranty: '10 Years Limited Lexar India Warranty',
      },
      tags: ['lexar', '1066x', 'silver-series', 'sdxc', '256gb', 'v30'],
    }),
    makeProduct({
      title: 'Lexar Professional 800x PRO 64GB UHS-I V30 SDXC Card (150 MB/s)',
      sku: 'LEXAR-800X-PRO-64GB',
      brand: 'Lexar',
      categorySlug: 'memory-cards-readers',
      price: '1800',
      salePrice: '1500',
      stock: 30,
      description:
        'Everyday 64GB Lexar Professional 800x PRO UHS-I V30 SDXC memory card reaching up to 150 MB/s read speed for Full HD and 4K UHD camera capture.',
      attrs: {
        ProductType: 'SDXC Camera Memory Card',
        Series: 'Professional 800x PRO',
        Capacity: '64GB',
        Format: 'Standard SDXC (Full-Size)',
        BusInterface: 'UHS-I',
        SpeedClass: 'Class 10 / U3',
        VideoSpeedClass: 'V30',
        ReadSpeed: 'Up to 150 MB/s',
        Warranty: '10 Years Limited Lexar India Warranty',
      },
      tags: ['lexar', '800x-pro', 'sdxc', '64gb', 'uhs-i', 'v30'],
    }),
    makeProduct({
      title: 'Lexar Professional 800x PRO 128GB UHS-I V30 SDXC Card (150 MB/s)',
      sku: 'LEXAR-800X-PRO-128GB',
      brand: 'Lexar',
      categorySlug: 'memory-cards-readers',
      price: '2700',
      salePrice: '2300',
      stock: 28,
      description:
        '128GB Lexar Professional 800x PRO UHS-I V30 SDXC card engineered for mid-range DSLRs and mirrorless cameras with reliable 150 MB/s read throughput.',
      attrs: {
        ProductType: 'SDXC Camera Memory Card',
        Series: 'Professional 800x PRO',
        Capacity: '128GB',
        Format: 'Standard SDXC (Full-Size)',
        BusInterface: 'UHS-I',
        SpeedClass: 'Class 10 / U3',
        VideoSpeedClass: 'V30',
        ReadSpeed: 'Up to 150 MB/s',
        Warranty: '10 Years Limited Lexar India Warranty',
      },
      tags: ['lexar', '800x-pro', 'sdxc', '128gb', 'uhs-i', 'v30'],
    }),
    makeProduct({
      title: 'Lexar Professional 800x PRO 256GB UHS-I V30 SDXC Card (150 MB/s)',
      sku: 'LEXAR-800X-PRO-256GB',
      brand: 'Lexar',
      categorySlug: 'memory-cards-readers',
      price: '4600',
      salePrice: '4000',
      stock: 20,
      description:
        'Spacious 256GB Lexar Professional 800x PRO UHS-I V30 SDXC card built for creators capturing long Full HD and 4K UHD camera footage at 150 MB/s read performance.',
      attrs: {
        ProductType: 'SDXC Camera Memory Card',
        Series: 'Professional 800x PRO',
        Capacity: '256GB',
        Format: 'Standard SDXC (Full-Size)',
        BusInterface: 'UHS-I',
        SpeedClass: 'Class 10 / U3',
        VideoSpeedClass: 'V30',
        ReadSpeed: 'Up to 150 MB/s',
        Warranty: '10 Years Limited Lexar India Warranty',
      },
      tags: ['lexar', '800x-pro', 'sdxc', '256gb', 'uhs-i', 'v30'],
    }),
  ];

  // ─── 4. Insert Products & Default Variants (Skip Existing on Conflict) ────
  let insertedCount = 0;
  let skippedCount = 0;

  for (const item of rawProducts) {
    const category = categoryBySlug.get(item.categorySlug);
    if (!category) {
      throw new Error(`Missing category for slug "${item.categorySlug}" on product "${item.sku}"`);
    }

    const [existingVar] = await db
      .select({ id: productVariants.id })
      .from(productVariants)
      .where(eq(productVariants.sku, item.sku))
      .limit(1);
    if (existingVar) {
      skippedCount++;
      continue;
    }

    const { categorySlug: _categorySlug, ...productData } = item;

    const [insertedProduct] = await db
      .insert(products)
      .values({
        ...productData,
        categoryId: category.id,
      })
      .onConflictDoNothing()
      .returning();

    if (insertedProduct) {
      insertedCount++;
      try {
        const priceMinor = Math.round(Number(item.price) * 100);
        const salePriceMinor = item.salePrice ? Math.round(Number(item.salePrice) * 100) : null;
        await db
          .insert(productVariants)
          .values({
            productId: insertedProduct.id,
            sku: item.sku,
            barcode: item.barcode,
            price: item.price,
            salePrice: item.salePrice,
            priceMinor,
            salePriceMinor,
            stockQuantity: item.stock,
            lowStockThreshold: item.lowStockThreshold,
            isActive: item.isActive,
            optionCombinationKey: 'default',
          })
          .onConflictDoNothing();
      } catch {
        // Ignore if productVariants requires additional optional columns
      }
    } else {
      skippedCount++;
    }
  }

  const consolidation = await consolidateSplitVariants(db, 'append-hp-sandisk-lexar');
  logger.info(
    `✅ Standalone HP/SanDisk/Lexar seed finished: ${insertedCount} new products inserted, ${skippedCount} skipped (already existed). Total raw SKUs: ${rawProducts.length}; consolidated groups: ${consolidation.groupsConsolidated}, merged duplicate rows: ${consolidation.childrenMerged}.`,
  );
}

seedHpSandiskLexar()
  .then(async () => {
    await pool.end();
    process.exit(0);
  })
  .catch(async (error) => {
    logger.error('❌ Standalone HP/SanDisk/Lexar seed failed:', error);
    await pool.end().catch(() => undefined);
    process.exit(1);
  });
