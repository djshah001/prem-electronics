/**
 * Shared idempotent variant consolidation helper used across standalone seed scripts
 * and the repository variant audit so products differing solely by capacity, filter
 * thread size, mount, or kit/combo configuration share one `variable` parent product
 * with proper `product_options`, `product_option_values`, `product_variants`, and
 * `variant_option_values` records.
 */
import { pathToFileURL } from 'node:url';
import { eq, and, inArray, ne } from 'drizzle-orm';
import type { DB } from './db.js';
import {
  cartItems,
  orderItems,
  products,
  productOptions,
  productOptionValues,
  productVariants,
  reviews,
  variantOptionValues,
  wishlists,
} from './schema/index.js';
import logger from '../../core/logger/logger.js';

export interface VariantMergeItem {
  sku: string;
  label: string;
}

export interface VariantMergeGroup {
  seedScope: Array<'seed' | 'append-brands' | 'append-welborn-djimic-rode' | 'append-hp-sandisk-lexar'>;
  parentSku: string;
  parentTitle: string;
  optionName: string;
  description?: string;
  items: VariantMergeItem[];
}

const slugify = (text: string): string =>
  text
    .toLowerCase()
    .replace(/ø/g, 'o')
    .replace(/α/g, 'alpha-')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

const normKey = (text: string): string =>
  text
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9.+_-]+/g, '-')
    .replace(/(^-|-$)/g, '');

export const VARIANT_MERGE_GROUPS: VariantMergeGroup[] = [
  // ── 1. HP USB Pen Drives (append-hp-sandisk-lexar-seed.ts: 12 -> 5) ──
  {
    seedScope: ['append-hp-sandisk-lexar'],
    parentSku: 'HP-V150W',
    parentTitle: 'HP v150w USB 2.0 Sliding Pen Drive',
    optionName: 'Capacity',
    description:
      'Capless sliding-collar HP v150w USB 2.0 flash drive with sleek matte housing and key-ring lanyard loop for everyday document, photo, and media backup.',
    items: [
      { sku: 'HP-V150W-32GB', label: '32GB' },
      { sku: 'HP-V150W-128GB', label: '128GB' },
    ],
  },
  {
    seedScope: ['append-hp-sandisk-lexar'],
    parentSku: 'HP-V222W',
    parentTitle: 'HP v222w Mini Metal USB 2.0 Pen Drive',
    optionName: 'Capacity',
    description:
      'Ultracompact low-profile HP v222w polished metal USB 2.0 flash drive designed for laptops, car audio systems, and pocketable photo delivery.',
    items: [
      { sku: 'HP-V222W-32GB', label: '32GB' },
      { sku: 'HP-V222W-64GB', label: '64GB' },
    ],
  },
  {
    seedScope: ['append-hp-sandisk-lexar'],
    parentSku: 'HP-V236W',
    parentTitle: 'HP v236w USB 2.0 Metal Pen Drive',
    optionName: 'Capacity',
    description:
      'Compact capless HP v236w metallic USB 2.0 flash drive with integrated key-ring loop and durable brushed steel housing for documents, photos, and client deliverables.',
    items: [
      { sku: 'HP-V236W-32GB', label: '32GB' },
      { sku: 'HP-V236W-64GB', label: '64GB' },
      { sku: 'HP-V236W-128GB', label: '128GB' },
    ],
  },
  {
    seedScope: ['append-hp-sandisk-lexar'],
    parentSku: 'HP-X740W',
    parentTitle: 'HP x740w USB 3.1 Metal Pen Drive',
    optionName: 'Capacity',
    description:
      'High-speed HP x740w USB 3.1 metal flash drive with ergonomic push-pull design for rapid RAW photo and HD video transfers.',
    items: [
      { sku: 'HP-X740W-32GB', label: '32GB' },
      { sku: 'HP-X740W-64GB', label: '64GB' },
    ],
  },
  {
    seedScope: ['append-hp-sandisk-lexar'],
    parentSku: 'HP-X796W',
    parentTitle: 'HP x796w USB 3.2 Gen 1 Metal Push-Pull Pen Drive',
    optionName: 'Capacity',
    description:
      'Durable HP x796w USB 3.2 Gen 1 brushed metal push-pull flash drive engineered for fast laptop/desktop offloading of photography and media projects.',
    items: [
      { sku: 'HP-X796W-64GB', label: '64GB' },
      { sku: 'HP-X796W-128GB', label: '128GB' },
      { sku: 'HP-X796W-256GB', label: '256GB' },
    ],
  },

  // ── 2. SanDisk USB Pen Drives (append-hp-sandisk-lexar-seed.ts: 20 -> 7) ──
  {
    seedScope: ['append-hp-sandisk-lexar'],
    parentSku: 'SANDISK-CRUZER-BLADE',
    parentTitle: 'SanDisk Cruzer Blade USB 2.0 Pen Drive',
    optionName: 'Capacity',
    description:
      'Compact, featherweight SanDisk Cruzer Blade USB 2.0 flash drive for dependable portable storage and sharing of photos, documents, and presentations.',
    items: [
      { sku: 'SANDISK-SDCZ50-032G-I35', label: '32GB' },
      { sku: 'SANDISK-SDCZ50-064G-I35', label: '64GB' },
      { sku: 'SANDISK-SDCZ50-128G-I35', label: '128GB' },
    ],
  },
  {
    seedScope: ['append-hp-sandisk-lexar'],
    parentSku: 'SANDISK-EXTREME-PRO-USB32',
    parentTitle: 'SanDisk Extreme PRO USB 3.2 Solid State Flash Drive',
    optionName: 'Capacity',
    description:
      'SSD-class SanDisk Extreme PRO USB 3.2 Solid State Flash Drive delivering up to 420 MB/s read and 380 MB/s write speeds in a durable aluminum chassis with SanDisk SecureAccess encryption.',
    items: [
      { sku: 'SANDISK-SDCZ880-128G-G46', label: '128GB' },
      { sku: 'SANDISK-SDCZ880-256G-G46', label: '256GB' },
      { sku: 'SANDISK-SDCZ880-512G', label: '512GB' },
    ],
  },
  {
    seedScope: ['append-hp-sandisk-lexar'],
    parentSku: 'SANDISK-ULTRA-DUAL-DRIVE-GO',
    parentTitle: 'SanDisk Ultra Dual Drive Go USB Type-C & Type-A Pen Drive',
    optionName: 'Capacity',
    description:
      '2-in-1 swivel SanDisk Ultra Dual Drive Go with reversible USB Type-C and standard USB Type-A connectors (USB 3.2 Gen 1 up to 400 MB/s) for seamless phone, tablet, and workstation transfers.',
    items: [
      { sku: 'SANDISK-SDDDC3-064G-I46', label: '64GB' },
      { sku: 'SANDISK-SDDDC3-128G-I46PD', label: '128GB' },
      { sku: 'SANDISK-SDDDC3-256G-I46NPD', label: '256GB' },
      { sku: 'SANDISK-SDDDC3-512G-I46GPD', label: '512GB' },
    ],
  },
  {
    seedScope: ['append-hp-sandisk-lexar'],
    parentSku: 'SANDISK-ULTRA-DUAL-DRIVE-LUXE',
    parentTitle: 'SanDisk Ultra Dual Drive Luxe All-Metal USB Type-C & Type-A Pen Drive',
    optionName: 'Capacity',
    description:
      'Premium all-metal 2-in-1 swivel SanDisk Ultra Dual Drive Luxe featuring USB Type-C and USB Type-A connectors at up to 400 MB/s USB 3.2 Gen 1 read performance.',
    items: [
      { sku: 'SANDISK-SDDDC4-064G', label: '64GB' },
      { sku: 'SANDISK-SDDDC4-128G', label: '128GB' },
      { sku: 'SANDISK-SDDDC4-256G', label: '256GB' },
      { sku: 'SANDISK-SDDDC4-512G', label: '512GB' },
    ],
  },
  {
    seedScope: ['append-hp-sandisk-lexar'],
    parentSku: 'SANDISK-ULTRA-DUAL-DRIVE-M30',
    parentTitle: 'SanDisk Ultra Dual Drive m3.0 USB 3.0 & Micro-USB Pen Drive',
    optionName: 'Capacity',
    description:
      'Dual-interface SanDisk Ultra Dual Drive m3.0 equipped with Micro-USB OTG and standard USB 3.0 Type-A connectors at up to 150 MB/s transfer speed.',
    items: [
      { sku: 'SANDISK-SDDD3-032G-I35', label: '32GB' },
      { sku: 'SANDISK-SDDD3-064G-I35', label: '64GB' },
      { sku: 'SANDISK-SDDD3-128G-I35', label: '128GB' },
    ],
  },
  {
    seedScope: ['append-hp-sandisk-lexar'],
    parentSku: 'SANDISK-ULTRA-FIT',
    parentTitle: 'SanDisk Ultra Fit USB 3.2 Gen 1 Low-Profile Flash Drive',
    optionName: 'Capacity',
    description:
      'Plug-and-stay ultra-low-profile SanDisk Ultra Fit USB 3.2 Gen 1 flash drive delivering up to 400 MB/s read speed for notebooks, consoles, and compact camera monitors.',
    items: [
      { sku: 'SANDISK-SDCZ430-064G-I35', label: '64GB' },
      { sku: 'SANDISK-SDCZ430-128G-I35', label: '128GB' },
    ],
  },
  {
    seedScope: ['append-hp-sandisk-lexar'],
    parentSku: 'SANDISK-ULTRA-FLAIR',
    parentTitle: 'SanDisk Ultra Flair USB 3.0 Metal Pen Drive',
    optionName: 'Capacity',
    description:
      'Sleek brushed metal SanDisk Ultra Flair USB 3.0 flash drive reaching up to 150 MB/s read speed with SanDisk SecureAccess password protection.',
    items: [
      { sku: 'SANDISK-SDCZ73-032G-I35', label: '32GB' },
      { sku: 'SANDISK-SDCZ73-064G-I35', label: '64GB' },
      { sku: 'SANDISK-SDCZ73-128G-I35', label: '128GB' },
      { sku: 'SANDISK-SDCZ73-256G-I35', label: '256GB' },
      { sku: 'SANDISK-SDCZ73-512G-I35', label: '512GB' },
    ],
  },

  // ── 3. SanDisk SDXC Memory Cards (append-hp-sandisk-lexar-seed.ts: 16 -> 5) ──
  {
    seedScope: ['append-hp-sandisk-lexar'],
    parentSku: 'SANDISK-EXTREME-SDXC-UHS1',
    parentTitle: 'SanDisk Extreme SDXC UHS-I V30 Camera Memory Card',
    optionName: 'Capacity',
    description:
      'Standard full-size SanDisk Extreme UHS-I V30 / U3 SDXC camera card engineered for 4K UHD video recording and continuous burst photography.',
    items: [
      { sku: 'SANDISK-SDSDXVA-064G-GNCIN', label: '64GB' },
      { sku: 'SANDISK-SDSDXVA-128G-GNCIN', label: '128GB' },
    ],
  },
  {
    seedScope: ['append-hp-sandisk-lexar'],
    parentSku: 'SANDISK-EXTREME-PRO-SDXC-UHS1',
    parentTitle: 'SanDisk Extreme PRO SDXC UHS-I V30 Camera Memory Card',
    optionName: 'Capacity',
    description:
      'Flagship UHS-I V30 / U3 SanDisk Extreme PRO full-size SDXC card featuring QuickFlow read speeds up to 200 MB/s (up to 250 MB/s on 2TB) for 4K UHD video and RAW burst shooting.',
    items: [
      { sku: 'SANDISK-SDSDXXD-064G-GN4IN', label: '64GB' },
      { sku: 'SANDISK-SDSDXXD-128G-GN4IN', label: '128GB' },
      { sku: 'SANDISK-SDSDXXD-256G-GN4IN', label: '256GB' },
      { sku: 'SANDISK-SDSDXXD-512G-GN4IN', label: '512GB' },
      { sku: 'SANDISK-SDSDXXD-2T00-GN4IN', label: '2TB' },
    ],
  },
  {
    seedScope: ['append-hp-sandisk-lexar'],
    parentSku: 'SANDISK-EXTREME-PRO-SDXC-UHS2-V60',
    parentTitle: 'SanDisk Extreme PRO SDXC UHS-II V60 Camera Memory Card (280 MB/s)',
    optionName: 'Capacity',
    description:
      'High-speed UHS-II V60 SanDisk Extreme PRO SDXC camera card delivering up to 280 MB/s read speeds for cinema-grade 6K video capture and fast RAW buffer clearing.',
    items: [
      { sku: 'SANDISK-SDSDXEP-064G-GN4IN', label: '64GB' },
      { sku: 'SANDISK-SDSDXEP-128G-GN4IN', label: '128GB' },
      { sku: 'SANDISK-SDSDXEP-256G-GN4IN', label: '256GB' },
      { sku: 'SANDISK-SDSDXEP-1T00-GN4IN', label: '1TB' },
    ],
  },
  {
    seedScope: ['append-hp-sandisk-lexar'],
    parentSku: 'SANDISK-EXTREME-PRO-SDXC-UHS2-V90',
    parentTitle: 'SanDisk Extreme PRO SDXC UHS-II V90 Camera Memory Card (300 MB/s)',
    optionName: 'Capacity',
    description:
      'Top-tier cinema SanDisk Extreme PRO UHS-II V90 SDXC memory card sustaining up to 300 MB/s read and 260 MB/s write for 8K RAW and high-bitrate 4K/120p cinema workflows.',
    items: [
      { sku: 'SANDISK-SDSDXDK-064G-GN4IN', label: '64GB' },
      { sku: 'SANDISK-SDSDXDK-128G-GN4IN', label: '128GB' },
      { sku: 'SANDISK-SDSDXDK-256G-GN4IN', label: '256GB' },
    ],
  },
  {
    seedScope: ['append-hp-sandisk-lexar'],
    parentSku: 'SANDISK-ULTRA-SDXC-UHS1',
    parentTitle: 'SanDisk Ultra SDXC UHS-I Camera Memory Card (120 MB/s)',
    optionName: 'Capacity',
    description:
      'Dependable everyday full-size SanDisk Ultra UHS-I SDXC camera card reaching up to 120 MB/s read speeds for point-and-shoot cameras and entry DSLRs.',
    items: [
      { sku: 'SANDISK-SDSDUN4-064G-GN6IN', label: '64GB' },
      { sku: 'SANDISK-SDSDUN4-128G-GN6IN', label: '128GB' },
    ],
  },

  // ── 4. Lexar SDXC Memory Cards (append-hp-sandisk-lexar-seed.ts: 24 -> 8) ──
  {
    seedScope: ['append-hp-sandisk-lexar'],
    parentSku: 'LEXAR-ARMOR-GOLD-V60',
    parentTitle: 'Lexar ARMOR GOLD UHS-II V60 Stainless Steel SDXC Memory Card',
    optionName: 'Capacity',
    description:
      'Rugged 316 stainless steel IP68 waterproof and 5m drop-proof Lexar ARMOR GOLD UHS-II V60 SDXC card delivering 280 MB/s read and 210 MB/s write performance.',
    items: [
      { sku: 'LEXAR-ARMOR-GOLD-128GB', label: '128GB' },
      { sku: 'LEXAR-ARMOR-GOLD-256GB', label: '256GB' },
    ],
  },
  {
    seedScope: ['append-hp-sandisk-lexar'],
    parentSku: 'LEXAR-1066X-SILVER-UHS1',
    parentTitle: 'Lexar Professional 1066x UHS-I V30 SDXC SILVER Series Card',
    optionName: 'Capacity',
    description:
      'Lexar Professional 1066x SILVER Series UHS-I V30 / U3 SDXC camera card providing up to 160 MB/s read speed for Full HD and 4K UHD capture.',
    items: [
      { sku: 'LEXAR-LSD1066064G', label: '64GB' },
      { sku: 'LEXAR-LSD1066128G', label: '128GB' },
      { sku: 'LEXAR-LSD1066256G-BNNNG', label: '256GB' },
    ],
  },
  {
    seedScope: ['append-hp-sandisk-lexar'],
    parentSku: 'LEXAR-1667X-SILVER-UHS2',
    parentTitle: 'Lexar Professional 1667x UHS-II V60 SDXC SILVER Series Card',
    optionName: 'Capacity',
    description:
      'Lexar Professional 1667x SILVER Series UHS-II V60 SDXC memory card with up to 250 MB/s read performance for high-speed mirrorless and 4K video workflows.',
    items: [
      { sku: 'LEXAR-LSD64GCBNA1667', label: '64GB' },
      { sku: 'LEXAR-LSD128CBNA1667', label: '128GB' },
      { sku: 'LEXAR-1667X-SILVER-256GB', label: '256GB' },
    ],
  },
  {
    seedScope: ['append-hp-sandisk-lexar'],
    parentSku: 'LEXAR-1800X-GOLD-UHS2',
    parentTitle: 'Lexar Professional 1800x UHS-II V60 SDXC GOLD Series Card',
    optionName: 'Capacity',
    description:
      'Pro-grade Lexar Professional 1800x GOLD Series UHS-II V60 SDXC card reaching up to 280 MB/s read and 210 MB/s write for rapid burst shooting and 4K cinema.',
    items: [
      { sku: 'LEXAR-LSD1800064G', label: '64GB' },
      { sku: 'LEXAR-LSD1800128G', label: '128GB' },
      { sku: 'LEXAR-LSD1800256G', label: '256GB' },
    ],
  },
  {
    seedScope: ['append-hp-sandisk-lexar'],
    parentSku: 'LEXAR-2000X-GOLD-UHS2',
    parentTitle: 'Lexar Professional 2000x UHS-II V90 SDXC GOLD Series Card (300 MB/s)',
    optionName: 'Capacity',
    description:
      'Flagship Lexar Professional 2000x GOLD Series UHS-II V90 SDXC card delivering 300 MB/s read and 260 MB/s write for cinema-quality 8K RAW and 4K 120fps cameras.',
    items: [
      { sku: 'LEXAR-2000X-GOLD-64GB', label: '64GB' },
      { sku: 'LEXAR-LSD128GCBNA2000', label: '128GB' },
      { sku: 'LEXAR-LSD256GCBNA2000', label: '256GB' },
    ],
  },
  {
    seedScope: ['append-hp-sandisk-lexar'],
    parentSku: 'LEXAR-800X-PRO-UHS1',
    parentTitle: 'Lexar Professional 800x PRO UHS-I V30 SDXC Card (150 MB/s)',
    optionName: 'Capacity',
    description:
      'Reliable Lexar Professional 800x PRO UHS-I V30 / U3 SDXC camera memory card reaching 150 MB/s read throughput for Full HD and 4K UHD shooters.',
    items: [
      { sku: 'LEXAR-800X-PRO-64GB', label: '64GB' },
      { sku: 'LEXAR-800X-PRO-128GB', label: '128GB' },
      { sku: 'LEXAR-800X-PRO-256GB', label: '256GB' },
    ],
  },
  {
    seedScope: ['append-hp-sandisk-lexar'],
    parentSku: 'LEXAR-SILVER-PLUS-UHS1',
    parentTitle: 'Lexar Professional SILVER PLUS UHS-I V30 SDXC Card',
    optionName: 'Capacity',
    description:
      'Next-gen Lexar Professional SILVER PLUS UHS-I V30 SDXC memory card reaching up to 205 MB/s read and 150 MB/s write for hybrid photography and 4K video.',
    items: [
      { sku: 'LEXAR-LSDSIPL064G-BNNNG', label: '64GB' },
      { sku: 'LEXAR-LSDSIPL128G', label: '128GB' },
      { sku: 'LEXAR-LSDSIPL256G-BNNNG', label: '256GB' },
      { sku: 'LEXAR-LSDSIPL001T-BNNNG', label: '1TB' },
    ],
  },
  {
    seedScope: ['append-hp-sandisk-lexar'],
    parentSku: 'LEXAR-SILVER-PRO-UHS2',
    parentTitle: 'Lexar Professional SILVER PRO UHS-II V60 SDXC Card',
    optionName: 'Capacity',
    description:
      'High-speed Lexar Professional SILVER PRO UHS-II V60 SDXC memory card reaching up to 280 MB/s read and 160 MB/s write for demanding mirrorless and cinema bodies.',
    items: [
      { sku: 'LEXAR-LSDSIPR064G-BNNNG', label: '64GB' },
      { sku: 'LEXAR-LSDSIPR128G', label: '128GB' },
      { sku: 'LEXAR-LSDSIPR256G-BNNNG', label: '256GB' },
    ],
  },

  // ── 5. Sony Memory Cards (seed.ts: 9 -> 3) ──
  {
    seedScope: ['seed'],
    parentSku: 'SONY-CEA-G-TOUGH',
    parentTitle: 'Sony CEA-G CFexpress Type A TOUGH Memory Card',
    optionName: 'Capacity',
    description:
      'Sony CEA-G Series CFexpress Type A TOUGH Memory Card featuring up to 800 MB/s read and 700 MB/s write speeds with VPG400 certification for Sony Alpha and Cinema Line cameras.',
    items: [
      { sku: 'SONY-CEA-G240T', label: '240GB' },
      { sku: 'SONY-CEA-G480T', label: '480GB' },
      { sku: 'SONY-CEA-G960T', label: '960GB' },
      { sku: 'SONY-CEA-G1920T', label: '1920GB' },
    ],
  },
  {
    seedScope: ['seed'],
    parentSku: 'SONY-SF-E-SDXC',
    parentTitle: 'Sony SF-E Series UHS-II SDXC Memory Card',
    optionName: 'Capacity',
    description:
      'Sony SF-E Series UHS-II V60 SDXC Memory Card offering up to 270 MB/s read and 120 MB/s write speeds for rapid photo bursts and 4K recording.',
    items: [
      { sku: 'SONY-SF-E64', label: '64GB' },
      { sku: 'SONY-SF-E128', label: '128GB' },
    ],
  },
  {
    seedScope: ['seed'],
    parentSku: 'SONY-SF-G-TOUGH-SDXC',
    parentTitle: 'Sony SF-G TOUGH Series UHS-II SDXC Memory Card',
    optionName: 'Capacity',
    description:
      'Ribless, switchless ultra-durable Sony SF-G TOUGH UHS-II V90 SDXC Memory Card (300 MB/s read, 299 MB/s write, IP68) for extreme field shoots.',
    items: [
      { sku: 'SONY-SF-G64T', label: '64GB' },
      { sku: 'SONY-SF-G128T', label: '128GB' },
      { sku: 'SONY-SF-G256T', label: '256GB' },
    ],
  },

  // ── 6. NiSi Circular Filters (seed.ts & append-brands-seed.ts: 8 -> 4) ──
  {
    seedScope: ['seed', 'append-brands'],
    parentSku: 'NISI-BLACK-MIST-14',
    parentTitle: 'NiSi Circular Black Mist 1/4 Filter',
    optionName: 'Filter Size',
    description:
      'Cinematic NiSi 1/4 Black Mist diffusion filter softening harsh highlights, preserving shadow detail, and lending filmic bloom for portrait and cinema lenses.',
    items: [
      { sku: 'NISI-BLACK-MIST-14-77MM', label: '77mm' },
      { sku: 'NISI-BLACK-MIST-14-82MM', label: '82mm' },
    ],
  },
  {
    seedScope: ['seed', 'append-brands'],
    parentSku: 'NISI-HUC-UV',
    parentTitle: 'NiSi HUC Pro Nano IR Ultra-Slim UV Filter',
    optionName: 'Filter Size',
    description:
      'Ultra-thin multi-coated optical glass NiSi HUC Pro Nano IR UV filter blocking UV haze below 395nm while protecting front lens elements.',
    items: [
      { sku: 'NISI-HUC-UV-77MM', label: '77mm' },
      { sku: 'NISI-HUC-UV-82MM', label: '82mm' },
    ],
  },
  {
    seedScope: ['seed', 'append-brands'],
    parentSku: 'NISI-TC-CPL',
    parentTitle: 'NiSi True Color Circular Polarizer (CPL) Filter',
    optionName: 'Filter Size',
    description:
      'Zero-color-cast NiSi True Color CPL filter eliminating non-metallic glare and enriching sky and foliage saturation with Pro Nano waterproof coating.',
    items: [
      { sku: 'NISI-TC-CPL-77MM', label: '77mm' },
      { sku: 'NISI-TC-CPL-82MM', label: '82mm' },
    ],
  },
  {
    seedScope: ['seed', 'append-brands'],
    parentSku: 'NISI-VND-TC-1-5',
    parentTitle: 'NiSi True Color ND-VARIO Pro Nano 1-5 Stops Variable ND Filter',
    optionName: 'Filter Size',
    description:
      'Stepless 1-to-5 stop True Color variable neutral density filter engineered to prevent X-pattern artifacts and maintain neutral cinema color fidelity.',
    items: [
      { sku: 'NISI-VND-TC-1-5-77MM', label: '77mm' },
      { sku: 'NISI-VND-TC-1-5-82MM', label: '82mm' },
    ],
  },

  // ── 7. Multi-Mount Third-Party Lenses (seed.ts & append-brands-seed.ts: 8 -> 4) ──
  {
    seedScope: ['seed', 'append-brands'],
    parentSku: 'SIGMA-18-50-F28-DCDN',
    parentTitle: 'Sigma 18-50mm f/2.8 DC DN Contemporary Lens',
    optionName: 'Mount',
    description:
      'Compact, lightweight 290g constant f/2.8 APS-C standard zoom lens (27-75mm full-frame equivalent) available in Sony E-Mount and Fujifilm X-Mount.',
    items: [
      { sku: 'SIGMA-18-50-F28-DCDN-E', label: 'Sony E-Mount' },
      { sku: 'SIGMA-18-50-F28-DCDN-X', label: 'Fujifilm X-Mount' },
    ],
  },
  {
    seedScope: ['seed', 'append-brands'],
    parentSku: 'SIGMA-24-70-F28-DGDN-II',
    parentTitle: 'Sigma 24-70mm f/2.8 DG DN II Art Lens',
    optionName: 'Mount',
    description:
      'Next-generation Sigma 24-70mm f/2.8 DG DN II Art flagship full-frame standard zoom with HLA high-response linear actuator autofocus and manual aperture ring (Sony E-Mount & L-Mount).',
    items: [
      { sku: 'SIGMA-24-70-F28-DGDN-II-E', label: 'Sony E-Mount' },
      { sku: 'SIGMA-24-70-F28-DGDN-II-L', label: 'L-Mount' },
    ],
  },
  {
    seedScope: ['seed', 'append-brands'],
    parentSku: 'TAMRON-28-75-F28-G2',
    parentTitle: 'Tamron 28-75mm f/2.8 Di III VXD G2 Lens',
    optionName: 'Mount',
    description:
      'Lightweight second-generation Tamron 28-75mm f/2.8 Di III VXD G2 full-frame standard zoom featuring rapid VXD linear motor AF (Sony E-Mount & Nikon Z-Mount).',
    items: [
      { sku: 'TAMRON-28-75-F28-G2-E', label: 'Sony E-Mount' },
      { sku: 'TAMRON-28-75-F28-G2-Z', label: 'Nikon Z-Mount' },
    ],
  },
  {
    seedScope: ['seed', 'append-brands'],
    parentSku: 'TTARTISAN-AF-27-F28',
    parentTitle: 'TTArtisan AF 27mm f/2.8 Pancake Lens',
    optionName: 'Mount',
    description:
      'Ultracompact STM autofocus 27mm f/2.8 APS-C pancake prime with clicked aperture ring, available for Sony E-Mount (Black) and Fujifilm X-Mount (Titanium).',
    items: [
      { sku: 'TTARTISAN-AF-27-F28-E', label: 'Sony E-Mount (Black)' },
      { sku: 'TTARTISAN-AF-27-F28-X', label: 'Fujifilm X-Mount (Titanium)' },
    ],
  },

  // ── 8. Canon Mirrorless Cameras Body vs Kits (seed.ts: 16 -> 7) ──
  {
    seedScope: ['seed'],
    parentSku: 'CANON-EOS-R10',
    parentTitle: 'Canon EOS R10 APS-C Mirrorless Camera',
    optionName: 'Configuration',
    items: [
      { sku: 'CANON-EOS-R10-BODY', label: 'Body Only' },
      { sku: 'CANON-EOS-R10-1845', label: 'with RF-S18-45mm f/4.5-6.3 IS STM' },
      { sku: 'CANON-EOS-R10-18150', label: 'with RF-S18-150mm f/3.5-6.3 IS STM' },
    ],
  },
  {
    seedScope: ['seed'],
    parentSku: 'CANON-EOS-R50',
    parentTitle: 'Canon EOS R50 APS-C Mirrorless Camera',
    optionName: 'Configuration',
    items: [
      { sku: 'CANON-EOS-R50-1845', label: 'with RF-S18-45mm f/4.5-6.3 IS STM' },
      { sku: 'CANON-EOS-R50-DUAL', label: 'Dual-Lens Kit (RF-S18-45mm + RF-S55-210mm)' },
    ],
  },
  {
    seedScope: ['seed'],
    parentSku: 'CANON-EOS-R7',
    parentTitle: 'Canon EOS R7 APS-C Mirrorless Camera',
    optionName: 'Configuration',
    items: [
      { sku: 'CANON-EOS-R7-BODY', label: 'Body Only' },
      { sku: 'CANON-EOS-R7-18150', label: 'with RF-S18-150mm f/3.5-6.3 IS STM' },
    ],
  },
  {
    seedScope: ['seed'],
    parentSku: 'CANON-EOS-R5',
    parentTitle: 'Canon EOS R5 Full-Frame Mirrorless Camera',
    optionName: 'Configuration',
    items: [
      { sku: 'CANON-EOS-R5-BODY', label: 'Body Only' },
      { sku: 'CANON-EOS-R5-24105L', label: 'with RF24-105mm f/4L IS USM Kit' },
    ],
  },
  {
    seedScope: ['seed'],
    parentSku: 'CANON-EOS-R5M2',
    parentTitle: 'Canon EOS R5 Mark II Full-Frame Mirrorless Camera',
    optionName: 'Configuration',
    items: [
      { sku: 'CANON-EOS-R5M2-BODY', label: 'Body Only' },
      { sku: 'CANON-EOS-R5M2-24105L', label: 'with RF24-105mm f/4L IS USM Kit' },
    ],
  },
  {
    seedScope: ['seed'],
    parentSku: 'CANON-EOS-R6M2',
    parentTitle: 'Canon EOS R6 Mark II Full-Frame Mirrorless Camera',
    optionName: 'Configuration',
    items: [
      { sku: 'CANON-EOS-R6M2-BODY', label: 'Body Only' },
      { sku: 'CANON-EOS-R6M2-24105STM', label: 'with RF24-105mm f/4-7.1 IS STM Kit' },
      { sku: 'CANON-EOS-R6M2-24105L', label: 'with RF24-105mm f/4L IS USM Kit' },
    ],
  },
  {
    seedScope: ['seed'],
    parentSku: 'CANON-EOS-R8',
    parentTitle: 'Canon EOS R8 Full-Frame Mirrorless Camera',
    optionName: 'Configuration',
    items: [
      { sku: 'CANON-EOS-R8-BODY', label: 'Body Only' },
      { sku: 'CANON-EOS-R8-2450', label: 'with RF24-50mm f/4.5-6.3 IS STM Kit' },
    ],
  },

  // ── 9. Sony Cameras Body vs Kits (seed.ts: 30 -> 13) ──
  {
    seedScope: ['seed'],
    parentSku: 'SONY-ALPHA-6100',
    parentTitle: 'Sony Alpha 6100 APS-C Mirrorless Camera',
    optionName: 'Configuration',
    items: [
      { sku: 'SONY-ILCE-6100', label: 'Body Only' },
      { sku: 'SONY-ILCE-6100K', label: 'with 16-50mm II Power Zoom Lens' },
      { sku: 'SONY-ILCE-6100X', label: 'Dual Lens Kit (16-50mm II + 55-210mm)' },
    ],
  },
  {
    seedScope: ['seed'],
    parentSku: 'SONY-ALPHA-6400',
    parentTitle: 'Sony Alpha 6400 APS-C Mirrorless Camera',
    optionName: 'Configuration',
    items: [
      { sku: 'SONY-ILCE-6400', label: 'Body Only' },
      { sku: 'SONY-ILCE-6400K', label: 'with 16-50mm II Power Zoom Lens' },
      { sku: 'SONY-ILCE-6400M', label: 'with 18-135mm Lens' },
    ],
  },
  {
    seedScope: ['seed'],
    parentSku: 'SONY-ALPHA-6700',
    parentTitle: 'Sony Alpha 6700 APS-C Mirrorless Camera',
    optionName: 'Configuration',
    items: [
      { sku: 'SONY-ILCE-6700', label: 'Body Only' },
      { sku: 'SONY-ILCE-6700K', label: 'with 16-50mm Power Zoom Lens' },
      { sku: 'SONY-ILCE-6700M', label: 'with 18-135mm Zoom Lens' },
    ],
  },
  {
    seedScope: ['seed'],
    parentSku: 'SONY-ZV-E10-SERIES',
    parentTitle: 'Sony ZV-E10 APS-C Mirrorless Vlog Camera',
    optionName: 'Configuration',
    items: [
      { sku: 'SONY-ZV-E10', label: 'Body Only' },
      { sku: 'SONY-ZV-E10K', label: 'with 16-50mm Lens' },
    ],
  },
  {
    seedScope: ['seed'],
    parentSku: 'SONY-ZV-E10M2-SERIES',
    parentTitle: 'Sony ZV-E10 II APS-C Mirrorless Vlog Camera',
    optionName: 'Configuration',
    items: [
      { sku: 'SONY-ZV-E10M2', label: 'Body Only' },
      { sku: 'SONY-ZV-E10M2K', label: 'with 16-50mm II Power Zoom Lens' },
    ],
  },
  {
    seedScope: ['seed'],
    parentSku: 'SONY-FX2-CINEMA',
    parentTitle: 'Sony Cinema Line FX2 Full-Frame Camera',
    optionName: 'Configuration',
    items: [
      { sku: 'SONY-ILME-FX2B', label: 'Body Only (ILME-FX2B)' },
      { sku: 'SONY-ILME-FX2', label: 'with XLR Handle (ILME-FX2)' },
    ],
  },
  {
    seedScope: ['seed'],
    parentSku: 'SONY-FX30-CINEMA',
    parentTitle: 'Sony Cinema Line FX30 Super 35 Camera',
    optionName: 'Configuration',
    items: [
      { sku: 'SONY-ILME-FX30B', label: 'Body Only (ILME-FX30B)' },
      { sku: 'SONY-ILME-FX30', label: 'with XLR Handle (ILME-FX30)' },
    ],
  },
  {
    seedScope: ['seed'],
    parentSku: 'SONY-ALPHA-7M3',
    parentTitle: 'Sony Alpha 7 III Full-Frame Mirrorless Camera',
    optionName: 'Configuration',
    items: [
      { sku: 'SONY-ILCE-7M3', label: 'Body Only' },
      { sku: 'SONY-ILCE-7M3M', label: 'with FE 28-70mm OSS II Lens' },
    ],
  },
  {
    seedScope: ['seed'],
    parentSku: 'SONY-ALPHA-7M4',
    parentTitle: 'Sony Alpha 7 IV Full-Frame Mirrorless Camera',
    optionName: 'Configuration',
    items: [
      { sku: 'SONY-ILCE-7M4', label: 'Body Only' },
      { sku: 'SONY-ILCE-7M4M', label: 'with FE 28-70mm OSS II Lens' },
    ],
  },
  {
    seedScope: ['seed'],
    parentSku: 'SONY-ALPHA-7M5',
    parentTitle: 'Sony Alpha 7 V Full-Frame Mirrorless Camera',
    optionName: 'Configuration',
    items: [
      { sku: 'SONY-ILCE-7M5', label: 'Body Only' },
      { sku: 'SONY-ILCE-7M5M', label: 'with 28-70mm II Zoom Lens' },
    ],
  },
  {
    seedScope: ['seed'],
    parentSku: 'SONY-ALPHA-7C',
    parentTitle: 'Sony Alpha 7C Compact Full-Frame Mirrorless Camera',
    optionName: 'Configuration',
    items: [
      { sku: 'SONY-ILCE-7C', label: 'Body Only' },
      { sku: 'SONY-ILCE-7CL', label: 'with 28-60mm Zoom Lens' },
    ],
  },
  {
    seedScope: ['seed'],
    parentSku: 'SONY-ALPHA-7CM2',
    parentTitle: 'Sony Alpha 7C II Compact Full-Frame Mirrorless Camera',
    optionName: 'Configuration',
    items: [
      { sku: 'SONY-ILCE-7CM2', label: 'Body Only' },
      { sku: 'SONY-ILCE-7CM2L', label: 'with 28-60mm Zoom Lens' },
    ],
  },
  {
    seedScope: ['seed'],
    parentSku: 'SONY-ZV-E1-SERIES',
    parentTitle: 'Sony ZV-E1 Full-Frame Vlog Camera',
    optionName: 'Configuration',
    items: [
      { sku: 'SONY-ZV-E1', label: 'Body Only' },
      { sku: 'SONY-ZV-E1L', label: 'with 28-60mm Zoom Lens' },
    ],
  },

  // ── 10. DJI & Røde Combos / Bundles (seed.ts & append-welborn-djimic-rode-seed.ts: 31 -> 15) ──
  {
    seedScope: ['seed'],
    parentSku: 'DJI-OSMO-POCKET-3-SERIES',
    parentTitle: 'DJI Osmo Pocket 3 Gimbal Camera',
    optionName: 'Combo',
    items: [
      { sku: 'DJI-OSMO-POCKET-3', label: 'Standard' },
      { sku: 'DJI-OSMO-POCKET-3-CREATOR', label: 'Creator Combo' },
    ],
  },
  {
    seedScope: ['seed'],
    parentSku: 'DJI-POCKET-4-SERIES',
    parentTitle: 'DJI Osmo Pocket 4 Gimbal Camera',
    optionName: 'Combo',
    items: [
      { sku: 'DJI-POCKET-4-STD', label: 'Standard Combo' },
      { sku: 'DJI-POCKET-4-CREATOR', label: 'Creator Combo' },
    ],
  },
  {
    seedScope: ['seed'],
    parentSku: 'DJI-POCKET-4P-SERIES',
    parentTitle: 'DJI Osmo Pocket 4P Flagship Dual-Camera Pocket Gimbal',
    optionName: 'Combo',
    items: [
      { sku: 'DJI-POCKET-4P-STD', label: 'Standard Combo' },
      { sku: 'DJI-POCKET-4P-VLOG', label: 'Vlog Combo' },
    ],
  },
  {
    seedScope: ['seed'],
    parentSku: 'DJI-OSMO-360-SERIES',
    parentTitle: 'DJI Osmo 360 Camera',
    optionName: 'Combo',
    items: [
      { sku: 'DJI-OSMO-360-STD', label: 'Standard Combo' },
      { sku: 'DJI-OSMO-360-ADV', label: 'Adventure Combo' },
    ],
  },
  {
    seedScope: ['seed'],
    parentSku: 'DJI-OSMO-360-2-SERIES',
    parentTitle: 'DJI Osmo 360 II Camera',
    optionName: 'Combo',
    items: [
      { sku: 'DJI-OSMO-360-2-STD', label: 'Standard Combo' },
      { sku: 'DJI-OSMO-360-2-ADV', label: 'Adventure Combo' },
    ],
  },
  {
    seedScope: ['seed'],
    parentSku: 'DJI-ACTION-4-SERIES',
    parentTitle: 'DJI Osmo Action 4 Action Camera',
    optionName: 'Combo',
    items: [
      { sku: 'DJI-ACTION-4-STD', label: 'Standard Combo' },
      { sku: 'DJI-ACTION-4-ADV', label: 'Adventure Combo' },
    ],
  },
  {
    seedScope: ['seed'],
    parentSku: 'DJI-ACTION-5-PRO-SERIES',
    parentTitle: 'DJI Osmo Action 5 Pro Action Camera',
    optionName: 'Combo',
    items: [
      { sku: 'DJI-ACTION-5-PRO-STD', label: 'Standard Combo' },
      { sku: 'DJI-ACTION-5-PRO-ADV', label: 'Adventure Combo' },
    ],
  },
  {
    seedScope: ['seed'],
    parentSku: 'DJI-ACTION-6-SERIES',
    parentTitle: 'DJI Osmo Action 6 Action Camera',
    optionName: 'Combo',
    items: [
      { sku: 'DJI-ACTION-6-STD', label: 'Standard Combo' },
      { sku: 'DJI-ACTION-6-ADV', label: 'Adventure Combo' },
    ],
  },
  {
    seedScope: ['seed'],
    parentSku: 'DJI-OM-8P-SERIES',
    parentTitle: 'DJI Osmo Mobile 8P 3-Axis Smartphone Gimbal',
    optionName: 'Kit',
    items: [
      { sku: 'DJI-OM-8P-STD', label: 'Standard Kit' },
      { sku: 'DJI-OM-8P-ADV', label: 'Advance Tracking Kit' },
      { sku: 'DJI-OM-8P-CREATOR', label: 'Creator Kit' },
    ],
  },
  {
    seedScope: ['seed'],
    parentSku: 'DJI-RS-4-SERIES',
    parentTitle: 'DJI RS 4 3-Axis Commercial Camera Stabilizer',
    optionName: 'Combo',
    items: [
      { sku: 'DJI-RS-4', label: 'Standard' },
      { sku: 'DJI-RS-4-COMBO', label: 'Combo' },
    ],
  },
  {
    seedScope: ['seed'],
    parentSku: 'DJI-RS-4-MINI-SERIES',
    parentTitle: 'DJI RS 4 Mini 3-Axis Camera Stabilizer',
    optionName: 'Combo',
    items: [
      { sku: 'DJI-RS-4-MINI', label: 'Standard' },
      { sku: 'DJI-RS-4-MINI-COMBO', label: 'Combo' },
    ],
  },
  {
    seedScope: ['seed'],
    parentSku: 'DJI-RS-4-PRO-SERIES',
    parentTitle: 'DJI RS 4 Pro Carbon Fiber 3-Axis Cinema Gimbal',
    optionName: 'Combo',
    items: [
      { sku: 'DJI-RS-4-PRO', label: 'Standard' },
      { sku: 'DJI-RS-4-PRO-COMBO', label: 'Combo' },
    ],
  },
  {
    seedScope: ['seed', 'append-welborn-djimic-rode'],
    parentSku: 'DJI-MIC-3-SYSTEM',
    parentTitle: 'DJI Mic 3 Wireless Microphone System',
    optionName: 'Configuration',
    items: [
      { sku: 'DJI-MIC-3-1TX-1RX', label: '1 TX + 1 RX' },
      { sku: 'DJI-MIC-3-COMBO', label: '2 TX + 1 RX + Charging Case' },
    ],
  },
  {
    seedScope: ['seed', 'append-welborn-djimic-rode'],
    parentSku: 'DJI-MIC-MINI-SYSTEM',
    parentTitle: 'DJI Mic Mini Compact Wireless Microphone System',
    optionName: 'Configuration',
    items: [
      { sku: 'DJI-MIC-MINI-1TX-1RX', label: '1 TX + 1 RX' },
      { sku: 'DJI-MIC-MINI-COMBO', label: '2 TX + 1 RX + Charging Case' },
    ],
  },
  {
    seedScope: ['seed', 'append-welborn-djimic-rode'],
    parentSku: 'RODE-WIRELESS-GO-II-SYSTEM',
    parentTitle: 'Røde Wireless GO II Compact Wireless Microphone System',
    optionName: 'Configuration',
    items: [
      { sku: 'RODE-WIRELESS-GO-II-SINGLE', label: 'Single (1 TX + 1 RX)' },
      { sku: 'RODE-WIRELESS-GO-II', label: 'Dual-Channel (2 TX + 1 RX)' },
    ],
  },
];

export interface ConsolidationResult {
  groupsConsolidated: number;
  groupsAlreadyConsolidated: number;
  childrenMerged: number;
}

export async function consolidateSplitVariants(
  db: DB,
  scope?: 'seed' | 'append-brands' | 'append-welborn-djimic-rode' | 'append-hp-sandisk-lexar',
): Promise<ConsolidationResult> {
  const groups = scope
    ? VARIANT_MERGE_GROUPS.filter((g) => g.seedScope.includes(scope))
    : VARIANT_MERGE_GROUPS;

  let groupsConsolidated = 0;
  let groupsAlreadyConsolidated = 0;
  let childrenMerged = 0;

  for (const group of groups) {
    const childSkus = group.items.map((i) => i.sku);
    const matchingProducts = await db
      .select()
      .from(products)
      .where(inArray(products.sku, [group.parentSku, ...childSkus]));

    if (matchingProducts.length === 0) continue;

    const existingParent = matchingProducts.find((p) => p.sku === group.parentSku);
    const strayChildren = matchingProducts.filter((p) => p.sku !== group.parentSku);

    if (existingParent && strayChildren.length === 0) {
      groupsAlreadyConsolidated++;
      continue;
    }

    await db.transaction(async (tx) => {
      // Reload inside tx for strict consistency
      const rows = await tx
        .select()
        .from(products)
        .where(inArray(products.sku, [group.parentSku, ...childSkus]));

      const bySku = new Map(rows.map((r) => [r.sku, r]));
      const parentCandidate =
        bySku.get(group.parentSku) ??
        group.items.map((i) => bySku.get(i.sku)).find((r) => Boolean(r));
      if (!parentCandidate) return;

      const siblings = rows.filter((r) => r.id !== parentCandidate.id);

      // Collect existing variant rows for every child SKU so FK references to variant.id stay untouched
      const existingVars = await tx
        .select()
        .from(productVariants)
        .where(inArray(productVariants.sku, childSkus));
      const varBySku = new Map(existingVars.map((v) => [v.sku, v]));

      // Compute lowest effective price, total stock, tags, flags
      const sourceEntries = group.items.map((item) => {
        const prod = bySku.get(item.sku);
        const variant = varBySku.get(item.sku);
        const price = variant?.price ?? prod?.price ?? parentCandidate.price;
        const salePrice = variant?.salePrice ?? prod?.salePrice ?? null;
        const stockQuantity = variant?.stockQuantity ?? prod?.stock ?? 10;
        const barcode = variant?.barcode ?? prod?.barcode ?? parentCandidate.barcode;
        const prodMainImg = prod?.images?.[0] ?? null;
        const parentMainImg = parentCandidate.images?.[0] ?? null;
        const image =
          variant?.image ?? (prodMainImg && prodMainImg !== parentMainImg ? prodMainImg : null);
        return { item, prod, variant, price, salePrice, stockQuantity, barcode, image };
      });

      const lowest = [...sourceEntries].sort(
        (a, b) => Number(a.salePrice ?? a.price) - Number(b.salePrice ?? b.price),
      )[0];
      const totalStock = sourceEntries.reduce((acc, s) => acc + s.stockQuantity, 0);

      const mergedTags = Array.from(
        new Set([
          ...rows.flatMap((r) => r.tags ?? []),
          ...group.items.map((i) => normKey(i.label)),
          slugify(group.parentSku),
        ]),
      );

      const baseAttrs = (parentCandidate.attributes ?? []).filter(
        (a) => a.name !== 'SKU' && a.name !== group.optionName && a.name !== 'Capacity',
      );
      baseAttrs.push({ name: 'SKU', value: group.parentSku });
      baseAttrs.push({
        name: `Available ${group.optionName}s`,
        value: group.items.map((i) => i.label).join(' / '),
      });

      const mergedImages = Array.from(
        new Set(rows.flatMap((r) => r.images ?? [])),
      ).slice(0, 4);

      const [updatedParent] = await tx
        .update(products)
        .set({
          title: group.parentTitle,
          slug: slugify(`${group.parentTitle}-${group.parentSku}`),
          sku: group.parentSku,
          productType: 'variable',
          price: lowest.price,
          salePrice: lowest.salePrice,
          stock: totalStock,
          description: group.description ?? parentCandidate.description,
          images: mergedImages.length > 0 ? mergedImages : parentCandidate.images,
          tags: mergedTags,
          attributes: baseAttrs,
          isFeatured: rows.some((r) => r.isFeatured),
          isNewArrival: rows.some((r) => r.isNewArrival),
          isBestSeller: rows.some((r) => r.isBestSeller),
        })
        .where(eq(products.id, parentCandidate.id))
        .returning();

      // Upsert option on parent
      const optNormKey = normKey(group.optionName);
      let [optionRow] = await tx
        .select()
        .from(productOptions)
        .where(
          and(
            eq(productOptions.productId, updatedParent.id),
            eq(productOptions.normalizedKey, optNormKey),
          ),
        )
        .limit(1);

      if (!optionRow) {
        [optionRow] = await tx
          .insert(productOptions)
          .values({
            productId: updatedParent.id,
            name: group.optionName,
            normalizedKey: optNormKey,
            displayOrder: 0,
          })
          .returning();
      }

      // Ensure each option value & variant row is attached to updatedParent
      for (let idx = 0; idx < sourceEntries.length; idx++) {
        const entry = sourceEntries[idx];
        const valNorm = normKey(entry.item.label);

        let [valRow] = await tx
          .select()
          .from(productOptionValues)
          .where(
            and(
              eq(productOptionValues.optionId, optionRow.id),
              eq(productOptionValues.normalizedValue, valNorm),
            ),
          )
          .limit(1);

        if (!valRow) {
          [valRow] = await tx
            .insert(productOptionValues)
            .values({
              optionId: optionRow.id,
              label: entry.item.label,
              normalizedValue: valNorm,
              displayOrder: idx,
            })
            .returning();
        }

        const combKey = `${optNormKey}:${valNorm}`;
        let variantId: string;

        if (entry.variant) {
          const [updatedVar] = await tx
            .update(productVariants)
            .set({
              productId: updatedParent.id,
              optionCombinationKey: combKey,
              isActive: true,
            })
            .where(eq(productVariants.id, entry.variant.id))
            .returning();
          variantId = updatedVar.id;
        } else {
          const priceMinor = Math.round(Number(entry.price) * 100);
          const salePriceMinor = entry.salePrice ? Math.round(Number(entry.salePrice) * 100) : null;
          const [insertedVar] = await tx
            .insert(productVariants)
            .values({
              productId: updatedParent.id,
              sku: entry.item.sku,
              barcode: entry.barcode,
              price: entry.price,
              salePrice: entry.salePrice,
              priceMinor,
              salePriceMinor,
              stockQuantity: entry.stockQuantity,
              lowStockThreshold: 5,
              image: entry.image,
              isActive: true,
              optionCombinationKey: combKey,
            })
            .returning();
          variantId = insertedVar.id;
        }

        await tx
          .insert(variantOptionValues)
          .values({
            variantId,
            optionId: optionRow.id,
            optionValueId: valRow.id,
          })
          .onConflictDoNothing();
      }

      // Safely migrate any order_items / cart_items / reviews / wishlists off duplicate sibling rows and delete siblings
      for (const sibling of siblings) {
        await tx
          .update(orderItems)
          .set({ productId: updatedParent.id })
          .where(eq(orderItems.productId, sibling.id));

        await tx
          .update(cartItems)
          .set({ productId: updatedParent.id })
          .where(eq(cartItems.productId, sibling.id));

        const siblingReviews = await tx
          .select()
          .from(reviews)
          .where(eq(reviews.productId, sibling.id));
        for (const rev of siblingReviews) {
          const [dup] = await tx
            .select({ id: reviews.id })
            .from(reviews)
            .where(and(eq(reviews.productId, updatedParent.id), eq(reviews.userId, rev.userId)))
            .limit(1);
          if (dup) {
            await tx.delete(reviews).where(eq(reviews.id, rev.id));
          } else {
            await tx
              .update(reviews)
              .set({ productId: updatedParent.id })
              .where(eq(reviews.id, rev.id));
          }
        }

        const siblingWishlists = await tx
          .select()
          .from(wishlists)
          .where(eq(wishlists.productId, sibling.id));
        for (const w of siblingWishlists) {
          const [dup] = await tx
            .select({ id: wishlists.id })
            .from(wishlists)
            .where(and(eq(wishlists.productId, updatedParent.id), eq(wishlists.userId, w.userId)))
            .limit(1);
          if (dup) {
            await tx.delete(wishlists).where(eq(wishlists.id, w.id));
          } else {
            await tx
              .update(wishlists)
              .set({ productId: updatedParent.id })
              .where(eq(wishlists.id, w.id));
          }
        }

        await tx.delete(products).where(eq(products.id, sibling.id));
        childrenMerged++;
      }

      // Remove any stray 'default' variant row if all configured child SKUs exist
      await tx
        .delete(productVariants)
        .where(
          and(
            eq(productVariants.productId, updatedParent.id),
            eq(productVariants.optionCombinationKey, 'default'),
            ne(productVariants.sku, group.parentSku),
          ),
        );

      groupsConsolidated++;
    });
  }

  logger.info(
    `🔧 Variant consolidation${scope ? ` (${scope})` : ''}: ${groupsConsolidated} groups consolidated (${childrenMerged} duplicate rows folded), ${groupsAlreadyConsolidated} already consolidated.`,
  );

  return { groupsConsolidated, groupsAlreadyConsolidated, childrenMerged };
}

const isDirectExecution =
  typeof process.argv[1] === 'string' &&
  import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectExecution) {
  (async () => {
    const { db, pool } = await import('./db.js');
    try {
      const argScope = process.argv[2] as
        | 'seed'
        | 'append-brands'
        | 'append-welborn-djimic-rode'
        | 'append-hp-sandisk-lexar'
        | undefined;
      await consolidateSplitVariants(db, argScope);
      await pool.end();
      process.exit(0);
    } catch (error) {
      logger.error('❌ Standalone variant audit consolidator failed:', error);
      await pool.end().catch(() => undefined);
      process.exit(1);
    }
  })();
}
