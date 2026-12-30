/**
 * Standalone non-destructive seed script containing ONLY the Welborn, DJI Mic (Mic 3 & Mic Mini),
 * and Røde product catalog additions (56 products total).
 *
 * Ensures the required parent category and subcategories exist, then inserts products and default
 * variants using ON CONFLICT DO NOTHING so existing categories, products, users, and orders remain untouched.
 *
 * Run from `server/`:
 *   npx tsx src/infrastructure/database/append-welborn-djimic-rode-seed.ts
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
    .replace(/ø/g, 'o')
    .replace(/α/g, 'alpha-')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

async function seedWelbornDjiMicRode() {
  logger.info('🌱 Starting standalone seed for Welborn, DJI Mic (Mic 3 & Mic Mini), and Røde products...');

  // ─── 1. Ensure Required Categories & Subcategories Exist (Non-Destructive) ──
  const requiredParent = {
    name: 'Camera Accessories & Media',
    slug: 'camera-accessories-media',
    description:
      'CFexpress & UHS-II memory cards, batteries, chargers, grips, flashes, lighting, tripods, and microphones',
    bannerImage: 'https://images.unsplash.com/photo-1542038784456-1ea8e935640e?w=1200',
  };

  const requiredSubCategories = [
    {
      name: 'Studio Lighting, LED Lights & Flashes',
      slug: 'lighting-flash-led',
      parentSlug: 'camera-accessories-media',
      description:
        'Continuous COB video lights, RGB light wands, pocket lights, ring lights, and analog hot-shoe light meters',
      bannerImage: 'https://images.unsplash.com/photo-1524368535928-5b5e00ddc76b?w=1200',
    },
    {
      name: 'Tripods, Monopods & Video Heads',
      slug: 'tripods-monopods',
      parentSlug: 'camera-accessories-media',
      description:
        'Professional aluminum and carbon fiber travel tripods, studio fluid heads, monopods, light stands, and Arca-Swiss plates',
      bannerImage: 'https://images.unsplash.com/photo-1517457373958-b7bdd4587205?w=1200',
    },
    {
      name: 'Batteries, Chargers & Grips',
      slug: 'batteries-chargers-grips',
      parentSlug: 'camera-accessories-media',
      description:
        'Camera batteries, chargers, vertical grips, vlogging grips, and power accessories',
      bannerImage: 'https://images.unsplash.com/photo-1542038784456-1ea8e935640e?w=1200',
    },
    {
      name: 'Memory Cards & Readers',
      slug: 'memory-cards-readers',
      parentSlug: 'camera-accessories-media',
      description: 'CFexpress, SDXC UHS-II memory cards, and high-speed card readers',
      bannerImage: 'https://images.unsplash.com/photo-1542038784456-1ea8e935640e?w=1200',
    },
    {
      name: 'Camera Microphones & Audio Adapters',
      slug: 'camera-microphones',
      parentSlug: 'camera-accessories-media',
      description: 'Wireless microphones, on-camera shotgun mics, studio & podcast audio gear, and adapters',
      bannerImage: 'https://images.unsplash.com/photo-1590602847861-f357a9332bbc?w=1200',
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

  // ─── 2. Product Images & Helpers ────────────────────────────────────────────
  const CATEGORY_ANGLES: Record<string, string[]> = {
    'lighting-flash-led': [
      'https://images.unsplash.com/photo-1524368535928-5b5e00ddc76b?w=800',
      'https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=800',
      'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=800',
      'https://images.unsplash.com/photo-1520523839898-50712411e84e?w=800',
    ],
    'tripods-monopods': [
      'https://images.unsplash.com/photo-1517457373958-b7bdd4587205?w=800',
      'https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?w=800',
      'https://images.unsplash.com/photo-1589872765891-36e4b4e41a73?w=800',
      'https://images.unsplash.com/photo-1543238825-261809be9621?w=800',
    ],
    'batteries-chargers-grips': [
      'https://images.unsplash.com/photo-1542038784456-1ea8e935640e?w=800',
      'https://images.unsplash.com/photo-1609592424109-dd9892f1b177?w=800',
      'https://images.unsplash.com/photo-1584438784894-089d6a62b8fa?w=800',
      'https://images.unsplash.com/photo-1583863788434-e58a36330cf0?w=800',
    ],
    'memory-cards-readers': [
      'https://images.unsplash.com/photo-1542038784456-1ea8e935640e?w=800',
      'https://images.unsplash.com/photo-1628191010210-a59de33e5941?w=800',
      'https://images.unsplash.com/photo-1588508065123-287b28e013da?w=800',
      'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800',
    ],
    'camera-microphones': [
      'https://images.unsplash.com/photo-1590602847861-f357a9332bbc?w=800',
      'https://images.unsplash.com/photo-1520523839898-50712411e84e?w=800',
      'https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?w=800',
      'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=800',
    ],
  };

  let barcodeSeq = 890202680001;
  const nextBarcode = () => String(barcodeSeq++);

  const makeProduct = (opts: {
    title: string;
    sku: string;
    price: string;
    salePrice?: string | null;
    brand: string;
    categorySlug: string;
    images: string[];
    description: string;
    attrs?: Record<string, string>;
    tags?: string[];
    hsnCode?: string;
    stock?: number;
    isFeatured?: boolean;
    isNewArrival?: boolean;
    isBestSeller?: boolean;
    slug?: string;
  }): SeedProductInput => ({
    title: opts.title,
    slug: opts.slug ?? slugify(`${opts.title}-${opts.sku}`),
    sku: opts.sku,
    description: opts.description,
    price: opts.price,
    salePrice: opts.salePrice ?? null,
    stock: opts.stock ?? 15,
    lowStockThreshold: 3,
    images: opts.images.slice(0, 4),
    tags: opts.tags ?? [opts.brand.toLowerCase(), opts.categorySlug, opts.sku.toLowerCase()],
    attributes: toAttrs({ Brand: opts.brand, SKU: opts.sku, ...(opts.attrs ?? {}) }),
    brand: opts.brand,
    hsnCode: opts.hsnCode ?? '85258900',
    gstRateBps: 1800,
    categorySlug: opts.categorySlug,
    isActive: true,
    isFeatured: opts.isFeatured ?? false,
    isNewArrival: opts.isNewArrival ?? false,
    isBestSeller: opts.isBestSeller ?? false,
    barcode: nextBarcode(),
  });

  // ─── 3. Products to Insert ──────────────────────────────────────────────────
  const rawProducts: SeedProductInput[] = [
    // =========================================================================
    // Z4. WELBORN LIGHTING, STANDS, TRIPODS, BATTERIES & MEDIA (welbornindia.com)
    // =========================================================================
    makeProduct({
      title: 'Welborn 180W Bi-Color COB LED Video Light',
      sku: 'WELBORN-180W-BICOLOR-COB',
      brand: 'Welborn',
      categorySlug: 'lighting-flash-led',
      hsnCode: '94054290',
      price: '3499',
      salePrice: null,
      stock: 18,
      description:
        'Continuous 180W bi-color COB LED studio video light with Bowens mount compatibility, stepless dimming, and high CRI illumination for photography, YouTube, and studio video shoots.',
      attrs: {
        OutputPower: '180W COB LED',
        ColorMode: 'Bi-Color Adjustable',
        Mount: 'Standard Studio Light Mount',
        Cooling: 'Active Low-Noise Fan',
        Warranty: 'Welborn India Warranty',
      },
      tags: ['welborn', 'cob-light', 'bi-color', 'studio-lighting', '180w', 'video-light'],
      images: CATEGORY_ANGLES['lighting-flash-led'],
      isFeatured: false,
      isNewArrival: true,
      isBestSeller: true,
    }),
    makeProduct({
      title: 'Welborn C200Bi 200W Bi-Color COB LED Video Light',
      sku: 'WELBORN-C200BI',
      brand: 'Welborn',
      categorySlug: 'lighting-flash-led',
      hsnCode: '94054290',
      price: '13500',
      salePrice: null,
      stock: 12,
      description:
        '200W bi-color continuous COB LED video light engineered for commercial portraiture, interviews, and cinema lighting with Bowens modifier support.',
      attrs: {
        OutputPower: '200W COB LED',
        ColorMode: 'Bi-Color Tungsten to Daylight',
        Mount: 'Bowens S-Mount',
        Application: 'Studio & Commercial Video',
      },
      tags: ['welborn', 'c200bi', '200w', 'cob-light', 'bowens', 'studio-lighting'],
      images: CATEGORY_ANGLES['lighting-flash-led'],
      isFeatured: false,
      isNewArrival: true,
      isBestSeller: false,
    }),
    makeProduct({
      title: 'Welborn VL-300B 300W LED COB Video Light',
      sku: 'WELBORN-VL-300B',
      brand: 'Welborn',
      categorySlug: 'lighting-flash-led',
      hsnCode: '94054290',
      price: '15995',
      salePrice: '9499',
      stock: 10,
      description:
        'High-output 300W studio COB LED continuous video light with Bowens accessory mount, precision dimmer dial, and reliable thermal cooling for film and product photography.',
      attrs: {
        OutputPower: '300W Continuous LED',
        Mount: 'Bowens S-Mount',
        Control: 'Rear Dimmer LCD Panel',
        Usage: 'Commercial Photography & Filmmaking',
      },
      tags: ['welborn', 'vl-300b', '300w', 'cob-light', 'studio-lighting'],
      images: CATEGORY_ANGLES['lighting-flash-led'],
      isFeatured: true,
      isNewArrival: false,
      isBestSeller: true,
    }),
    makeProduct({
      title: 'Welborn VL-500B 500W LED COB Video Light',
      sku: 'WELBORN-VL-500B',
      brand: 'Welborn',
      categorySlug: 'lighting-flash-led',
      hsnCode: '94054290',
      price: '18995',
      salePrice: '13559',
      stock: 8,
      description:
        'Powerful 500W COB LED studio continuous light designed for large softboxes, cinema sets, and studio key lighting with Bowens modifier compatibility.',
      attrs: {
        OutputPower: '500W Continuous LED',
        Mount: 'Bowens S-Mount',
        Chassis: 'Aluminum Alloy Studio Housing',
      },
      tags: ['welborn', 'vl-500b', '500w', 'cob-light', 'cinema-lighting'],
      images: CATEGORY_ANGLES['lighting-flash-led'],
      isFeatured: true,
      isNewArrival: false,
      isBestSeller: false,
    }),
    makeProduct({
      title: 'Welborn F500BI 500W Bi-Color COB LED Video Light',
      sku: 'WELBORN-F500BI',
      brand: 'Welborn',
      categorySlug: 'lighting-flash-led',
      hsnCode: '94054290',
      price: '9599',
      salePrice: null,
      stock: 12,
      description:
        '500W bi-color COB LED continuous video light providing adjustable warm-to-cool color temperature and flicker-free output for broadcast and studio creators.',
      attrs: {
        OutputPower: '500W Bi-Color COB',
        Mount: 'Bowens Mount',
        FlickerFree: 'Yes, High Frame Rate Ready',
      },
      tags: ['welborn', 'f500bi', '500w', 'bi-color', 'cob-light'],
      images: CATEGORY_ANGLES['lighting-flash-led'],
      isFeatured: false,
      isNewArrival: true,
      isBestSeller: false,
    }),
    makeProduct({
      title: 'Welborn F500RGB 500W RGB COB LED Video Light',
      sku: 'WELBORN-F500RGB',
      brand: 'Welborn',
      categorySlug: 'lighting-flash-led',
      hsnCode: '94054290',
      price: '13099',
      salePrice: null,
      stock: 9,
      description:
        'Full-spectrum 500W RGB COB LED studio video light supporting HSI color control, bi-color white balance, and creative lighting FX modes.',
      attrs: {
        OutputPower: '500W RGB + Bi-Color COB',
        ColorSpectrum: 'Full RGB HSI + CCT',
        Mount: 'Bowens S-Mount',
      },
      tags: ['welborn', 'f500rgb', '500w', 'rgb-cob', 'studio-lighting'],
      images: CATEGORY_ANGLES['lighting-flash-led'],
      isFeatured: true,
      isNewArrival: true,
      isBestSeller: false,
    }),
    makeProduct({
      title: 'Welborn VL-720B 720W LED COB Light with App Control',
      sku: 'WELBORN-VL-720B',
      brand: 'Welborn',
      categorySlug: 'lighting-flash-led',
      hsnCode: '94054290',
      price: '21995',
      salePrice: '15499',
      stock: 6,
      description:
        'Flagship 720W high-intensity COB LED continuous light featuring wireless mobile app control, Bowens mount, and robust heat dissipation for commercial cinema production.',
      attrs: {
        OutputPower: '720W High-Output COB',
        Control: 'Wireless App Control & Onboard Dial',
        Mount: 'Bowens S-Mount',
      },
      tags: ['welborn', 'vl-720b', '720w', 'app-control', 'cob-light', 'cinema'],
      images: CATEGORY_ANGLES['lighting-flash-led'],
      isFeatured: true,
      isNewArrival: true,
      isBestSeller: false,
    }),
    makeProduct({
      title: 'Welborn SL500R-80W RGB LED Stick Light (2500K-9900K)',
      sku: 'WELBORN-SL500R-80W',
      brand: 'Welborn',
      categorySlug: 'lighting-flash-led',
      hsnCode: '94054290',
      price: '12000',
      salePrice: '9199',
      stock: 14,
      description:
        '80W RGB LED handheld and stand-mountable light wand with wide 2500K-9900K CCT range, wireless app control, and dynamic creative lighting effects.',
      attrs: {
        OutputPower: '80W RGB LED Wand',
        ColorTemp: '2500K - 9900K',
        Control: 'App Control + Onboard Display',
      },
      tags: ['welborn', 'sl500r', 'stick-light', 'rgb-wand', 'app-control'],
      images: CATEGORY_ANGLES['lighting-flash-led'],
      isFeatured: false,
      isNewArrival: true,
      isBestSeller: true,
    }),
    makeProduct({
      title: 'Welborn LM200RGB Portable 20W RGB LED Video Light (5400mAh)',
      sku: 'WELBORN-LM200RGB',
      brand: 'Welborn',
      categorySlug: 'lighting-flash-led',
      hsnCode: '94054290',
      price: '4000',
      salePrice: '3100',
      stock: 22,
      description:
        'Compact 20W portable RGB LED video light with built-in 5400mAh rechargeable battery, full RGB/CCT modes, and cold-shoe/1/4"-20 camera mounting.',
      attrs: {
        OutputPower: '20W RGB LED',
        Battery: 'Built-in 5400mAh Rechargeable',
        Mount: 'Cold Shoe & 1/4"-20 Thread',
      },
      tags: ['welborn', 'lm200rgb', 'portable-led', 'rgb-light', 'on-camera'],
      images: CATEGORY_ANGLES['lighting-flash-led'],
      isFeatured: false,
      isNewArrival: false,
      isBestSeller: true,
    }),
    makeProduct({
      title: 'Welborn WB-OS-70R RGB LED Video Spotlight',
      sku: 'WELBORN-WB-OS-70R',
      brand: 'Welborn',
      categorySlug: 'lighting-flash-led',
      hsnCode: '94054290',
      price: '5999',
      salePrice: null,
      stock: 15,
      description:
        'Focused RGB LED video spotlight designed for dramatic rim lighting, background color washes, and creative music video or portrait shoots.',
      attrs: {
        Type: 'RGB LED Video Spotlight',
        ColorControl: 'Full RGB & CCT Adjustment',
        Mount: 'Standard Light Stand Spigot',
      },
      tags: ['welborn', 'wb-os-70r', 'rgb-spotlight', 'video-light'],
      images: CATEGORY_ANGLES['lighting-flash-led'],
      isFeatured: false,
      isNewArrival: true,
      isBestSeller: false,
    }),
    makeProduct({
      title: 'Welborn WB-SP288BRC Bi-Color Studio LED Light',
      sku: 'WELBORN-WB-SP288BRC',
      brand: 'Welborn',
      categorySlug: 'lighting-flash-led',
      hsnCode: '94054290',
      price: '6500',
      salePrice: null,
      stock: 14,
      description:
        'Soft-diffused bi-color studio LED panel light delivering even, eye-friendly illumination for portraits, live streaming, podcasts, and beauty photography.',
      attrs: {
        Type: 'Soft Bi-Color LED Panel',
        Diffusion: 'Integrated Soft Light Diffuser',
        Mounting: 'Tilting Stand Bracket',
      },
      tags: ['welborn', 'wb-sp288brc', 'led-panel', 'bi-color', 'streaming-light'],
      images: CATEGORY_ANGLES['lighting-flash-led'],
      isFeatured: false,
      isNewArrival: false,
      isBestSeller: false,
    }),
    makeProduct({
      title: 'Welborn WB-RL-19B RT 19-Inch LED Ring Light with Remote Control',
      sku: 'WELBORN-WB-RL-19B-RT',
      brand: 'Welborn',
      categorySlug: 'lighting-flash-led',
      hsnCode: '94054290',
      price: '3599',
      salePrice: null,
      stock: 25,
      description:
        '19-inch bi-color LED ring light with wireless remote control, dimming knobs, smartphone holder, and AC/battery power flexibility for creators and makeup studios.',
      attrs: {
        Diameter: '19 Inches',
        Control: 'Wireless Remote + Dual Dimmer Knobs',
        Mount: 'Standard Light Stand Mount + Phone Holder',
      },
      tags: ['welborn', 'wb-rl-19b', 'ring-light', 'remote', 'vlogging'],
      images: CATEGORY_ANGLES['lighting-flash-led'],
      isFeatured: false,
      isNewArrival: false,
      isBestSeller: true,
    }),
    makeProduct({
      title: 'Welborn WB-768B Bi-Color Dimmable LED Video Light with Barndoor',
      sku: 'WELBORN-WB-768B',
      brand: 'Welborn',
      categorySlug: 'lighting-flash-led',
      hsnCode: '94054290',
      price: '2100',
      salePrice: null,
      stock: 24,
      description:
        'Bi-color 768-LED on-camera and stand-mountable video light panel featuring four-leaf metal barndoors for precise light spill control and NP-F battery support.',
      attrs: {
        LEDCount: '768 High-CRI Bi-Color LEDs',
        LightShaping: '4-Leaf Barndoor Included',
        Power: 'NP-F Series Battery / DC Adapter',
      },
      tags: ['welborn', 'wb-768b', 'led-panel', 'barndoor', 'bi-color'],
      images: CATEGORY_ANGLES['lighting-flash-led'],
      isFeatured: false,
      isNewArrival: false,
      isBestSeller: false,
    }),
    makeProduct({
      title: 'Welborn S1 Bracket S-Type Speedlite & Softbox Holder',
      sku: 'WELBORN-S1-BRACKET',
      brand: 'Welborn',
      categorySlug: 'lighting-flash-led',
      hsnCode: '90069900',
      price: '600',
      salePrice: null,
      stock: 40,
      description:
        'Universal S-type speedlite flash bracket with Bowens/Elinchrom modifier mount and umbrella hole for attaching softboxes, snoots, and reflectors to studio stands.',
      attrs: {
        Compatibility: 'Speedlite Flashes & Bowens Mount Modifiers',
        UmbrellaMount: 'Integrated Locking Umbrella Hole',
        Material: 'Reinforced Impact-Resistant Polymer',
      },
      tags: ['welborn', 's1-bracket', 'softbox-holder', 'speedlite-mount'],
      images: CATEGORY_ANGLES['lighting-flash-led'],
      isFeatured: false,
      isNewArrival: false,
      isBestSeller: true,
    }),
    makeProduct({
      title: 'Welborn TR-999AF Professional 4-Section Camera Tripod (210cm)',
      sku: 'WELBORN-TR-999AF',
      brand: 'Welborn',
      categorySlug: 'tripods-monopods',
      hsnCode: '96200000',
      price: '2999',
      salePrice: null,
      stock: 18,
      description:
        'Tall 210cm 4-section aluminum camera tripod with quick-release head, geared center column, flip leg locks, and carrying bag for DSLR, mirrorless, and video rigs.',
      attrs: {
        MaxHeight: '210 cm',
        Sections: '4-Section Aluminum Legs',
        HeadType: '3-Way Pan/Tilt Quick-Release Head',
      },
      tags: ['welborn', 'tr-999af', 'tripod', '210cm', 'camera-support'],
      images: CATEGORY_ANGLES['tripods-monopods'],
      isFeatured: false,
      isNewArrival: false,
      isBestSeller: true,
    }),
    makeProduct({
      title: 'Welborn Professional Monopod 047 (4-Section Camera Monopod)',
      sku: 'WELBORN-MONOPOD-047',
      brand: 'Welborn',
      categorySlug: 'tripods-monopods',
      hsnCode: '96200000',
      price: '4099',
      salePrice: null,
      stock: 16,
      description:
        'Lightweight 4-section camera monopod with quick flip locks, padded foam grip, wrist strap, and non-slip rubber foot for sports, wedding, and event shooting.',
      attrs: {
        Sections: '4 Sections with Flip Locks',
        Grip: 'Cushioned Ergonomic Foam Grip',
        MountingThread: 'Standard 1/4"-20 / 3/8" Camera Screw',
      },
      tags: ['welborn', 'monopod-047', 'monopod', 'wedding-photography'],
      images: CATEGORY_ANGLES['tripods-monopods'],
      isFeatured: false,
      isNewArrival: false,
      isBestSeller: false,
    }),
    makeProduct({
      title: 'Welborn LS-9 Heavy-Duty 9 Feet Aluminum Studio Light Stand',
      sku: 'WELBORN-LS-9',
      brand: 'Welborn',
      categorySlug: 'tripods-monopods',
      hsnCode: '96200000',
      price: '3599',
      salePrice: '1250',
      stock: 30,
      description:
        'Sturdy 9-feet aluminum alloy studio light stand with spring-cushioned sections and 5/8" stud mount for ring lights, COB LED lights, strobes, and softboxes.',
      attrs: {
        MaxHeight: '9 Feet (274 cm)',
        Material: 'Aluminum Alloy',
        Spigot: 'Universal 5/8" Stud with 1/4" Thread',
      },
      tags: ['welborn', 'ls-9', 'light-stand', 'studio-stand', '9-feet'],
      images: CATEGORY_ANGLES['tripods-monopods'],
      isFeatured: false,
      isNewArrival: false,
      isBestSeller: true,
    }),
    makeProduct({
      title: 'Welborn NP-FZ100 Dual Camera Battery and Charger Combo (for Sony)',
      sku: 'WELBORN-NP-FZ100-COMBO',
      brand: 'Welborn',
      categorySlug: 'batteries-chargers-grips',
      hsnCode: '85076000',
      price: '3999',
      salePrice: null,
      stock: 20,
      description:
        'Twin NP-FZ100 rechargeable lithium-ion camera batteries paired with a dual-slot USB charger compatible with Sony Alpha mirrorless cameras.',
      attrs: {
        Compatibility: 'Sony Alpha A7 III, A7 IV, A7C, A7R IV/V, A6700, FX3, FX30',
        KitContents: '2x NP-FZ100 Batteries + Dual Charger',
        Input: 'USB Charging Interface',
      },
      tags: ['welborn', 'np-fz100', 'sony-battery', 'dual-charger'],
      images: CATEGORY_ANGLES['batteries-chargers-grips'],
      isFeatured: false,
      isNewArrival: false,
      isBestSeller: true,
    }),
    makeProduct({
      title: 'Welborn NP-F990 USB Type-C Rechargeable Battery',
      sku: 'WELBORN-NP-F990-TYPEC',
      brand: 'Welborn',
      categorySlug: 'batteries-chargers-grips',
      hsnCode: '85076000',
      price: '1999',
      salePrice: null,
      stock: 25,
      description:
        'High-capacity NP-F990 battery featuring built-in USB Type-C direct charging and LED charge indicator for Sony camcorders, field monitors, and LED lights.',
      attrs: {
        Series: 'Sony NP-F990 Compatible',
        ChargingPort: 'Direct USB Type-C Charging',
        Compatibility: 'LED Video Lights, Monitors & Camcorders',
      },
      tags: ['welborn', 'np-f990', 'type-c-battery', 'led-light-battery'],
      images: CATEGORY_ANGLES['batteries-chargers-grips'],
      isFeatured: false,
      isNewArrival: true,
      isBestSeller: true,
    }),
    makeProduct({
      title: 'Welborn NP-F990 Platinum High-Capacity Battery',
      sku: 'WELBORN-NP-F990-PLATINUM',
      brand: 'Welborn',
      categorySlug: 'batteries-chargers-grips',
      hsnCode: '85076000',
      price: '2599',
      salePrice: null,
      stock: 18,
      description:
        'Extended-runtime NP-F990 Platinum Series lithium-ion battery engineered for long-duration studio LED lighting, field monitors, and broadcast camcorders.',
      attrs: {
        Series: 'Platinum Series NP-F990',
        Compatibility: 'Sony L-Series Mount Gear & LED Panels',
      },
      tags: ['welborn', 'np-f990-platinum', 'battery', 'studio-power'],
      images: CATEGORY_ANGLES['batteries-chargers-grips'],
      isFeatured: false,
      isNewArrival: false,
      isBestSeller: false,
    }),
    makeProduct({
      title: 'Welborn Dual LCD Camera Battery Charger for Canon LP-E6 / LP-E6N / LP-E6NH',
      sku: 'WELBORN-CHARGER-LPE6-DUAL',
      brand: 'Welborn',
      categorySlug: 'batteries-chargers-grips',
      hsnCode: '85044090',
      price: '1749',
      salePrice: null,
      stock: 22,
      description:
        'Smart dual-bay LCD charger displaying real-time battery charge levels for Canon LP-E6, LP-E6N, and LP-E6NH camera batteries.',
      attrs: {
        Compatibility: 'Canon LP-E6 / LP-E6N / LP-E6NH',
        Display: 'Dual Channel LCD Charge Meter',
        Slots: '2 Independent Charging Bays',
      },
      tags: ['welborn', 'lp-e6-charger', 'canon-charger', 'dual-lcd'],
      images: CATEGORY_ANGLES['batteries-chargers-grips'],
      isFeatured: false,
      isNewArrival: false,
      isBestSeller: false,
    }),
    makeProduct({
      title: 'Welborn BG1100DH Vertical Battery Grip (for Canon EOS)',
      sku: 'WELBORN-BG1100DH',
      brand: 'Welborn',
      categorySlug: 'batteries-chargers-grips',
      hsnCode: '90069100',
      price: '4207',
      salePrice: null,
      stock: 10,
      description:
        'Ergonomic vertical shooting battery grip with shutter release button and dual-battery capacity for extended Canon EOS DSLR sessions.',
      attrs: {
        Compatibility: 'Canon EOS 1100D / 1200D / 1300D Series',
        Controls: 'Vertical Shutter Button & Control Dials',
      },
      tags: ['welborn', 'bg1100dh', 'battery-grip', 'canon'],
      images: CATEGORY_ANGLES['batteries-chargers-grips'],
      isFeatured: false,
      isNewArrival: false,
      isBestSeller: false,
    }),
    makeProduct({
      title: 'Welborn WB-BG-MB-N12H Vertical Battery Grip (for Nikon)',
      sku: 'WELBORN-WB-BG-MB-N12H',
      brand: 'Welborn',
      categorySlug: 'batteries-chargers-grips',
      hsnCode: '90069100',
      price: '8000',
      salePrice: null,
      stock: 8,
      description:
        'Pro vertical battery power pack grip for Nikon mirrorless cameras providing vertical shutter, command dials, and extended dual-battery runtime.',
      attrs: {
        Compatibility: 'Nikon Z8 / MB-N12 Compatible Mount',
        Controls: 'Vertical Shutter Release, AF-ON & Dual Dials',
      },
      tags: ['welborn', 'mb-n12', 'battery-grip', 'nikon'],
      images: CATEGORY_ANGLES['batteries-chargers-grips'],
      isFeatured: false,
      isNewArrival: true,
      isBestSeller: false,
    }),
    makeProduct({
      title: 'Welborn WB-BG-DMW-BGG9 Vertical Battery Grip (for Panasonic Lumix)',
      sku: 'WELBORN-WB-BG-DMW-BGG9',
      brand: 'Welborn',
      categorySlug: 'batteries-chargers-grips',
      hsnCode: '90069100',
      price: '7980',
      salePrice: null,
      stock: 8,
      description:
        'Dedicated vertical battery grip for Panasonic Lumix G9/mirrorless cameras offering enhanced vertical ergonomics and extended power endurance.',
      attrs: {
        Compatibility: 'Panasonic Lumix DMW-BGG9 Compatible',
        Controls: 'Vertical Shutter, Joystick & Command Dials',
      },
      tags: ['welborn', 'dmw-bgg9', 'battery-grip', 'panasonic-lumix'],
      images: CATEGORY_ANGLES['batteries-chargers-grips'],
      isFeatured: false,
      isNewArrival: false,
      isBestSeller: false,
    }),
    makeProduct({
      title: 'Welborn Blaze Pro SDXC UHS-II Memory Card',
      sku: 'WELBORN-BLAZE-PRO-SDXC',
      brand: 'Welborn',
      categorySlug: 'memory-cards-readers',
      hsnCode: '85235100',
      price: '4600',
      salePrice: null,
      stock: 20,
      description:
        'High-speed Welborn Blaze Pro SDXC UHS-II memory card engineered for continuous RAW burst photography and smooth 4K UHD cinema video recording.',
      attrs: {
        Format: 'SDXC UHS-II',
        Application: '4K Video & High-Speed RAW Burst',
        Compatibility: 'Mirrorless & Cinema Cameras',
      },
      tags: ['welborn', 'blaze-pro', 'sdxc', 'uhs-ii', 'memory-card'],
      images: CATEGORY_ANGLES['memory-cards-readers'],
      isFeatured: false,
      isNewArrival: true,
      isBestSeller: false,
    }),

    // =========================================================================
    // Z5. DJI MIC 3 & DJI MIC MINI (https://djiindiashop.com/collections/dji-mic-3 & /dji-mic-mini)
    // =========================================================================
    ...([
      [
        'DJI Mic 3 (2 TX + 1 RX + Charging Case) Wireless Microphone System',
        'DJI-MIC-3-COMBO',
        '45990',
        '35990',
        'Flagship 2-person wireless microphone system featuring 32-bit float internal dual-file recording, built-in timecode, dual-band 2.4/5.8 GHz transmission up to 400m, 1.1" AMOLED touchscreen receiver, and 28-hour charging case.',
        {
          Recording: '32-Bit Float Internal Dual-File',
          Range: '400m Dual-Band 2.4/5.8 GHz',
          Sync: 'Built-in Timecode Generator',
          Kit: '2 Transmitters + 1 Receiver + Charging Case',
        },
        true,
      ],
      [
        'DJI Mic 3 (1 TX + 1 RX) Single-Person Wireless Microphone System',
        'DJI-MIC-3-1TX-1RX',
        '22999',
        null,
        'Single-person DJI Mic 3 wireless audio kit with 32-bit float internal recording, adaptive gain control, two-level noise cancellation, timecode sync, and AMOLED receiver.',
        {
          Recording: '32-Bit Float Internal',
          Control: '1.1" AMOLED Touchscreen Receiver',
          Kit: '1 Transmitter + 1 Receiver',
        },
        false,
      ],
      [
        'DJI Mic 3 Clip-On Wireless Transmitter (Standalone TX)',
        'DJI-MIC-3-TX',
        '12999',
        null,
        'Expandable standalone DJI Mic 3 clip-on transmitter and 32-bit float onboard recorder supporting multi-mic pairing (up to 4 TX per RX) and magnetic attachment.',
        {
          Recording: '32-Bit Float Onboard Recorder',
          Pairing: 'Up to 4 TX to 1 RX Expansion',
          Attachment: 'Magnetic Clip-On Design',
        },
        false,
      ],
      [
        'DJI Mic Series Camera Adapter',
        'DJI-MIC-SERIES-CAMERA-ADAPTER',
        '3999',
        '2975',
        'Direct-mount camera hot-shoe/MI-shoe audio adapter for DJI Mic receivers, enabling clean digital/analog camera audio connection and power transfer without extra 3.5mm cables.',
        {
          Compatibility: 'DJI Mic 3 & DJI Mic Mini Series Receivers',
          Interface: 'Direct Camera Shoe Digital Audio Adapter',
        },
        false,
      ],
      [
        'DJI Mic 3 Mobile Phone Adapter (Lightning)',
        'DJI-MIC-3-LIGHTNING-ADAPTER',
        '2599',
        '1999',
        'Compact MFi-compatible Lightning connector adapter for linking the DJI Mic 3 receiver directly to Lightning-equipped iPhone and iPad devices.',
        { Connector: 'Apple Lightning', Compatibility: 'DJI Mic 3 Receiver' },
        false,
      ],
      [
        'DJI Mic 3 Multi-Color Windscreens',
        'DJI-MIC-3-WINDSCREENS',
        '2599',
        '1999',
        'Multi-color furry deadcat windscreen pack custom-fitted for DJI Mic 3 transmitters to suppress outdoor wind noise and match talent attire.',
        { Function: 'Outdoor Wind & Plosive Noise Reduction', Compatibility: 'DJI Mic 3 Transmitter' },
        false,
      ],
      [
        'DJI Mic Mini (2 TX + 1 RX + Charging Case) Ultralight Wireless Mic',
        'DJI-MIC-MINI-COMBO',
        '18999',
        null,
        'Ultralight 10g clip-on dual-channel wireless microphone kit featuring multi-level active noise cancelling, automatic limiting, OsmoAudio direct pairing, and smart charging case.',
        {
          FormFactor: '10g Ultralight Magnetic Clip-On',
          Features: 'Multi-Level Noise Cancelling & Auto Limiting',
          Kit: '2 Transmitters + 1 Receiver + Charging Case',
        },
        true,
      ],
      [
        'DJI Mic Mini (1 TX + 1 RX) Compact Wireless Microphone',
        'DJI-MIC-MINI-1TX-1RX',
        '10999',
        null,
        'Compact solo vlogging wireless microphone system offering crisp 48kHz audio, two-stage noise cancellation, and seamless smartphone, camera, and DJI Osmo compatibility.',
        {
          FormFactor: 'Ultralight 10g Transmitter',
          Audio: '48kHz High-Detail Wireless Capture',
          Kit: '1 Transmitter + 1 Receiver',
        },
        false,
      ],
      [
        'DJI Mic Mini Standalone Transmitter (1 TX)',
        'DJI-MIC-MINI-TX',
        '8990',
        null,
        'Standalone DJI Mic Mini transmitter compatible with DJI OsmoAudio direct Bluetooth connection (Osmo Action 5 Pro, Osmo Pocket 3) or receiver expansion.',
        {
          Compatibility: 'DJI OsmoAudio Direct Connect & Mic Mini RX',
          Weight: '10g Ultralight Transmitter',
        },
        false,
      ],
      [
        'DJI Mic Mini Mobile Phone Adapter (Lightning)',
        'DJI-MIC-MINI-LIGHTNING-ADAPTER',
        '2599',
        '1999',
        'Modular Lightning mobile adapter enabling direct connection between the DJI Mic Mini receiver and Lightning iOS smartphones.',
        { Connector: 'Apple Lightning', Compatibility: 'DJI Mic Mini Receiver' },
        false,
      ],
    ] as const).map(([title, sku, price, salePrice, description, attrs, featured]) =>
      makeProduct({
        title,
        sku,
        price,
        salePrice,
        brand: 'DJI',
        categorySlug: 'camera-microphones',
        hsnCode: '85181000',
        images: CATEGORY_ANGLES['camera-microphones'],
        description,
        attrs: { Series: 'DJI Mic Wireless Audio', Warranty: 'Official DJI India Warranty', ...attrs },
        isFeatured: featured,
        isNewArrival: sku.includes('MIC-3') || sku.includes('MIC-MINI'),
        isBestSeller: sku === 'DJI-MIC-3-COMBO' || sku === 'DJI-MIC-MINI-COMBO' || sku === 'DJI-MIC-MINI-1TX-1RX',
      }),
    ),

    // =========================================================================
    // Z6. RØDE MICROPHONES & CREATOR AUDIO (https://rode.com/en-int - Verified India Stock)
    // =========================================================================
    ...([
      [
        'Røde Wireless PRO Compact 2-Person Wireless Microphone System',
        'RODE-WIRELESS-PRO',
        '53100',
        '37999',
        'Flagship Series IV 2.4GHz dual-channel wireless mic system featuring 32-bit float onboard recording (32GB memory), SMPTE timecode sync, GainAssist, locking 3.5mm connectors, and 2x Lavalier II mics with smart charge case.',
        {
          Transmission: 'Series IV 2.4GHz Digital (260m)',
          Recording: '32-Bit Float Onboard + Timecode',
          Includes: 'Smart Charge Case + 2x Lavalier II Mics',
        },
        '85181000',
        true,
        false,
        true,
      ],
      [
        'Røde Wireless GO (Gen 3) Dual-Channel Wireless Microphone System',
        'RODE-WIRELESS-GO-GEN3',
        '35000',
        '31845',
        'Third-generation iconic dual-channel compact wireless microphone featuring 32-bit float onboard recording, intelligent GainAssist, locking lavalier connectors, and universal camera/USB-C/Lightning support.',
        {
          Transmission: 'Series IV 2.4GHz Encrypted',
          Recording: '32-Bit Float Internal Backup',
          Compatibility: 'Cameras, iOS, Android & Computers',
        },
        '85181000',
        true,
        true,
        true,
      ],
      [
        'Røde Wireless GO II Dual-Channel Wireless Microphone System',
        'RODE-WIRELESS-GO-II',
        '38000',
        '24999',
        'Dual-channel compact wireless microphone system with two clip-on transmitters, onboard backup recording, 200m line-of-sight range, and 3.5mm TRS + USB-C digital audio output.',
        {
          Channels: 'Dual-Channel (2 TX + 1 RX)',
          Range: 'Up to 200m Line-of-Sight',
          OnboardMemory: 'Over 40 Hours Internal Recording',
        },
        '85181000',
        false,
        false,
        true,
      ],
      [
        'Røde Wireless GO II Single Compact Wireless Microphone System',
        'RODE-WIRELESS-GO-II-SINGLE',
        '26950',
        '19999',
        'Single-transmitter ultra-compact digital wireless mic system offering onboard recording, safety channel, 3.5mm camera output, and USB-C audio interface functionality.',
        { Channels: 'Single-Channel (1 TX + 1 RX)', Outputs: '3.5mm TRS Analog + USB-C Digital' },
        '85181000',
        false,
        false,
        false,
      ],
      [
        'Røde Wireless ME Ultra-Compact Wireless Microphone System',
        'RODE-WIRELESS-ME',
        '20300',
        null,
        'Effortless wireless microphone featuring GainAssist auto-leveling and built-in broadcast-grade microphones on both the transmitter and camera receiver for two-way recording.',
        {
          Technology: 'Intelligent GainAssist',
          UniqueFeature: 'Built-in Mic on Transmitter & Receiver',
          Compatibility: 'Cameras, Smartphones & Computers',
        },
        '85181000',
        false,
        false,
        false,
      ],
      [
        'Røde Wireless Micro Ultracompact 2-Person Wireless Microphone',
        'RODE-WIRELESS-MICRO',
        '16699',
        null,
        'Pocket-sized two-person smartphone wireless microphone kit with direct plug-in receiver, splash-resistant clip-on transmitters, GainAssist, and pocket charging case.',
        { Target: 'Mobile Creators & Smartphone Video', Battery: 'Up to 21 Hours with Charging Case' },
        '85181000',
        false,
        true,
        false,
      ],
      [
        'Røde Interview PRO Wireless Handheld Condenser Microphone',
        'RODE-INTERVIEW-PRO',
        '32295',
        null,
        'Broadcast-grade wireless handheld omnidirectional condenser microphone with 32-bit float onboard recording, GainAssist, internal pop filter, and Røde Series IV receiver compatibility.',
        {
          Capsule: 'Broadcast-Grade Omnidirectional Condenser',
          Recording: '32-Bit Float (40+ Hours Onboard)',
          Compatibility: 'Wireless PRO, Wireless GO II, Wireless ME, RødeCaster',
        },
        '85181000',
        true,
        true,
        false,
      ],
      [
        'Røde VideoMic NTG Hybrid Analog/USB Camera Shotgun Microphone',
        'RODE-VIDEOMIC-NTG',
        '32450',
        '28999',
        'Feature-packed broadcast-grade camera-mount shotgun mic with acoustic annular line tube design, stepless gain control, safety channel, USB-C audio output, and auto-sensing 3.5mm TRS/TRRS jack.',
        {
          PolarPattern: 'Supercardioid',
          Output: 'Auto-Sensing 3.5mm + USB-C (24-bit/48kHz)',
          Battery: '30+ Hours USB-C Rechargeable',
        },
        '85181000',
        true,
        false,
        true,
      ],
      [
        'Røde VideoMic GO II Ultracompact Camera-Mount Shotgun Microphone',
        'RODE-VIDEOMIC-GO-II',
        '11000',
        null,
        'Lightweight battery-free directional shotgun mic utilizing annular line tube technology with dual 3.5mm TRS camera and USB-C digital connectivity plus HELIX isolation mount.',
        { Power: 'Battery-Free (Plug-in Power / USB-C)', Mount: 'HELIX Shock Mount', Weight: '89g Compact Body' },
        '85181000',
        false,
        false,
        true,
      ],
      [
        'Røde VideoMicro II Ultracompact On-Camera Microphone',
        'RODE-VIDEOMICRO-II',
        '15115',
        null,
        'Ultra-compact battery-free on-camera shotgun mic with Røde annular line tube acoustics, HELIX isolation shock mount, and deluxe foam and furry windshields.',
        { Power: 'Battery-Free Camera Plug-In Power', Mount: 'HELIX Isolation Mount' },
        '85181000',
        false,
        false,
        false,
      ],
      [
        'Røde NTG5 Moisture-Resistant Shotgun Microphone Location Recording Kit',
        'RODE-NTG5-KIT',
        '109180',
        null,
        'Ultralight broadcast-grade RF-bias moisture-resistant short shotgun mic kit bundled with PG2-R pistol grip shock mount, WS10 deluxe windshield, and location accessories.',
        {
          Technology: 'RF-Bias Moisture-Resistant Acoustic Design',
          Included: 'NTG5 Mic + PG2-R Pistol Grip + WS10 Windshield',
          Weight: '76g Aluminum Body',
        },
        '85181000',
        true,
        false,
        false,
      ],
      [
        'Røde Lavalier GO Professional Wearable Lapel Microphone',
        'RODE-LAVALIER-GO',
        '9650',
        '6800',
        'Broadcast-quality omnidirectional 4.5mm miniature lapel microphone with Kevlar-reinforced cable and 3.5mm TRS connector tailored for Wireless PRO/GO/ME and camera recorders.',
        {
          Pattern: 'Omnidirectional Condenser',
          Cable: 'Kevlar-Reinforced 1.2m',
          Connector: 'Gold-Plated 3.5mm TRS',
        },
        '85181000',
        false,
        false,
        true,
      ],
      [
        'Røde Lavalier II Low-Profile Broadcast Lavalier Microphone',
        'RODE-LAVALIER-II',
        '16665',
        null,
        'Premium flat low-profile capsule lavalier mic with flat braided cable, locking 3.5mm TRS plug, pop filter, mini furry windshield, and compact zip case.',
        { Design: 'Ultra-Low-Profile Flat Capsule', Connector: 'Locking 3.5mm TRS' },
        '85181000',
        false,
        false,
        false,
      ],
      [
        'Røde PodMic Dynamic Broadcast Podcasting Microphone',
        'RODE-PODMIC',
        '13500',
        null,
        'All-metal dynamic XLR podcasting microphone tuned for rich broadcast vocal clarity with internal pop filter, internal shock mounting, and integrated swing mount.',
        { Type: 'Dynamic Broadcast XLR', Construction: 'All-Metal Heavy-Duty Chassis' },
        '85181000',
        false,
        false,
        true,
      ],
      [
        'Røde PodMic USB Dual XLR & USB-C Broadcast Microphone',
        'RODE-PODMIC-USB',
        '28500',
        '24500',
        'Versatile dynamic broadcast microphone featuring both XLR analog output and USB-C digital output with built-in Revolution Preamp, APHEX DSP, and zero-latency headphone monitoring.',
        { Connectivity: 'Dual XLR + USB-C', Processing: 'Onboard APHEX DSP & Revolution Preamp' },
        '85181000',
        true,
        true,
        false,
      ],
      [
        'Røde NT1 Signature Series Studio Condenser Microphone',
        'RODE-NT1-SIGNATURE',
        '21250',
        null,
        'Large-diaphragm 1-inch HF6 studio condenser microphone delivering ultra-low 4dBA self-noise and warm classic clarity, bundled with SM6 shock mount, pop shield, and XLR cable.',
        {
          Capsule: '1-Inch HF6 True Condenser',
          SelfNoise: 'Ultra-Low 4dBA',
          Includes: 'SM6 Shock Mount + Pop Filter + XLR Cable',
        },
        '85181000',
        false,
        false,
        false,
      ],
      [
        'Røde NT-USB+ Studio-Grade USB-C Condenser Microphone',
        'RODE-NT-USB-PLUS',
        '26550',
        '24051',
        'Professional cardioid USB-C condenser microphone with ultra-low-noise Revolution Preamp, onboard APHEX audio processing, zero-latency headphone output, and pop shield.',
        {
          Connectivity: 'USB-C Digital Audio',
          Processing: 'Internal APHEX DSP',
          Includes: 'Desktop Tripod & Pop Filter',
        },
        '85181000',
        false,
        false,
        false,
      ],
      [
        'RødeCaster Duo Integrated Audio Production Studio',
        'RODE-RODECASTER-DUO',
        '70000',
        '57999',
        'Compact all-in-one podcast, streaming, and video-audio production console featuring two ultra-low-noise Revolution Preamps, integrated wireless mic receiver, SMART pads, and dual USB-C.',
        {
          Preamps: '2x Revolution Preamps (+76dB Gain)',
          Wireless: 'Built-in Series IV Wireless Mic Receiver',
          Pads: '6 Customizable SMART Pads',
        },
        '85184000',
        true,
        false,
        false,
      ],
      [
        'Røde Streamer X Video Capture Card & Audio Interface',
        'RODE-STREAMER-X',
        '38905',
        null,
        'All-in-one 4K30/2K60 HDMI video capture card, Neutrik XLR/headset preamp, integrated wireless mic receiver, and SMART pad controller for streamers and hybrid creators.',
        {
          VideoCapture: 'Up to 4K30 Streaming / 4K60 Passthrough HDMI',
          Audio: 'Revolution Preamp + Series IV Wireless RX',
        },
        '85184000',
        false,
        true,
        false,
      ],
      [
        'Røde NTH-100 Professional Over-Ear Studio Headphones',
        'RODE-NTH-100',
        '24400',
        '21499',
        'Precision-matched dynamic driver monitoring headphones featuring Alcantara memory-foam earpads with CoolTech gel for effortless long-session video editing and audio mixing.',
        {
          Drivers: 'Custom-Matched 40mm Dynamic',
          Comfort: 'Alcantara + CoolTech Gel Earpads',
          Cable: 'Dual-Sided Detachable Locking Cable',
        },
        '85183000',
        false,
        false,
        false,
      ],
      [
        'Røde PSA1+ Professional Studio Boom Arm',
        'RODE-PSA1-PLUS',
        '20000',
        '15999',
        'Silent parallelogram spring studio boom arm with precision damping, neoprene arm cover, integrated cable management, and desk clamp/insert mounting supporting up to 1.2kg mics.',
        {
          Payload: '94g to 1.2kg Mic Weight Support',
          Reach: '940mm Horizontal / 860mm Vertical',
          Mount: 'Threaded Desk Clamp + Desk Insert',
        },
        '96200000',
        false,
        false,
        true,
      ],
    ] as const).map(([title, sku, price, salePrice, description, attrs, hsnCode, featured, newArrival, bestSeller]) =>
      makeProduct({
        title,
        sku,
        price,
        salePrice,
        brand: 'Rode',
        categorySlug: 'camera-microphones',
        hsnCode,
        images: CATEGORY_ANGLES['camera-microphones'],
        description,
        attrs: { Warranty: 'Official Røde India Warranty', ...attrs },
        isFeatured: featured,
        isNewArrival: newArrival,
        isBestSeller: bestSeller,
      }),
    ),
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

  const consolidation = await consolidateSplitVariants(db, 'append-welborn-djimic-rode');
  logger.info(
    `✅ Standalone seed finished: ${insertedCount} new products inserted, ${skippedCount} skipped (already existed). Consolidated variant groups: ${consolidation.groupsConsolidated}.`,
  );
}

seedWelbornDjiMicRode()
  .then(async () => {
    await pool.end();
    process.exit(0);
  })
  .catch(async (error) => {
    logger.error('❌ Standalone seed failed:', error);
    await pool.end().catch(() => undefined);
    process.exit(1);
  });
