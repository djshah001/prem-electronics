/**
 * Standalone non-destructive seed script for verified Indian-market additions:
 * 1. Fujifilm Instax Instant Cameras (11 missing standalone models; preserves & skips the 2 existing Instax products)
 * 2. External Hard Drives: Toshiba, Western Digital (WD), Seagate (10 product lines, 30 capacity SKUs)
 * 3. SSDs: SanDisk External & Internal SSDs only (5 product lines, 11 capacity SKUs)
 * 4. Projectors: Zebronics LED Projectors only (40 models, 42 color/SKU variants)
 *
 * Strictly non-destructive:
 * - Zero edits to any existing seed file or package.json
 * - Reuses existing main categories (Cameras, Camera Accessories & Media) & existing Instant & Hybrid Cameras subcategory
 * - Creates minimum necessary subcategories under Camera Accessories & Media:
 *   External Hard Drives, Internal & External SSDs, Projectors
 * - Preserves historical products, categories, users, and orders
 *
 * Run independently from server/:
 *   npx tsx src/infrastructure/database/additional-camera-storage-projector-products.seed.ts
 */
import { and, eq } from 'drizzle-orm';
import logger from '../../core/logger/logger.js';
import { db, pool } from './db.js';
import {
  categories,
  products,
  productOptions,
  productOptionValues,
  productVariants,
  variantOptionValues,
} from './schema/index.js';

const PRESERVED_EXISTING_INSTAX_IDS = new Set([
  'e23f7ddf-8aba-47be-a364-defb46909f85', // Fujifilm Instax Mini 12 Instant Camera (Pastel Blue)
  'e8319945-d3bd-4aad-a58b-1a5f68205b76', // Fujifilm Instax Mini Evo Hybrid Instant Camera
]);

const slugify = (text: string): string =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

const toAttrs = (obj: Record<string, string>): Array<{ name: string; value: string }> =>
  Object.entries(obj).map(([name, value]) => ({ name, value: String(value) }));

interface VariantSeedSpec {
  sku: string;
  price: string;
  salePrice: string | null;
  stockQuantity: number;
  image: string | null;
  optionCombinationKey: string;
  optionValueLabels: Array<{ optionName: string; valueLabel: string }>;
}

interface ProductSeedSpec {
  title: string;
  sku: string;
  brand: string;
  categorySlug: string;
  hsnCode: string;
  productType: 'simple' | 'variable';
  price: string;
  salePrice: string | null;
  stock: number;
  description: string;
  attrs: Record<string, string>;
  tags: string[];
  images: string[];
  options?: Array<{ name: string; values: Array<{ label: string; colorSwatch?: string }> }>;
  variants?: VariantSeedSpec[];
  isFeatured: boolean;
  isNewArrival: boolean;
  isBestSeller: boolean;
}

const RAW_PRODUCTS: ProductSeedSpec[] = [
  {
    "title": "Fujifilm Instax Mini 13 Instant Camera",
    "sku": "FUJI-INSTAX-MINI-13",
    "brand": "Fujifilm",
    "categorySlug": "instant-cameras",
    "hsnCode": "90064000",
    "productType": "variable",
    "price": "10999",
    "salePrice": "7499",
    "stock": 60,
    "description": "Fujifilm Instax Mini 13 Instant Camera. Analog Instant Camera with Close-up Mode using Fujifilm Instax Mini Instant Film (86 x 54 mm). Official Indian-market Fujifilm Instax camera with selectable color variants.",
    "attrs": {
      "Brand": "Fujifilm Instax",
      "Series": "Analog Instant Camera with Close-up Mode",
      "Film Format": "Fujifilm Instax Mini Instant Film (86 x 54 mm)",
      "Lens": "2 components, 2 elements, f = 60mm, 1:12.7",
      "Flash": "Constant firing automatic flash (0.3m - 2.2m)",
      "Battery": "2x AA Alkaline Batteries (LR6)",
      "Warranty": "1 Year Fujifilm India Official Warranty"
    },
    "tags": [
      "fujifilm",
      "instax",
      "instant-camera",
      "instax-mini-13"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0374/7024/0899/files/Artboard_4_0773f561-d875-459b-9b74-e74337193781.jpg?v=1793604204",
      "https://cdn.shopify.com/s/files/1/0374/7024/0899/files/Frame2087330573.webp?v=1784876335",
      "https://cdn.shopify.com/s/files/1/0374/7024/0899/files/207.webp?v=1784876335",
      "https://cdn.shopify.com/s/files/1/0374/7024/0899/files/209.webp?v=1784876335"
    ],
    "options": [
      {
        "name": "Color",
        "values": [
          {
            "label": "Frost Blue",
            "colorSwatch": "#9BBCE0"
          },
          {
            "label": "Lagoon Green",
            "colorSwatch": "#5B8C6E"
          },
          {
            "label": "Candy Pink",
            "colorSwatch": "#E89EB8"
          },
          {
            "label": "Dreamy Purple",
            "colorSwatch": "#A992D1"
          },
          {
            "label": "Clay White",
            "colorSwatch": "#EAE6DF"
          }
        ]
      }
    ],
    "variants": [
      {
        "sku": "FUJI-INSTAX-MINI-13-FROST-BLUE",
        "price": "10999",
        "salePrice": "7499",
        "stockQuantity": 12,
        "image": "https://cdn.shopify.com/s/files/1/0374/7024/0899/files/Frame2087330568_1.webp?v=1784876335",
        "optionCombinationKey": "color:frost-blue",
        "optionValueLabels": [
          {
            "optionName": "Color",
            "valueLabel": "Frost Blue"
          }
        ]
      },
      {
        "sku": "FUJI-INSTAX-MINI-13-LAGOON-GREEN",
        "price": "10999",
        "salePrice": "7499",
        "stockQuantity": 12,
        "image": "https://cdn.shopify.com/s/files/1/0374/7024/0899/files/Frame2087330570.webp?v=1784876335",
        "optionCombinationKey": "color:lagoon-green",
        "optionValueLabels": [
          {
            "optionName": "Color",
            "valueLabel": "Lagoon Green"
          }
        ]
      },
      {
        "sku": "FUJI-INSTAX-MINI-13-CANDY-PINK",
        "price": "10999",
        "salePrice": "7499",
        "stockQuantity": 12,
        "image": "https://cdn.shopify.com/s/files/1/0374/7024/0899/files/Frame2087330568_1.webp?v=1784876335",
        "optionCombinationKey": "color:candy-pink",
        "optionValueLabels": [
          {
            "optionName": "Color",
            "valueLabel": "Candy Pink"
          }
        ]
      },
      {
        "sku": "FUJI-INSTAX-MINI-13-DREAMY-PURPL",
        "price": "10999",
        "salePrice": "7499",
        "stockQuantity": 12,
        "image": "https://cdn.shopify.com/s/files/1/0374/7024/0899/files/Frame2087330575.webp?v=1784876335",
        "optionCombinationKey": "color:dreamy-purple",
        "optionValueLabels": [
          {
            "optionName": "Color",
            "valueLabel": "Dreamy Purple"
          }
        ]
      },
      {
        "sku": "FUJI-INSTAX-MINI-13-CLAY-WHITE",
        "price": "10999",
        "salePrice": "7499",
        "stockQuantity": 12,
        "image": "https://cdn.shopify.com/s/files/1/0374/7024/0899/files/Frame2087330574.webp?v=1784876335",
        "optionCombinationKey": "color:clay-white",
        "optionValueLabels": [
          {
            "optionName": "Color",
            "valueLabel": "Clay White"
          }
        ]
      }
    ],
    "isFeatured": true,
    "isNewArrival": true,
    "isBestSeller": true
  },
  {
    "title": "Fujifilm Instax Mini EVO 2 Premium Edition Hybrid Instant Camera",
    "sku": "FUJI-INSTAX-MINI-EVO-2-PREMIUM-EDITION",
    "brand": "Fujifilm",
    "categorySlug": "instant-cameras",
    "hsnCode": "90064000",
    "productType": "simple",
    "price": "37999",
    "salePrice": "30999",
    "stock": 15,
    "description": "Fujifilm Instax Mini EVO 2 Premium Edition Hybrid Instant Camera. Hybrid Digital/Instant Camera with 10x10 Lens & Film Effects using Fujifilm Instax Mini Instant Film (86 x 54 mm). Official Indian-market Fujifilm Instax camera (Black).",
    "attrs": {
      "Brand": "Fujifilm Instax",
      "Series": "Hybrid Digital/Instant Camera with 10x10 Lens & Film Effects",
      "Film Format": "Fujifilm Instax Mini Instant Film (86 x 54 mm)",
      "Lens": "f = 28mm (35mm equiv.), f/2.0 Auto Focus CMOS",
      "Flash": "Built-in Auto / Forced / Suppressed Flash",
      "Battery": "Built-in Lithium-ion Rechargeable (USB Type-C)",
      "Warranty": "1 Year Fujifilm India Official Warranty"
    },
    "tags": [
      "fujifilm",
      "instax",
      "instant-camera",
      "instax-mini-evo-2-premium-edition"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0374/7024/0899/files/evo2thumbnailcover.jpg?v=1796113386",
      "https://cdn.shopify.com/s/files/1/0374/7024/0899/files/evo2thumbnailcamera_print.jpg?v=1796113386",
      "https://cdn.shopify.com/s/files/1/0374/7024/0899/files/evo2thumbnail2-in-1HybridCameraandPrinter.jpg?v=1796113387",
      "https://cdn.shopify.com/s/files/1/0374/7024/0899/files/evo2thumbnail4.5-inchLCDTouchscreen.jpg?v=1796113386"
    ],
    "isFeatured": true,
    "isNewArrival": true,
    "isBestSeller": false
  },
  {
    "title": "Fujifilm Instax Mini Evo Cinema Hybrid Instant Camera",
    "sku": "FUJI-MINI-EVO-CINEMA",
    "brand": "Fujifilm",
    "categorySlug": "instant-cameras",
    "hsnCode": "90064000",
    "productType": "simple",
    "price": "47999",
    "salePrice": "34999",
    "stock": 15,
    "description": "Fujifilm Instax Mini Evo Cinema Hybrid Instant Camera. Hybrid Instant & Video Camera with Eras Dial & QR Movie Print using Fujifilm Instax Mini Instant Film (86 x 54 mm). Official Indian-market Fujifilm Instax camera (Black).",
    "attrs": {
      "Brand": "Fujifilm Instax",
      "Series": "Hybrid Instant & Video Camera with Eras Dial & QR Movie Print",
      "Film Format": "Fujifilm Instax Mini Instant Film (86 x 54 mm)",
      "Lens": "f = 28mm (35mm equiv.), f/2.0 with Digital Zoom",
      "Flash": "Built-in LED / Flash Illumination",
      "Battery": "Built-in Lithium-ion Rechargeable (USB Type-C)",
      "Warranty": "1 Year Fujifilm India Official Warranty"
    },
    "tags": [
      "fujifilm",
      "instax",
      "instant-camera",
      "mini-evo-cinema"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0374/7024/0899/files/Frame1_31.webp?v=1785132814",
      "https://cdn.shopify.com/s/files/1/0374/7024/0899/files/01_1.webp?v=1784871643",
      "https://cdn.shopify.com/s/files/1/0374/7024/0899/files/02.webp?v=1784871643",
      "https://cdn.shopify.com/s/files/1/0374/7024/0899/files/03.webp?v=1784871643"
    ],
    "isFeatured": true,
    "isNewArrival": true,
    "isBestSeller": false
  },
  {
    "title": "Fujifilm Instax WIDE Evo Premium Edition Hybrid Instant Camera",
    "sku": "FUJI-INSTAX-WIDE-EVO",
    "brand": "Fujifilm",
    "categorySlug": "instant-cameras",
    "hsnCode": "90064000",
    "productType": "simple",
    "price": "47999",
    "salePrice": "34999",
    "stock": 15,
    "description": "Fujifilm Instax WIDE Evo Premium Edition Hybrid Instant Camera. Wide-Format Hybrid Instant Camera with 16MP CMOS Sensor using Fujifilm Instax WIDE Instant Film (86 x 108 mm). Official Indian-market Fujifilm Instax camera (Black).",
    "attrs": {
      "Brand": "Fujifilm Instax",
      "Series": "Wide-Format Hybrid Instant Camera with 16MP CMOS Sensor",
      "Film Format": "Fujifilm Instax WIDE Instant Film (86 x 108 mm)",
      "Lens": "16mm f/2.4 Wide Angle / Standard Toggle Lens",
      "Flash": "Built-in Auto / Manual Flash",
      "Battery": "Built-in Lithium-ion Rechargeable (USB Type-C)",
      "Warranty": "1 Year Fujifilm India Official Warranty"
    },
    "tags": [
      "fujifilm",
      "instax",
      "instant-camera",
      "instax-wide-evo"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0374/7024/0899/files/Frame1_30.webp?v=1785132636",
      "https://cdn.shopify.com/s/files/1/0374/7024/0899/files/wide_evo-1.webp?v=1784869815",
      "https://cdn.shopify.com/s/files/1/0374/7024/0899/files/wide_evo-2.webp?v=1784869815",
      "https://cdn.shopify.com/s/files/1/0374/7024/0899/files/wide_evo-3.webp?v=1784869815"
    ],
    "isFeatured": true,
    "isNewArrival": true,
    "isBestSeller": false
  },
  {
    "title": "Fujifilm Instax Mini 99 Analog Instant Camera",
    "sku": "FUJI-MINI-99",
    "brand": "Fujifilm",
    "categorySlug": "instant-cameras",
    "hsnCode": "90064000",
    "productType": "variable",
    "price": "20999",
    "salePrice": "16999",
    "stock": 24,
    "description": "Fujifilm Instax Mini 99 Analog Instant Camera. Flagship Analog Instant Camera with Color Effect Control & Vignette Switch using Fujifilm Instax Mini Instant Film (86 x 54 mm). Official Indian-market Fujifilm Instax camera with selectable color variants.",
    "attrs": {
      "Brand": "Fujifilm Instax",
      "Series": "Flagship Analog Instant Camera with Color Effect Control & Vignette Switch",
      "Film Format": "Fujifilm Instax Mini Instant Film (86 x 54 mm)",
      "Lens": "60mm f/12.7 Zone-Focus Lens (Landscape, Standard, Macro)",
      "Flash": "Auto / Fill-in / Red-eye Reduction / Off Flash",
      "Battery": "NP-70S Rechargeable Lithium-ion Battery",
      "Warranty": "1 Year Fujifilm India Official Warranty"
    },
    "tags": [
      "fujifilm",
      "instax",
      "instant-camera",
      "mini-99"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0374/7024/0899/files/INSTAX_Mini_99-1.webp?v=1784874928",
      "https://cdn.shopify.com/s/files/1/0374/7024/0899/files/INSTAX_Mini_99-2.webp?v=1784874928",
      "https://cdn.shopify.com/s/files/1/0374/7024/0899/files/INSTAX_Mini_99-3.webp?v=1784874928",
      "https://cdn.shopify.com/s/files/1/0374/7024/0899/files/INSTAX_Mini_99-4.webp?v=1784874928"
    ],
    "options": [
      {
        "name": "Color",
        "values": [
          {
            "label": "Black",
            "colorSwatch": "#1C1C1E"
          },
          {
            "label": "Silver",
            "colorSwatch": "#C0C5CE"
          }
        ]
      }
    ],
    "variants": [
      {
        "sku": "FUJI-16823519-BLACK",
        "price": "20999",
        "salePrice": "16999",
        "stockQuantity": 12,
        "image": "https://cdn.shopify.com/s/files/1/0374/7024/0899/files/INSTAX_Mini_99-1.webp?v=1784874928",
        "optionCombinationKey": "color:black",
        "optionValueLabels": [
          {
            "optionName": "Color",
            "valueLabel": "Black"
          }
        ]
      },
      {
        "sku": "FUJI-MINI-99-SILVER",
        "price": "20999",
        "salePrice": "16999",
        "stockQuantity": 12,
        "image": "https://cdn.shopify.com/s/files/1/0374/7024/0899/files/1_2_1.png?v=1788237188",
        "optionCombinationKey": "color:silver",
        "optionValueLabels": [
          {
            "optionName": "Color",
            "valueLabel": "Silver"
          }
        ]
      }
    ],
    "isFeatured": true,
    "isNewArrival": false,
    "isBestSeller": false
  },
  {
    "title": "Fujifilm Instax Mini LiPlay Hybrid Instant Camera",
    "sku": "FUJI-INSTAX-MINI-LIPLAY",
    "brand": "Fujifilm",
    "categorySlug": "instant-cameras",
    "hsnCode": "90064000",
    "productType": "variable",
    "price": "18999",
    "salePrice": "15499",
    "stock": 36,
    "description": "Fujifilm Instax Mini LiPlay Hybrid Instant Camera. Compact Hybrid Instant Camera with Voice-to-QR Sound Recording using Fujifilm Instax Mini Instant Film (86 x 54 mm). Official Indian-market Fujifilm Instax camera with selectable color variants.",
    "attrs": {
      "Brand": "Fujifilm Instax",
      "Series": "Compact Hybrid Instant Camera with Voice-to-QR Sound Recording",
      "Film Format": "Fujifilm Instax Mini Instant Film (86 x 54 mm)",
      "Lens": "28mm f/2.0 1/5-inch CMOS Digital Sensor",
      "Flash": "Auto / Forced / Suppressed Flash",
      "Battery": "Built-in Rechargeable Lithium-ion (USB Type-C)",
      "Warranty": "1 Year Fujifilm India Official Warranty"
    },
    "tags": [
      "fujifilm",
      "instax",
      "instant-camera",
      "instax-mini-liplay"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0374/7024/0899/files/MiniLiPlaybrown-1.webp?v=1784891069",
      "https://cdn.shopify.com/s/files/1/0374/7024/0899/files/MiniLiPlaybrown-2.webp?v=1784891069",
      "https://cdn.shopify.com/s/files/1/0374/7024/0899/files/MiniLiPlaybrown-3.webp?v=1784891069",
      "https://cdn.shopify.com/s/files/1/0374/7024/0899/files/MiniLiPlaybrown-4.webp?v=1784891069"
    ],
    "options": [
      {
        "name": "Color",
        "values": [
          {
            "label": "Deep Bronze",
            "colorSwatch": "#7A543E"
          },
          {
            "label": "Matcha Green",
            "colorSwatch": "#5B8C6E"
          },
          {
            "label": "Misty White",
            "colorSwatch": "#EAE6DF"
          }
        ]
      }
    ],
    "variants": [
      {
        "sku": "FUJI-16631899-DEEP-BRONZE",
        "price": "18999",
        "salePrice": "15499",
        "stockQuantity": 12,
        "image": "https://cdn.shopify.com/s/files/1/0374/7024/0899/files/MiniLiPlaybrown-1.webp?v=1784891069",
        "optionCombinationKey": "color:deep-bronze",
        "optionValueLabels": [
          {
            "optionName": "Color",
            "valueLabel": "Deep Bronze"
          }
        ]
      },
      {
        "sku": "FUJI-16631904-MATCHA-GREEN",
        "price": "18999",
        "salePrice": "15499",
        "stockQuantity": 12,
        "image": "https://cdn.shopify.com/s/files/1/0374/7024/0899/files/MiniLiPlaygreen-1.webp?v=1784891069",
        "optionCombinationKey": "color:matcha-green",
        "optionValueLabels": [
          {
            "optionName": "Color",
            "valueLabel": "Matcha Green"
          }
        ]
      },
      {
        "sku": "FUJI-16631887-MISTY-WHITE",
        "price": "18999",
        "salePrice": "15499",
        "stockQuantity": 12,
        "image": "https://cdn.shopify.com/s/files/1/0374/7024/0899/files/MiniLiPlaywhite-1.webp?v=1784891069",
        "optionCombinationKey": "color:misty-white",
        "optionValueLabels": [
          {
            "optionName": "Color",
            "valueLabel": "Misty White"
          }
        ]
      }
    ],
    "isFeatured": false,
    "isNewArrival": false,
    "isBestSeller": true
  },
  {
    "title": "Fujifilm Instax LiPlay+ Dual-Camera Hybrid Instant Camera",
    "sku": "FUJI-INSTAX-LIPLAY-PLUS",
    "brand": "Fujifilm",
    "categorySlug": "instant-cameras",
    "hsnCode": "90064000",
    "productType": "variable",
    "price": "26999",
    "salePrice": "19999",
    "stock": 24,
    "description": "Fujifilm Instax LiPlay+ Dual-Camera Hybrid Instant Camera. Dual-Lens Hybrid Instant Camera with Front Selfie Lens & Layered Photo using Fujifilm Instax Mini Instant Film (86 x 54 mm). Official Indian-market Fujifilm Instax camera with selectable color variants.",
    "attrs": {
      "Brand": "Fujifilm Instax",
      "Series": "Dual-Lens Hybrid Instant Camera with Front Selfie Lens & Layered Photo",
      "Film Format": "Fujifilm Instax Mini Instant Film (86 x 54 mm)",
      "Lens": "28mm f/2.0 Main + Front Selfie Camera",
      "Flash": "Built-in Auto / Forced Flash",
      "Battery": "Built-in Rechargeable Lithium-ion (USB Type-C)",
      "Warranty": "1 Year Fujifilm India Official Warranty"
    },
    "tags": [
      "fujifilm",
      "instax",
      "instant-camera",
      "instax-liplay-plus"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0374/7024/0899/files/Instax_Liplay_beige-1.webp?v=1784874533",
      "https://cdn.shopify.com/s/files/1/0374/7024/0899/files/Instax_Liplay_beige-2.webp?v=1784874534",
      "https://cdn.shopify.com/s/files/1/0374/7024/0899/files/Instax_Liplay_beige-3.webp?v=1784874533",
      "https://cdn.shopify.com/s/files/1/0374/7024/0899/files/Instax_Liplay_beige-4.webp?v=1784874533"
    ],
    "options": [
      {
        "name": "Color",
        "values": [
          {
            "label": "Sand Beige",
            "colorSwatch": "#D6C7B2"
          },
          {
            "label": "Midnight Blue",
            "colorSwatch": "#1F3A60"
          }
        ]
      }
    ],
    "variants": [
      {
        "sku": "FUJI-16947999-SAND-BEIGE",
        "price": "26999",
        "salePrice": "19999",
        "stockQuantity": 12,
        "image": "https://cdn.shopify.com/s/files/1/0374/7024/0899/files/Instax_Liplay_beige-1.webp?v=1784874533",
        "optionCombinationKey": "color:sand-beige",
        "optionValueLabels": [
          {
            "optionName": "Color",
            "valueLabel": "Sand Beige"
          }
        ]
      },
      {
        "sku": "FUJI-INSTAX-LIPLAY-PLUS-MIDNIGHT-BLU",
        "price": "26999",
        "salePrice": "19999",
        "stockQuantity": 12,
        "image": "https://cdn.shopify.com/s/files/1/0374/7024/0899/files/Instax_Liplay_blue-1.webp?v=1784874533",
        "optionCombinationKey": "color:midnight-blue",
        "optionValueLabels": [
          {
            "optionName": "Color",
            "valueLabel": "Midnight Blue"
          }
        ]
      }
    ],
    "isFeatured": false,
    "isNewArrival": true,
    "isBestSeller": false
  },
  {
    "title": "Fujifilm Instax Mini 41 Instant Camera",
    "sku": "FUJI-16844434",
    "brand": "Fujifilm",
    "categorySlug": "instant-cameras",
    "hsnCode": "90064000",
    "productType": "simple",
    "price": "13999",
    "salePrice": "10499",
    "stock": 15,
    "description": "Fujifilm Instax Mini 41 Instant Camera. Classic Styled Analog Instant Camera with Parallax Correction using Fujifilm Instax Mini Instant Film (86 x 54 mm). Official Indian-market Fujifilm Instax camera (Black).",
    "attrs": {
      "Brand": "Fujifilm Instax",
      "Series": "Classic Styled Analog Instant Camera with Parallax Correction",
      "Film Format": "Fujifilm Instax Mini Instant Film (86 x 54 mm)",
      "Lens": "60mm f/12.7 Lens with Close-Up Mode (0.3m - 0.5m)",
      "Flash": "Automatic Flash Control (effective 0.3m - 2.2m)",
      "Battery": "2x AA Alkaline Batteries",
      "Warranty": "1 Year Fujifilm India Official Warranty"
    },
    "tags": [
      "fujifilm",
      "instax",
      "instant-camera",
      "instax-mini-41"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0374/7024/0899/files/minilink41-1.webp?v=1784877271",
      "https://cdn.shopify.com/s/files/1/0374/7024/0899/files/minilink41-2.webp?v=1784877272",
      "https://cdn.shopify.com/s/files/1/0374/7024/0899/files/minilink41-3.webp?v=1784877272",
      "https://cdn.shopify.com/s/files/1/0374/7024/0899/files/minilink41-4.webp?v=1784877272"
    ],
    "isFeatured": false,
    "isNewArrival": true,
    "isBestSeller": true
  },
  {
    "title": "Fujifilm Instax Wide 400 Instant Camera",
    "sku": "FUJI-INSTAX-WIDE-400",
    "brand": "Fujifilm",
    "categorySlug": "instant-cameras",
    "hsnCode": "90064000",
    "productType": "variable",
    "price": "18999",
    "salePrice": "14499",
    "stock": 24,
    "description": "Fujifilm Instax Wide 400 Instant Camera. Wide-Format Analog Instant Camera with Analog Self-Timer Lever using Fujifilm Instax WIDE Instant Film (86 x 108 mm). Official Indian-market Fujifilm Instax camera with selectable color variants.",
    "attrs": {
      "Brand": "Fujifilm Instax",
      "Series": "Wide-Format Analog Instant Camera with Analog Self-Timer Lever",
      "Film Format": "Fujifilm Instax WIDE Instant Film (86 x 108 mm)",
      "Lens": "95mm f/14 Lens + Included Close-Up Lens Adapter",
      "Flash": "Built-in Electronic Flash (0.9m - 3.0m)",
      "Battery": "4x AA Alkaline Batteries",
      "Warranty": "1 Year Fujifilm India Official Warranty"
    },
    "tags": [
      "fujifilm",
      "instax",
      "instant-camera",
      "instax-wide-400"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0374/7024/0899/files/Instax_Wide_400-green-1.webp?v=1784873867",
      "https://cdn.shopify.com/s/files/1/0374/7024/0899/files/Instax_Wide_400-green-2.webp?v=1784873868",
      "https://cdn.shopify.com/s/files/1/0374/7024/0899/files/Instax_Wide_400-green-3.webp?v=1784873867",
      "https://cdn.shopify.com/s/files/1/0374/7024/0899/files/Instax_Wide_400-green-4.webp?v=1784873867"
    ],
    "options": [
      {
        "name": "Color",
        "values": [
          {
            "label": "Green",
            "colorSwatch": "#5B8C6E"
          },
          {
            "label": "Jet Black",
            "colorSwatch": "#1C1C1E"
          }
        ]
      }
    ],
    "variants": [
      {
        "sku": "FUJI-16824123-GREEN",
        "price": "18999",
        "salePrice": "14499",
        "stockQuantity": 12,
        "image": "https://cdn.shopify.com/s/files/1/0374/7024/0899/files/Instax_Wide_400-green-1.webp?v=1784873867",
        "optionCombinationKey": "color:green",
        "optionValueLabels": [
          {
            "optionName": "Color",
            "valueLabel": "Green"
          }
        ]
      },
      {
        "sku": "FUJI-INSTAX-WIDE-400-JET-BLACK",
        "price": "18999",
        "salePrice": "14499",
        "stockQuantity": 12,
        "image": "https://cdn.shopify.com/s/files/1/0374/7024/0899/files/Instax_Wide_400-black-1.webp?v=1784873866",
        "optionCombinationKey": "color:jet-black",
        "optionValueLabels": [
          {
            "optionName": "Color",
            "valueLabel": "Jet Black"
          }
        ]
      }
    ],
    "isFeatured": true,
    "isNewArrival": false,
    "isBestSeller": false
  },
  {
    "title": "Fujifilm Instax Pal Compact Digital Camera",
    "sku": "FUJI-INSTAX-PAL",
    "brand": "Fujifilm",
    "categorySlug": "instant-cameras",
    "hsnCode": "85258900",
    "productType": "variable",
    "price": "13999",
    "salePrice": "10999",
    "stock": 36,
    "description": "Fujifilm Instax Pal Compact Digital Camera. Palm-Sized Wide-Angle Digital Instant Camera using App-Connected Instax Mini / Square / Wide Link Printing. Official Indian-market Fujifilm Instax camera with selectable color variants.",
    "attrs": {
      "Brand": "Fujifilm Instax",
      "Series": "Palm-Sized Wide-Angle Digital Instant Camera",
      "Film Format": "App-Connected Instax Mini / Square / Wide Link Printing",
      "Lens": "16.25mm f/2.2 Wide-Angle Lens (35mm equiv.)",
      "Flash": "Built-in LED Flash",
      "Battery": "Built-in Rechargeable Lithium-ion (USB Type-C)",
      "Warranty": "1 Year Fujifilm India Official Warranty"
    },
    "tags": [
      "fujifilm",
      "instax",
      "instant-camera",
      "instax-pal"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0374/7024/0899/files/InstaxPalWhite-1.webp?v=1784875769",
      "https://cdn.shopify.com/s/files/1/0374/7024/0899/files/InstaxPalWhite-2.webp?v=1784875769",
      "https://cdn.shopify.com/s/files/1/0374/7024/0899/files/InstaxPalWhite-3.webp?v=1784875769",
      "https://cdn.shopify.com/s/files/1/0374/7024/0899/files/InstaxPalWhite-4.webp?v=1784875769"
    ],
    "options": [
      {
        "name": "Color",
        "values": [
          {
            "label": "Powder Pink",
            "colorSwatch": "#E89EB8"
          },
          {
            "label": "Gem Black",
            "colorSwatch": "#1C1C1E"
          },
          {
            "label": "Lavender Blue",
            "colorSwatch": "#9BBCE0"
          }
        ]
      }
    ],
    "variants": [
      {
        "sku": "FUJI-16807981-POWDER-PINK",
        "price": "13999",
        "salePrice": "10999",
        "stockQuantity": 12,
        "image": "https://cdn.shopify.com/s/files/1/0374/7024/0899/files/InstaxPalPink-1.webp?v=1784875769",
        "optionCombinationKey": "color:powder-pink",
        "optionValueLabels": [
          {
            "optionName": "Color",
            "valueLabel": "Powder Pink"
          }
        ]
      },
      {
        "sku": "FUJI-16808014-GEM-BLACK",
        "price": "13999",
        "salePrice": "10999",
        "stockQuantity": 12,
        "image": "https://cdn.shopify.com/s/files/1/0374/7024/0899/files/Instax_Pal_black-1.webp?v=1784875932",
        "optionCombinationKey": "color:gem-black",
        "optionValueLabels": [
          {
            "optionName": "Color",
            "valueLabel": "Gem Black"
          }
        ]
      },
      {
        "sku": "FUJI-16807993-LAVENDER-BLU",
        "price": "13999",
        "salePrice": "10999",
        "stockQuantity": 12,
        "image": "https://cdn.shopify.com/s/files/1/0374/7024/0899/files/Instax_Pal_blue-1.webp?v=1784875932",
        "optionCombinationKey": "color:lavender-blue",
        "optionValueLabels": [
          {
            "optionName": "Color",
            "valueLabel": "Lavender Blue"
          }
        ]
      }
    ],
    "isFeatured": false,
    "isNewArrival": false,
    "isBestSeller": false
  },
  {
    "title": "Fujifilm Instax SQ40 Instant Camera",
    "sku": "FUJI-16802802",
    "brand": "Fujifilm",
    "categorySlug": "instant-cameras",
    "hsnCode": "90064000",
    "productType": "simple",
    "price": "16999",
    "salePrice": "12999",
    "stock": 15,
    "description": "Fujifilm Instax SQ40 Instant Camera. Square-Format Classic Analog Instant Camera with Selfie Mode using Fujifilm Instax SQUARE Instant Film (86 x 72 mm). Official Indian-market Fujifilm Instax camera (Black).",
    "attrs": {
      "Brand": "Fujifilm Instax",
      "Series": "Square-Format Classic Analog Instant Camera with Selfie Mode",
      "Film Format": "Fujifilm Instax SQUARE Instant Film (86 x 72 mm)",
      "Lens": "65.75mm f/12.6 Twist Lens with Automatic Exposure",
      "Flash": "Constant Firing Automatic Flash (0.3m - 2.2m)",
      "Battery": "2x CR2 Lithium Batteries",
      "Warranty": "1 Year Fujifilm India Official Warranty"
    },
    "tags": [
      "fujifilm",
      "instax",
      "instant-camera",
      "instax-sq40"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0374/7024/0899/files/Instax_SQ40-8.webp?v=1784874439",
      "https://cdn.shopify.com/s/files/1/0374/7024/0899/files/Instax_SQ40-1.webp?v=1784874324",
      "https://cdn.shopify.com/s/files/1/0374/7024/0899/files/Instax_SQ40-2.webp?v=1784874325",
      "https://cdn.shopify.com/s/files/1/0374/7024/0899/files/Instax_SQ40-3.webp?v=1784874324"
    ],
    "isFeatured": false,
    "isNewArrival": true,
    "isBestSeller": true
  },
  {
    "title": "Toshiba Canvio Basics USB 3.2 Portable External Hard Drive",
    "sku": "TOSHIBA-CANVIO-BASICS",
    "brand": "Toshiba",
    "categorySlug": "external-hard-drives",
    "hsnCode": "84717020",
    "productType": "variable",
    "price": "5499",
    "salePrice": null,
    "stock": 57,
    "description": "Plug-and-play matte black 2.5-inch portable external hard drive powered by USB 3.2 Gen 1 (backwards compatible with USB 2.0) for fast photo, 4K video, and document backup on Windows PCs.",
    "attrs": {
      "Brand": "Toshiba",
      "Series": "Canvio Basics",
      "HDD Type": "Portable External HDD (2.5-inch)",
      "Interface": "USB 3.2 Gen 1 (up to 5 Gbps)",
      "Compatibility": "Windows 11 / 10 (NTFS, reformat for macOS)",
      "Dimensions": "78 x 109 x 14 mm",
      "Warranty": "3 Years Toshiba India Warranty"
    },
    "tags": [
      "toshiba",
      "canvio-basics",
      "external-hdd",
      "portable-hdd"
    ],
    "images": [
      "https://images.unsplash.com/photo-1588508065123-287b28e013da?w=800",
      "https://images.unsplash.com/photo-1628191010210-a59de33e5941?w=800",
      "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800",
      "https://images.unsplash.com/photo-1542038784456-1ea8e935640e?w=800"
    ],
    "options": [
      {
        "name": "Capacity",
        "values": [
          {
            "label": "1TB"
          },
          {
            "label": "2TB"
          },
          {
            "label": "4TB"
          }
        ]
      }
    ],
    "variants": [
      {
        "sku": "HDTB510AK3AA",
        "price": "5499",
        "salePrice": null,
        "stockQuantity": 25,
        "image": null,
        "optionCombinationKey": "capacity:1tb",
        "optionValueLabels": [
          {
            "optionName": "Capacity",
            "valueLabel": "1TB"
          }
        ]
      },
      {
        "sku": "HDTB520AK3AA",
        "price": "7499",
        "salePrice": null,
        "stockQuantity": 20,
        "image": null,
        "optionCombinationKey": "capacity:2tb",
        "optionValueLabels": [
          {
            "optionName": "Capacity",
            "valueLabel": "2TB"
          }
        ]
      },
      {
        "sku": "HDTB540AK3CA",
        "price": "11499",
        "salePrice": null,
        "stockQuantity": 12,
        "image": null,
        "optionCombinationKey": "capacity:4tb",
        "optionValueLabels": [
          {
            "optionName": "Capacity",
            "valueLabel": "4TB"
          }
        ]
      }
    ],
    "isFeatured": true,
    "isNewArrival": false,
    "isBestSeller": true
  },
  {
    "title": "Toshiba Canvio Advance USB 3.2 Portable External Hard Drive",
    "sku": "TOSHIBA-CANVIO-ADVANCE",
    "brand": "Toshiba",
    "categorySlug": "external-hard-drives",
    "hsnCode": "84717020",
    "productType": "variable",
    "price": "5699",
    "salePrice": null,
    "stock": 43,
    "description": "Stylish compact portable external HDD with textured finish, downloadable Toshiba Storage Backup Software, and Storage Security password protection for photographers and creators.",
    "attrs": {
      "Brand": "Toshiba",
      "Series": "Canvio Advance",
      "HDD Type": "Portable External HDD (2.5-inch)",
      "Interface": "USB 3.2 Gen 1 (USB 3.0)",
      "Security": "Password Lock + Auto Backup Software",
      "Warranty": "3 Years Toshiba India Warranty"
    },
    "tags": [
      "toshiba",
      "canvio-advance",
      "external-hdd",
      "backup-drive"
    ],
    "images": [
      "https://images.unsplash.com/photo-1588508065123-287b28e013da?w=800",
      "https://images.unsplash.com/photo-1628191010210-a59de33e5941?w=800",
      "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800",
      "https://images.unsplash.com/photo-1542038784456-1ea8e935640e?w=800"
    ],
    "options": [
      {
        "name": "Capacity",
        "values": [
          {
            "label": "1TB"
          },
          {
            "label": "2TB"
          },
          {
            "label": "4TB"
          }
        ]
      }
    ],
    "variants": [
      {
        "sku": "HDTCA10AK3AA",
        "price": "5699",
        "salePrice": null,
        "stockQuantity": 18,
        "image": null,
        "optionCombinationKey": "capacity:1tb",
        "optionValueLabels": [
          {
            "optionName": "Capacity",
            "valueLabel": "1TB"
          }
        ]
      },
      {
        "sku": "HDTCA20AK3AA",
        "price": "9499",
        "salePrice": null,
        "stockQuantity": 15,
        "image": null,
        "optionCombinationKey": "capacity:2tb",
        "optionValueLabels": [
          {
            "optionName": "Capacity",
            "valueLabel": "2TB"
          }
        ]
      },
      {
        "sku": "HDTCA40AK3CA",
        "price": "11999",
        "salePrice": null,
        "stockQuantity": 10,
        "image": null,
        "optionCombinationKey": "capacity:4tb",
        "optionValueLabels": [
          {
            "optionName": "Capacity",
            "valueLabel": "4TB"
          }
        ]
      }
    ],
    "isFeatured": false,
    "isNewArrival": false,
    "isBestSeller": false
  },
  {
    "title": "Toshiba Canvio Flex USB-C & USB-A Cross-Device Portable External HDD",
    "sku": "TOSHIBA-CANVIO-FLEX",
    "brand": "Toshiba",
    "categorySlug": "external-hard-drives",
    "hsnCode": "84717020",
    "productType": "variable",
    "price": "7499",
    "salePrice": null,
    "stock": 26,
    "description": "Cross-device silver portable external hard drive pre-formatted in exFAT for seamless plug-and-play across Windows, macOS, iPadOS tablets, and smartphones, supplied with both USB-C and USB-A cables.",
    "attrs": {
      "Brand": "Toshiba",
      "Series": "Canvio Flex",
      "HDD Type": "Cross-Device Portable HDD (2.5-inch)",
      "Interface": "USB 3.2 Gen 1 (USB Type-C & USB-A cables included)",
      "Compatibility": "Windows, macOS, iPadOS, Android (exFAT pre-formatted)",
      "Warranty": "3 Years Toshiba India Warranty"
    },
    "tags": [
      "toshiba",
      "canvio-flex",
      "usb-c-hdd",
      "mac-windows-hdd"
    ],
    "images": [
      "https://images.unsplash.com/photo-1588508065123-287b28e013da?w=800",
      "https://images.unsplash.com/photo-1628191010210-a59de33e5941?w=800",
      "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800",
      "https://images.unsplash.com/photo-1542038784456-1ea8e935640e?w=800"
    ],
    "options": [
      {
        "name": "Capacity",
        "values": [
          {
            "label": "1TB"
          },
          {
            "label": "2TB"
          }
        ]
      }
    ],
    "variants": [
      {
        "sku": "HDTX110ASCAA",
        "price": "7499",
        "salePrice": null,
        "stockQuantity": 14,
        "image": null,
        "optionCombinationKey": "capacity:1tb",
        "optionValueLabels": [
          {
            "optionName": "Capacity",
            "valueLabel": "1TB"
          }
        ]
      },
      {
        "sku": "HDTX120ASCAA",
        "price": "9499",
        "salePrice": null,
        "stockQuantity": 12,
        "image": null,
        "optionCombinationKey": "capacity:2tb",
        "optionValueLabels": [
          {
            "optionName": "Capacity",
            "valueLabel": "2TB"
          }
        ]
      }
    ],
    "isFeatured": false,
    "isNewArrival": true,
    "isBestSeller": false
  },
  {
    "title": "WD Elements Portable USB 3.2 External Hard Drive",
    "sku": "WD-ELEMENTS-PORTABLE",
    "brand": "Western Digital",
    "categorySlug": "external-hard-drives",
    "hsnCode": "84717020",
    "productType": "variable",
    "price": "8890",
    "salePrice": "7299",
    "stock": 81,
    "description": "Reliable high-capacity WD Elements 2.5-inch portable external hard drive delivering fast USB 3.2 Gen 1 / USB 3.0 data transfers and durable shock-tolerant enclosure for effortless media storage.",
    "attrs": {
      "Brand": "Western Digital (WD)",
      "Series": "WD Elements Portable",
      "HDD Type": "Portable External HDD (2.5-inch)",
      "Interface": "USB 3.2 Gen 1 / USB 3.0 (up to 5 Gbps)",
      "Compatibility": "Windows 10+ (reformat for Mac)",
      "Warranty": "3 Years WD India Limited Warranty"
    },
    "tags": [
      "wd",
      "western-digital",
      "wd-elements",
      "external-hdd"
    ],
    "images": [
      "https://images.unsplash.com/photo-1588508065123-287b28e013da?w=800",
      "https://images.unsplash.com/photo-1628191010210-a59de33e5941?w=800",
      "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800",
      "https://images.unsplash.com/photo-1542038784456-1ea8e935640e?w=800"
    ],
    "options": [
      {
        "name": "Capacity",
        "values": [
          {
            "label": "1TB"
          },
          {
            "label": "2TB"
          },
          {
            "label": "4TB"
          },
          {
            "label": "5TB"
          }
        ]
      }
    ],
    "variants": [
      {
        "sku": "WDBUZG0010BBK-WESN",
        "price": "8890",
        "salePrice": "7299",
        "stockQuantity": 28,
        "image": null,
        "optionCombinationKey": "capacity:1tb",
        "optionValueLabels": [
          {
            "optionName": "Capacity",
            "valueLabel": "1TB"
          }
        ]
      },
      {
        "sku": "WDBU6Y0020BBK-WESN",
        "price": "10320",
        "salePrice": "8499",
        "stockQuantity": 25,
        "image": null,
        "optionCombinationKey": "capacity:2tb",
        "optionValueLabels": [
          {
            "optionName": "Capacity",
            "valueLabel": "2TB"
          }
        ]
      },
      {
        "sku": "WDBU6Y0040BBK-WESN",
        "price": "18500",
        "salePrice": "16999",
        "stockQuantity": 16,
        "image": null,
        "optionCombinationKey": "capacity:4tb",
        "optionValueLabels": [
          {
            "optionName": "Capacity",
            "valueLabel": "4TB"
          }
        ]
      },
      {
        "sku": "WDBU6Y0050BBK-WESN",
        "price": "21049",
        "salePrice": "18940",
        "stockQuantity": 12,
        "image": null,
        "optionCombinationKey": "capacity:5tb",
        "optionValueLabels": [
          {
            "optionName": "Capacity",
            "valueLabel": "5TB"
          }
        ]
      }
    ],
    "isFeatured": false,
    "isNewArrival": false,
    "isBestSeller": true
  },
  {
    "title": "WD My Passport Portable External Hard Drive (with Password & Backup)",
    "sku": "WD-MY-PASSPORT",
    "brand": "Western Digital",
    "categorySlug": "external-hard-drives",
    "hsnCode": "84717020",
    "productType": "variable",
    "price": "9500",
    "salePrice": "8499",
    "stock": 70,
    "description": "Slim pocket-sized portable hard drive featuring built-in 256-bit AES hardware encryption with password protection, Acronis True Image backup software, and SuperSpeed USB 3.2 Gen 1 connectivity.",
    "attrs": {
      "Brand": "Western Digital (WD)",
      "Series": "WD My Passport",
      "HDD Type": "Portable External HDD (2.5-inch)",
      "Interface": "USB 3.2 Gen 1 / USB 3.0",
      "Security": "256-bit AES Hardware Encryption + Password Protection",
      "Backup": "Scheduled Backup Software Support",
      "Warranty": "3 Years WD India Limited Warranty"
    },
    "tags": [
      "wd",
      "my-passport",
      "encrypted-hdd",
      "external-hdd"
    ],
    "images": [
      "https://images.unsplash.com/photo-1588508065123-287b28e013da?w=800",
      "https://images.unsplash.com/photo-1628191010210-a59de33e5941?w=800",
      "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800",
      "https://images.unsplash.com/photo-1542038784456-1ea8e935640e?w=800"
    ],
    "options": [
      {
        "name": "Capacity",
        "values": [
          {
            "label": "1TB"
          },
          {
            "label": "2TB"
          },
          {
            "label": "4TB"
          },
          {
            "label": "5TB"
          }
        ]
      }
    ],
    "variants": [
      {
        "sku": "WDBYVG0010BBK-WESN",
        "price": "9500",
        "salePrice": "8499",
        "stockQuantity": 24,
        "image": null,
        "optionCombinationKey": "capacity:1tb",
        "optionValueLabels": [
          {
            "optionName": "Capacity",
            "valueLabel": "1TB"
          }
        ]
      },
      {
        "sku": "WDBYVG0020BBK-WESN",
        "price": "11999",
        "salePrice": "10499",
        "stockQuantity": 22,
        "image": null,
        "optionCombinationKey": "capacity:2tb",
        "optionValueLabels": [
          {
            "optionName": "Capacity",
            "valueLabel": "2TB"
          }
        ]
      },
      {
        "sku": "WDBPKJ0040BBK-WESN",
        "price": "17990",
        "salePrice": "15499",
        "stockQuantity": 14,
        "image": null,
        "optionCombinationKey": "capacity:4tb",
        "optionValueLabels": [
          {
            "optionName": "Capacity",
            "valueLabel": "4TB"
          }
        ]
      },
      {
        "sku": "WDBPKJ0050BBK-WESN",
        "price": "21999",
        "salePrice": "19999",
        "stockQuantity": 10,
        "image": null,
        "optionCombinationKey": "capacity:5tb",
        "optionValueLabels": [
          {
            "optionName": "Capacity",
            "valueLabel": "5TB"
          }
        ]
      }
    ],
    "isFeatured": true,
    "isNewArrival": false,
    "isBestSeller": true
  },
  {
    "title": "WD My Book Desktop External Hard Drive (USB 3.0)",
    "sku": "WD-MY-BOOK-DESKTOP",
    "brand": "Western Digital",
    "categorySlug": "external-hard-drives",
    "hsnCode": "84717020",
    "productType": "variable",
    "price": "17380",
    "salePrice": "16360",
    "stock": 18,
    "description": "High-capacity 3.5-inch desktop external storage vault with 256-bit AES hardware encryption, password protection, and AC power adapter built for photo archives and workstation backups.",
    "attrs": {
      "Brand": "Western Digital (WD)",
      "Series": "WD My Book",
      "HDD Type": "Desktop External HDD (3.5-inch, AC Powered)",
      "Interface": "USB 3.0 (compatible with USB 2.0)",
      "Security": "256-bit AES Hardware Encryption + Password Lock",
      "Compatibility": "Windows & macOS",
      "Warranty": "3 Years WD India Warranty"
    },
    "tags": [
      "wd",
      "my-book",
      "desktop-hdd",
      "8tb-hdd",
      "archive"
    ],
    "images": [
      "https://images.unsplash.com/photo-1588508065123-287b28e013da?w=800",
      "https://images.unsplash.com/photo-1628191010210-a59de33e5941?w=800",
      "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800",
      "https://images.unsplash.com/photo-1542038784456-1ea8e935640e?w=800"
    ],
    "options": [
      {
        "name": "Capacity",
        "values": [
          {
            "label": "4TB"
          },
          {
            "label": "8TB"
          }
        ]
      }
    ],
    "variants": [
      {
        "sku": "WDBBGB0040HBK-SESN",
        "price": "17380",
        "salePrice": "16360",
        "stockQuantity": 10,
        "image": null,
        "optionCombinationKey": "capacity:4tb",
        "optionValueLabels": [
          {
            "optionName": "Capacity",
            "valueLabel": "4TB"
          }
        ]
      },
      {
        "sku": "WDBBGB0080HBK-SESN",
        "price": "27740",
        "salePrice": "27380",
        "stockQuantity": 8,
        "image": null,
        "optionCombinationKey": "capacity:8tb",
        "optionValueLabels": [
          {
            "optionName": "Capacity",
            "valueLabel": "8TB"
          }
        ]
      }
    ],
    "isFeatured": false,
    "isNewArrival": false,
    "isBestSeller": false
  },
  {
    "title": "WD_BLACK P10 Game Drive Portable External Hard Drive",
    "sku": "WD-BLACK-P10",
    "brand": "Western Digital",
    "categorySlug": "external-hard-drives",
    "hsnCode": "84717020",
    "productType": "variable",
    "price": "8500",
    "salePrice": "7499",
    "stock": 38,
    "description": "Rugged metal-top portable external HDD engineered for high-capacity game libraries, PC workstations, PlayStation, and Xbox consoles with speeds up to 130 MB/s.",
    "attrs": {
      "Brand": "Western Digital (WD)",
      "Series": "WD_BLACK P10",
      "HDD Type": "Performance Portable External HDD (2.5-inch)",
      "Interface": "USB 3.2 Gen 1 (up to 130 MB/s)",
      "Compatibility": "PC, Mac, PlayStation, Xbox",
      "Warranty": "3 Years WD India Warranty"
    },
    "tags": [
      "wd-black",
      "p10",
      "game-drive",
      "external-hdd"
    ],
    "images": [
      "https://images.unsplash.com/photo-1588508065123-287b28e013da?w=800",
      "https://images.unsplash.com/photo-1628191010210-a59de33e5941?w=800",
      "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800",
      "https://images.unsplash.com/photo-1542038784456-1ea8e935640e?w=800"
    ],
    "options": [
      {
        "name": "Capacity",
        "values": [
          {
            "label": "2TB"
          },
          {
            "label": "4TB"
          },
          {
            "label": "5TB"
          }
        ]
      }
    ],
    "variants": [
      {
        "sku": "WDBA2W0020BBK-WESN",
        "price": "8500",
        "salePrice": "7499",
        "stockQuantity": 16,
        "image": null,
        "optionCombinationKey": "capacity:2tb",
        "optionValueLabels": [
          {
            "optionName": "Capacity",
            "valueLabel": "2TB"
          }
        ]
      },
      {
        "sku": "WDBA3A0040BBK-WESN",
        "price": "14500",
        "salePrice": "11999",
        "stockQuantity": 12,
        "image": null,
        "optionCombinationKey": "capacity:4tb",
        "optionValueLabels": [
          {
            "optionName": "Capacity",
            "valueLabel": "4TB"
          }
        ]
      },
      {
        "sku": "WDBA3A0050BBK-WESN",
        "price": "16000",
        "salePrice": "14999",
        "stockQuantity": 10,
        "image": null,
        "optionCombinationKey": "capacity:5tb",
        "optionValueLabels": [
          {
            "optionName": "Capacity",
            "valueLabel": "5TB"
          }
        ]
      }
    ],
    "isFeatured": false,
    "isNewArrival": true,
    "isBestSeller": false
  },
  {
    "title": "Seagate Expansion Portable External Hard Drive (Rescue Data Recovery)",
    "sku": "SEAGATE-EXPANSION-PORTABLE",
    "brand": "Seagate",
    "categorySlug": "external-hard-drives",
    "hsnCode": "84717020",
    "productType": "variable",
    "price": "9100",
    "salePrice": "6999",
    "stock": 71,
    "description": "Drag-and-drop portable USB 3.0 external hard drive for Windows and Mac with included 3-Year Rescue Data Recovery Services for reliable camera footage and photo storage.",
    "attrs": {
      "Brand": "Seagate",
      "Series": "Expansion Portable",
      "HDD Type": "Portable External HDD (2.5-inch)",
      "Interface": "USB 3.0 / USB 3.2 Gen 1",
      "Services": "3 Years Seagate Rescue Data Recovery Included",
      "Compatibility": "Windows & Mac",
      "Warranty": "3 Years Seagate India Warranty"
    },
    "tags": [
      "seagate",
      "expansion-portable",
      "external-hdd",
      "rescue-recovery"
    ],
    "images": [
      "https://images.unsplash.com/photo-1588508065123-287b28e013da?w=800",
      "https://images.unsplash.com/photo-1628191010210-a59de33e5941?w=800",
      "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800",
      "https://images.unsplash.com/photo-1542038784456-1ea8e935640e?w=800"
    ],
    "options": [
      {
        "name": "Capacity",
        "values": [
          {
            "label": "1TB"
          },
          {
            "label": "2TB"
          },
          {
            "label": "4TB"
          },
          {
            "label": "5TB"
          }
        ]
      }
    ],
    "variants": [
      {
        "sku": "STKM1000400",
        "price": "9100",
        "salePrice": "6999",
        "stockQuantity": 25,
        "image": null,
        "optionCombinationKey": "capacity:1tb",
        "optionValueLabels": [
          {
            "optionName": "Capacity",
            "valueLabel": "1TB"
          }
        ]
      },
      {
        "sku": "STKM2000400",
        "price": "11999",
        "salePrice": "9999",
        "stockQuantity": 22,
        "image": null,
        "optionCombinationKey": "capacity:2tb",
        "optionValueLabels": [
          {
            "optionName": "Capacity",
            "valueLabel": "2TB"
          }
        ]
      },
      {
        "sku": "STKM4000400",
        "price": "17500",
        "salePrice": "16499",
        "stockQuantity": 14,
        "image": null,
        "optionCombinationKey": "capacity:4tb",
        "optionValueLabels": [
          {
            "optionName": "Capacity",
            "valueLabel": "4TB"
          }
        ]
      },
      {
        "sku": "STKM5000400",
        "price": "19300",
        "salePrice": "18499",
        "stockQuantity": 10,
        "image": null,
        "optionCombinationKey": "capacity:5tb",
        "optionValueLabels": [
          {
            "optionName": "Capacity",
            "valueLabel": "5TB"
          }
        ]
      }
    ],
    "isFeatured": false,
    "isNewArrival": false,
    "isBestSeller": true
  },
  {
    "title": "Seagate One Touch Portable External Hard Drive with Password Protection",
    "sku": "SEAGATE-ONE-TOUCH",
    "brand": "Seagate",
    "categorySlug": "external-hard-drives",
    "hsnCode": "84717020",
    "productType": "variable",
    "price": "10100",
    "salePrice": "7999",
    "stock": 59,
    "description": "Textured brushed-metal portable external HDD featuring hardware encryption, password security, customizable Seagate Toolkit backup plans, and 3-Year Rescue Data Recovery.",
    "attrs": {
      "Brand": "Seagate",
      "Series": "One Touch with Password",
      "HDD Type": "Portable External HDD (2.5-inch Metal Finish)",
      "Interface": "USB 3.2 Gen 1 / USB 3.0",
      "Security": "Password Activated Hardware Encryption",
      "Backup": "One-Click & Scheduled Toolkit Backup",
      "Warranty": "3 Years Seagate India Warranty"
    },
    "tags": [
      "seagate",
      "one-touch",
      "metal-hdd",
      "external-hdd"
    ],
    "images": [
      "https://images.unsplash.com/photo-1588508065123-287b28e013da?w=800",
      "https://images.unsplash.com/photo-1628191010210-a59de33e5941?w=800",
      "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800",
      "https://images.unsplash.com/photo-1542038784456-1ea8e935640e?w=800"
    ],
    "options": [
      {
        "name": "Capacity",
        "values": [
          {
            "label": "1TB"
          },
          {
            "label": "2TB"
          },
          {
            "label": "4TB"
          },
          {
            "label": "5TB"
          }
        ]
      }
    ],
    "variants": [
      {
        "sku": "STKY1000400",
        "price": "10100",
        "salePrice": "7999",
        "stockQuantity": 20,
        "image": null,
        "optionCombinationKey": "capacity:1tb",
        "optionValueLabels": [
          {
            "optionName": "Capacity",
            "valueLabel": "1TB"
          }
        ]
      },
      {
        "sku": "STKY2000400",
        "price": "12999",
        "salePrice": "11499",
        "stockQuantity": 18,
        "image": null,
        "optionCombinationKey": "capacity:2tb",
        "optionValueLabels": [
          {
            "optionName": "Capacity",
            "valueLabel": "2TB"
          }
        ]
      },
      {
        "sku": "STKZ4000400",
        "price": "17900",
        "salePrice": "15999",
        "stockQuantity": 12,
        "image": null,
        "optionCombinationKey": "capacity:4tb",
        "optionValueLabels": [
          {
            "optionName": "Capacity",
            "valueLabel": "4TB"
          }
        ]
      },
      {
        "sku": "STKZ5000400",
        "price": "22999",
        "salePrice": "19999",
        "stockQuantity": 9,
        "image": null,
        "optionCombinationKey": "capacity:5tb",
        "optionValueLabels": [
          {
            "optionName": "Capacity",
            "valueLabel": "5TB"
          }
        ]
      }
    ],
    "isFeatured": true,
    "isNewArrival": false,
    "isBestSeller": false
  },
  {
    "title": "Seagate Expansion Desktop 8TB External Hard Drive",
    "sku": "STKP8000400",
    "brand": "Seagate",
    "categorySlug": "external-hard-drives",
    "hsnCode": "84717020",
    "productType": "simple",
    "price": "24000",
    "salePrice": "21999",
    "stock": 8,
    "description": "High-capacity 8TB desktop external hard drive with USB 3.0 plug-and-play simplicity, AC power adapter, and Rescue Data Recovery coverage for bulk video archives.",
    "attrs": {
      "Brand": "Seagate",
      "Series": "Expansion Desktop",
      "HDD Type": "Desktop External HDD (3.5-inch, 8TB)",
      "Interface": "USB 3.0 (Type-A cable + AC adapter included)",
      "Services": "3 Years Seagate Rescue Data Recovery Included",
      "Warranty": "3 Years Seagate India Warranty"
    },
    "tags": [
      "seagate",
      "expansion-desktop",
      "8tb-hdd",
      "desktop-storage"
    ],
    "images": [
      "https://images.unsplash.com/photo-1588508065123-287b28e013da?w=800",
      "https://images.unsplash.com/photo-1628191010210-a59de33e5941?w=800",
      "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800",
      "https://images.unsplash.com/photo-1542038784456-1ea8e935640e?w=800"
    ],
    "isFeatured": false,
    "isNewArrival": false,
    "isBestSeller": false
  },
  {
    "title": "SanDisk Portable SSD (E30, up to 800MB/s, USB-C)",
    "sku": "SANDISK-PORTABLE-SSD-E30",
    "brand": "SanDisk",
    "categorySlug": "ssds",
    "hsnCode": "84717020",
    "productType": "variable",
    "price": "16707",
    "salePrice": "15640",
    "stock": 30,
    "description": "Compact everyday SanDisk Portable SSD (E30) delivering up to 800MB/s read speeds in a pocket-sized rubber-hook design with 2-meter drop protection.",
    "attrs": {
      "Brand": "SanDisk",
      "Series": "SanDisk Portable SSD (E30)",
      "SSD Type": "External Portable SSD",
      "Interface": "USB 3.2 Gen 2 (USB Type-C & USB-A adapter)",
      "Sequential Read": "Up to 800 MB/s",
      "Durability": "Up to 2-meter drop protection",
      "Warranty": "3 Years SanDisk India Warranty"
    },
    "tags": [
      "sandisk",
      "portable-ssd",
      "e30",
      "external-ssd"
    ],
    "images": [
      "https://images.unsplash.com/photo-1588508065123-287b28e013da?w=800",
      "https://images.unsplash.com/photo-1628191010210-a59de33e5941?w=800",
      "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800",
      "https://images.unsplash.com/photo-1542038784456-1ea8e935640e?w=800"
    ],
    "options": [
      {
        "name": "Capacity",
        "values": [
          {
            "label": "1TB"
          },
          {
            "label": "2TB"
          }
        ]
      }
    ],
    "variants": [
      {
        "sku": "SDSSDE30-1T00-G26",
        "price": "16707",
        "salePrice": "15640",
        "stockQuantity": 18,
        "image": null,
        "optionCombinationKey": "capacity:1tb",
        "optionValueLabels": [
          {
            "optionName": "Capacity",
            "valueLabel": "1TB"
          }
        ]
      },
      {
        "sku": "SDSSDE30-2T00-G26",
        "price": "30700",
        "salePrice": null,
        "stockQuantity": 12,
        "image": null,
        "optionCombinationKey": "capacity:2tb",
        "optionValueLabels": [
          {
            "optionName": "Capacity",
            "valueLabel": "2TB"
          }
        ]
      }
    ],
    "isFeatured": false,
    "isNewArrival": false,
    "isBestSeller": false
  },
  {
    "title": "SanDisk Extreme Portable SSD V2 (E61, 1050MB/s, IP65)",
    "sku": "SANDISK-EXTREME-PORTABLE-SSD-V2",
    "brand": "SanDisk",
    "categorySlug": "ssds",
    "hsnCode": "84717020",
    "productType": "variable",
    "price": "8999",
    "salePrice": "7350",
    "stock": 63,
    "description": "Creators flagship rugged external NVMe SSD with up to 1050MB/s read and 1000MB/s write speeds, IP65 water/dust resistance, 3-meter drop protection, and 256-bit AES hardware encryption.",
    "attrs": {
      "Brand": "SanDisk",
      "Series": "Extreme Portable SSD V2 (E61)",
      "SSD Type": "External Portable NVMe SSD",
      "Interface": "USB 3.2 Gen 2 (USB-C & Type-A)",
      "Sequential Read": "Up to 1050 MB/s",
      "Sequential Write": "Up to 1000 MB/s",
      "Durability": "IP65 Water & Dust Resistant + 3m Drop Protection",
      "Security": "256-bit AES Hardware Encryption",
      "Warranty": "5 Years SanDisk India Warranty"
    },
    "tags": [
      "sandisk",
      "extreme-portable-ssd",
      "e61",
      "ip65-ssd",
      "4k-editing"
    ],
    "images": [
      "https://images.unsplash.com/photo-1588508065123-287b28e013da?w=800",
      "https://images.unsplash.com/photo-1628191010210-a59de33e5941?w=800",
      "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800",
      "https://images.unsplash.com/photo-1542038784456-1ea8e935640e?w=800"
    ],
    "options": [
      {
        "name": "Capacity",
        "values": [
          {
            "label": "500GB"
          },
          {
            "label": "1TB"
          },
          {
            "label": "2TB"
          },
          {
            "label": "4TB"
          }
        ]
      }
    ],
    "variants": [
      {
        "sku": "SDSSDE61-500G-G25",
        "price": "8999",
        "salePrice": "7350",
        "stockQuantity": 20,
        "image": null,
        "optionCombinationKey": "capacity:500gb",
        "optionValueLabels": [
          {
            "optionName": "Capacity",
            "valueLabel": "500GB"
          }
        ]
      },
      {
        "sku": "SDSSDE61-1T00-G25",
        "price": "21746",
        "salePrice": "17699",
        "stockQuantity": 22,
        "image": null,
        "optionCombinationKey": "capacity:1tb",
        "optionValueLabels": [
          {
            "optionName": "Capacity",
            "valueLabel": "1TB"
          }
        ]
      },
      {
        "sku": "SDSSDE61-2T00-G25",
        "price": "35000",
        "salePrice": "33760",
        "stockQuantity": 15,
        "image": null,
        "optionCombinationKey": "capacity:2tb",
        "optionValueLabels": [
          {
            "optionName": "Capacity",
            "valueLabel": "2TB"
          }
        ]
      },
      {
        "sku": "SDSSDE61-4T00-G25",
        "price": "77999",
        "salePrice": "63499",
        "stockQuantity": 6,
        "image": null,
        "optionCombinationKey": "capacity:4tb",
        "optionValueLabels": [
          {
            "optionName": "Capacity",
            "valueLabel": "4TB"
          }
        ]
      }
    ],
    "isFeatured": true,
    "isNewArrival": false,
    "isBestSeller": true
  },
  {
    "title": "SanDisk Extreme PRO Portable SSD V2 (E81, 2000MB/s, Forged Aluminum)",
    "sku": "SANDISK-EXTREME-PRO-SSD-V2",
    "brand": "SanDisk",
    "categorySlug": "ssds",
    "hsnCode": "84717020",
    "productType": "variable",
    "price": "27100",
    "salePrice": "21399",
    "stock": 29,
    "description": "Cinema-grade forged aluminum chassis NVMe portable SSD delivering up to 2000MB/s read and write via USB 3.2 Gen 2x2 for direct ProRes/RAW capture, IP65 protection, and hardware encryption.",
    "attrs": {
      "Brand": "SanDisk",
      "Series": "Extreme PRO Portable SSD V2 (E81)",
      "SSD Type": "External Portable Pro NVMe SSD",
      "Interface": "USB 3.2 Gen 2x2 (20 Gbps Type-C)",
      "Sequential Read": "Up to 2000 MB/s",
      "Sequential Write": "Up to 2000 MB/s",
      "Chassis": "Forged Aluminum Heatsink + Silicone Shell (IP65)",
      "Warranty": "5 Years SanDisk India Warranty"
    },
    "tags": [
      "sandisk",
      "extreme-pro-ssd",
      "e81",
      "2000mbs",
      "prores"
    ],
    "images": [
      "https://images.unsplash.com/photo-1588508065123-287b28e013da?w=800",
      "https://images.unsplash.com/photo-1628191010210-a59de33e5941?w=800",
      "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800",
      "https://images.unsplash.com/photo-1542038784456-1ea8e935640e?w=800"
    ],
    "options": [
      {
        "name": "Capacity",
        "values": [
          {
            "label": "1TB"
          },
          {
            "label": "2TB"
          },
          {
            "label": "4TB"
          }
        ]
      }
    ],
    "variants": [
      {
        "sku": "SDSSDE81-1T00-G25",
        "price": "27100",
        "salePrice": "21399",
        "stockQuantity": 14,
        "image": null,
        "optionCombinationKey": "capacity:1tb",
        "optionValueLabels": [
          {
            "optionName": "Capacity",
            "valueLabel": "1TB"
          }
        ]
      },
      {
        "sku": "SDSSDE81-2T00-G25",
        "price": "42999",
        "salePrice": "35499",
        "stockQuantity": 10,
        "image": null,
        "optionCombinationKey": "capacity:2tb",
        "optionValueLabels": [
          {
            "optionName": "Capacity",
            "valueLabel": "2TB"
          }
        ]
      },
      {
        "sku": "SDSSDE81-4T00-G25",
        "price": "65000",
        "salePrice": "54999",
        "stockQuantity": 5,
        "image": null,
        "optionCombinationKey": "capacity:4tb",
        "optionValueLabels": [
          {
            "optionName": "Capacity",
            "valueLabel": "4TB"
          }
        ]
      }
    ],
    "isFeatured": true,
    "isNewArrival": true,
    "isBestSeller": false
  },
  {
    "title": "SanDisk SSD Plus 1TB 2.5\" SATA III Internal SSD",
    "sku": "SDSSDA-1T00-G27",
    "brand": "SanDisk",
    "categorySlug": "ssds",
    "hsnCode": "84717020",
    "productType": "simple",
    "price": "8500",
    "salePrice": "7499",
    "stock": 15,
    "description": "Reliable 2.5-inch 7mm SATA III (6Gb/s) internal solid state drive designed to boost desktop and laptop boot times and editing scratch performance.",
    "attrs": {
      "Brand": "SanDisk",
      "Series": "SSD Plus SATA III",
      "SSD Type": "Internal 2.5\" SATA SSD",
      "FormFactor": "2.5-inch / 7mm",
      "Interface": "SATA III 6 Gb/s",
      "Sequential Read": "Up to 535 MB/s",
      "Warranty": "3 Years SanDisk India Warranty"
    },
    "tags": [
      "sandisk",
      "ssd-plus",
      "internal-ssd",
      "sata-ssd"
    ],
    "images": [
      "https://images.unsplash.com/photo-1588508065123-287b28e013da?w=800",
      "https://images.unsplash.com/photo-1628191010210-a59de33e5941?w=800",
      "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800",
      "https://images.unsplash.com/photo-1542038784456-1ea8e935640e?w=800"
    ],
    "isFeatured": false,
    "isNewArrival": false,
    "isBestSeller": false
  },
  {
    "title": "SanDisk Extreme 1TB M.2 NVMe PCIe Gen 4.0 Internal SSD",
    "sku": "SDSSDX3N-1T00-G26",
    "brand": "SanDisk",
    "categorySlug": "ssds",
    "hsnCode": "84717020",
    "productType": "simple",
    "price": "15999",
    "salePrice": "13999",
    "stock": 12,
    "description": "High-speed PCIe Gen 4.0 x4 M.2 2280 internal NVMe SSD delivering up to 5150MB/s read and 4900MB/s write for 4K/8K video editing workstations and modern laptops.",
    "attrs": {
      "Brand": "SanDisk",
      "Series": "Extreme M.2 NVMe",
      "SSD Type": "Internal M.2 2280 NVMe SSD",
      "FormFactor": "M.2 2280",
      "Interface": "PCIe Gen 4.0 x4 NVMe",
      "Sequential Read": "Up to 5150 MB/s",
      "Sequential Write": "Up to 4900 MB/s",
      "Warranty": "5 Years SanDisk India Warranty"
    },
    "tags": [
      "sandisk",
      "extreme-nvme",
      "m2-ssd",
      "internal-ssd",
      "gen4"
    ],
    "images": [
      "https://images.unsplash.com/photo-1588508065123-287b28e013da?w=800",
      "https://images.unsplash.com/photo-1628191010210-a59de33e5941?w=800",
      "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800",
      "https://images.unsplash.com/photo-1542038784456-1ea8e935640e?w=800"
    ],
    "isFeatured": false,
    "isNewArrival": true,
    "isBestSeller": false
  },
  {
    "title": "Zeb Pixaplay 84 Smart LED Projector",
    "sku": "ZEB-ZEB-PIXAPLAY-84",
    "brand": "Zebronics",
    "categorySlug": "projectors",
    "hsnCode": "85286200",
    "productType": "simple",
    "price": "16999",
    "salePrice": null,
    "stock": 10,
    "description": "Zeb Pixaplay 84 LED projector (1280 x 720p HD, 5000 Lumens). Official Zebronics India model featuring long-life LED lamp, multi-port connectivity, and built-in speaker.",
    "attrs": {
      "Brand": "Zebronics",
      "Screen size": "101.6- 304.8cm",
      "Native Resolution": "1280 x 720p HD",
      "Max. Supported Resolution": "4K",
      "RAM": "1 GB",
      "Core Processor": "Quad Core Processor",
      "Storage (ROM)": "8 GB",
      "Android Version": "14",
      "Wi-Fi Connectivity": "Wi-Fi 6 Dual band Connectivity (2.4GHz & 5GHz)",
      "Bluetooth Version": "v5.4",
      "Lamp Lifespan": "30,000h",
      "Brightness": "5000 Lumens",
      "Contrast Ratio": "1000:1",
      "Projection Distance": "1.15 - 3.4m",
      "Port Interface": "USB x 1,HDMI IN x 1, AUX OUT",
      "Product Dimension (W x D x H)": "14.3 X 11.2 X 18 cm",
      "Net. weight": "554 g",
      "Warranty": "1 Year Zebronics India Official Warranty"
    },
    "tags": [
      "zebronics",
      "projector",
      "led-projector",
      "zeb-pixaplay-84"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/ZEB-PIXAPLAY-84-pic-1.jpg?v=1797852912"
    ],
    "isFeatured": false,
    "isNewArrival": true,
    "isBestSeller": false
  },
  {
    "title": "Zeb Pixaplay 79 Smart LED Projector",
    "sku": "ZEB-ZEB-PIXAPLAY-79",
    "brand": "Zebronics",
    "categorySlug": "projectors",
    "hsnCode": "85286200",
    "productType": "simple",
    "price": "91999",
    "salePrice": null,
    "stock": 10,
    "description": "Zeb Pixaplay 79 LED projector (1920 x 1080p, 26000 Lumens). Official Zebronics India model featuring long-life LED lamp, multi-port connectivity, and built-in speaker.",
    "attrs": {
      "Brand": "Zebronics",
      "Screen size": "104 - 457cm",
      "Native Resolution": "1920 x 1080p",
      "Max. Supported Resolution": "4K",
      "Core Processor": "Quad core Processor",
      "Android TV OS Version": "9",
      "Wi-Fi Connectivity": "Dual Band WiFi (2.4GHz & 5GHz)",
      "Bluetooth Version": "v5.4",
      "Lamp Lifespan": "20000h",
      "Brightness": "26000 Lumens",
      "Dynamic Contrast Ratio": "5000:1",
      "Projection Distance": "1.45 - 6.3 m",
      "Port Interface": "BT v5.4",
      "Product Dimension (W x D x H)": "29 x 25.7 x 11.6 cm",
      "Net Weight": "2.9kg",
      "Warranty": "1 Year Zebronics India Official Warranty"
    },
    "tags": [
      "zebronics",
      "projector",
      "led-projector",
      "zeb-pixaplay-79"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/ZEB-PIXAPLAY-79-pic-1.jpg?v=1797851094"
    ],
    "isFeatured": true,
    "isNewArrival": true,
    "isBestSeller": false
  },
  {
    "title": "Zeb PixaPlay 15 Plus Smart LED Projector",
    "sku": "ZEB-ZEB-PIXAPLAY-15-PLUS",
    "brand": "Zebronics",
    "categorySlug": "projectors",
    "hsnCode": "85286200",
    "productType": "simple",
    "price": "49999",
    "salePrice": null,
    "stock": 10,
    "description": "Zeb PixaPlay 15 Plus LED projector (1920 x 1080 FHD, 13500 Lumens). Official Zebronics India model featuring long-life LED lamp, multi-port connectivity, and built-in speaker.",
    "attrs": {
      "Brand": "Zebronics",
      "Screen size": "99.06 - 457 cm",
      "Native Resolution": "1920 x 1080 FHD",
      "RAM": "1GB",
      "Core Processor": "Quad Core Processor",
      "Bluetooth Version": "v5.4",
      "Wi-Fi Connectivity": "Dual band Connectivity (2.4GHz & 5GHz)",
      "Brightness": "13500 Lumens",
      "Contrast ratio": "1000:1",
      "Projection Distance": "1.2m - 5.2m",
      "Port Interface": "AUX OUT,USB , HDMI(ARC)",
      "Product Dimension (W x D x H)": "26.5 x 17.8 x 20 cm",
      "Net. weight": "2 kg",
      "Warranty": "1 Year Zebronics India Official Warranty"
    },
    "tags": [
      "zebronics",
      "projector",
      "led-projector",
      "zeb-pixaplay-15-plus"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-pixaplay-15-plus-pic-1.jpg?v=1796117475"
    ],
    "isFeatured": false,
    "isNewArrival": false,
    "isBestSeller": false
  },
  {
    "title": "Zeb PixaPlay 87G Smart LED Projector",
    "sku": "ZEB-ZEB-PIXAPLAY-87G",
    "brand": "Zebronics",
    "categorySlug": "projectors",
    "hsnCode": "85286200",
    "productType": "simple",
    "price": "61999",
    "salePrice": null,
    "stock": 10,
    "description": "Zeb PixaPlay 87G LED projector (1920 x 1080p, 9000 Lumens). Official Zebronics India model featuring long-life LED lamp, multi-port connectivity, and built-in speaker.",
    "attrs": {
      "Brand": "Zebronics",
      "Screen size": "101.6 - 381cm",
      "Native Resolution": "1920 x 1080p",
      "Max. Supported Resolution": "FHD 1080p",
      "Core Processor": "Quad core Processor",
      "RAM": "1 GB",
      "Storage (ROM)": "32 GB",
      "Android TV OS Version": "14",
      "Wi-Fi Connectivity": "Dual Band WiFi (2.4GHz & 5GHz)",
      "Bluetooth Version": "v5.3",
      "Lamp Lifespan": "30000h",
      "Brightness": "9000 Lumens",
      "Contrast Ratio": "500 : 1",
      "Projection Distance": "1.1 - 3.3 m",
      "Port Interface": "BT v5.3",
      "Product Dimension (W x D x H)": "20.3 x 18 x 20.5 cm",
      "Net Weight": "1.4kg",
      "Warranty": "1 Year Zebronics India Official Warranty"
    },
    "tags": [
      "zebronics",
      "projector",
      "led-projector",
      "zeb-pixaplay-87g"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay-87G-Pic-1.png?v=1795083693",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay-87G-Pic-2.jpg?v=1795083514",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay-87G-Pic-3.jpg?v=1795083514",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay-87G-Pic-4.jpg?v=1795083514"
    ],
    "isFeatured": true,
    "isNewArrival": true,
    "isBestSeller": false
  },
  {
    "title": "Zeb PixaPlay 63 Plus Smart LED Projector",
    "sku": "ZEB-ZEB-PIXAPLAY-63-PLUS",
    "brand": "Zebronics",
    "categorySlug": "projectors",
    "hsnCode": "85286200",
    "productType": "simple",
    "price": "26999",
    "salePrice": null,
    "stock": 10,
    "description": "Zeb PixaPlay 63 Plus LED projector (1920 x 1080p FHD, 7000 Lumens). Official Zebronics India model featuring long-life LED lamp, multi-port connectivity, and built-in speaker.",
    "attrs": {
      "Brand": "Zebronics",
      "Screen size": "101.6- 304 cm",
      "Native Resolution": "1920 x 1080p FHD",
      "Max. Supported Resolution": "4K",
      "Core Processor": "Quad Core Processor",
      "Android Version": "12",
      "Wi-Fi Connectivity": "WiFi 6 Dual Band Connectivity (2.4GHz & 5GHz)",
      "Bluetooth Version": "v5.4",
      "Lamp Lifespan": "30,000h",
      "Brightness": "7000 Lumens",
      "Contrast Ratio": "500:1",
      "Projection Distance": "1.11m - 3.32 m",
      "Port Interface": "BT v5.4",
      "Product Dimension (W x D x H)": "9.5 x 19 x 24.5 cm",
      "Net. weight": "850 g",
      "Warranty": "1 Year Zebronics India Official Warranty"
    },
    "tags": [
      "zebronics",
      "projector",
      "led-projector",
      "zeb-pixaplay-63-plus"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-pixaplay-63-plus-pic-1_5a6e35b4-e9bf-455e-953e-c97773a0e296.jpg?v=1792748892",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-pixaplay-63-plus-pic-2.jpg?v=1790162141",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-pixaplay-63-plus-pic-3.jpg?v=1790162141",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-pixaplay-63-plus-pic-4.jpg?v=1790162141"
    ],
    "isFeatured": false,
    "isNewArrival": false,
    "isBestSeller": true
  },
  {
    "title": "Zeb Pixaplay 78 Smart LED Projector",
    "sku": "ZEB-ZEB-PIXAPLAY-78",
    "brand": "Zebronics",
    "categorySlug": "projectors",
    "hsnCode": "85286200",
    "productType": "simple",
    "price": "29999",
    "salePrice": null,
    "stock": 10,
    "description": "Zeb Pixaplay 78 LED projector (1920 x 1080p, 7000 Lumens). Official Zebronics India model featuring long-life LED lamp, multi-port connectivity, and built-in speaker.",
    "attrs": {
      "Brand": "Zebronics",
      "Screen size": "117 - 508cm",
      "Native Resolution": "1920 x 1080p",
      "Max. Supported Resolution": "FHD 1080p",
      "Core Processor": "Quad Core Processor",
      "Android Version": "12",
      "Wi-Fi Connectivity": "Dual Band WiFi (2.4GHz & 5GHz)",
      "Bluetooth version": "v5.4",
      "Lamp Lifespan": "30,000h",
      "Brightness": "7000 Lumens",
      "Contrast ratio": "2000:1",
      "Projection Distance": "1.2 - 5.5 m",
      "Port Interface": "BT v5.4",
      "Product Dimension (W x D x H)": "23.3 x 19.4 x 15 cm",
      "Net. weight": "1.2kg",
      "Warranty": "1 Year Zebronics India Official Warranty"
    },
    "tags": [
      "zebronics",
      "projector",
      "led-projector",
      "zeb-pixaplay-78"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay-78-pic1.jpg?v=1788350906",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay-78-pic2.jpg?v=1788350906",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay-78-pic3.jpg?v=1788350907",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay-78-pic4.jpg?v=1788350906"
    ],
    "isFeatured": false,
    "isNewArrival": true,
    "isBestSeller": false
  },
  {
    "title": "Zeb Pixaplay 72 Plus Smart LED Projector",
    "sku": "ZEB-ZEB-PIXAPLAY-72-PLUS",
    "brand": "Zebronics",
    "categorySlug": "projectors",
    "hsnCode": "85286200",
    "productType": "simple",
    "price": "13999",
    "salePrice": null,
    "stock": 10,
    "description": "Zeb Pixaplay 72 Plus LED projector (1280 x 720p HD, 4000 Lumens). Official Zebronics India model featuring long-life LED lamp, multi-port connectivity, and built-in speaker.",
    "attrs": {
      "Brand": "Zebronics",
      "Screen size": "101.6- 304 cm",
      "Native Resolution": "1280 x 720p HD",
      "Max. Supported Resolution": "1080p",
      "Core Processor": "Quad Core Processor",
      "Android Version": "12",
      "Wi-Fi Connectivity": "Wi-Fi 6 - Dual band Connectivity (2.4GHz & 5GHz)",
      "Bluetooth version": "v5.4",
      "Lamp Lifespan": "30,000h",
      "Brightness": "4000 Lumens",
      "Contrast ratio": "500:1",
      "Projection Distance": "1.2- 4m",
      "Port Interface": "USB x 1 , 1 x HDMI (ARC) x 1, AUX OUT",
      "Product Dimension (W x D x H)": "10.2 X 15 X 13 cm",
      "Net. weight": "543g",
      "Warranty": "1 Year Zebronics India Official Warranty"
    },
    "tags": [
      "zebronics",
      "projector",
      "led-projector",
      "zeb-pixaplay-72-plus"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay-72-plus-pic-1.jpg?v=1784869865",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay-72-plus-pic-2.jpg?v=1784869865",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay-72-plus-pic-3.jpg?v=1784869865",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay-72-plus-pic-4.jpg?v=1784869865"
    ],
    "isFeatured": false,
    "isNewArrival": false,
    "isBestSeller": false
  },
  {
    "title": "Zeb PixaPlay 77G Smart LED Projector",
    "sku": "ZEB-ZEB-PIXAPLAY-77G",
    "brand": "Zebronics",
    "categorySlug": "projectors",
    "hsnCode": "85286200",
    "productType": "simple",
    "price": "54999",
    "salePrice": null,
    "stock": 10,
    "description": "Zeb PixaPlay 77G LED projector (1920x1080p, 7500 Lumens). Official Zebronics India model featuring long-life LED lamp, multi-port connectivity, and built-in speaker.",
    "attrs": {
      "Brand": "Zebronics",
      "Screen size": "116-508cm",
      "Native Resolution": "1920x1080p",
      "Max. Supported Resolution": "4K",
      "RAM": "2 GB",
      "Core Processor": "Quad Core Processor",
      "Storage (ROM)": "8 GB",
      "Android Version": "14.0",
      "Wi-Fi Connectivity": "Dual Band Connectivity (2.4GHz & 5GHz)",
      "Bluetooth version": "v5.0",
      "Lamp Lifespan": "30000h",
      "Brightness": "7500 Lumens",
      "Contrast ratio": "5000:1",
      "Projection Distance": "1 - 6m",
      "Port Interface": "BT v5.0",
      "Product Dimension (W x D x H)": "13.8 x 14.3 x 22 cm",
      "Net. weight": "1.5kg",
      "Warranty": "1 Year Zebronics India Official Warranty"
    },
    "tags": [
      "zebronics",
      "projector",
      "led-projector",
      "zeb-pixaplay-77g"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay-77g-pic1_7c296ae0-d17d-4dfd-992a-f334c6ac5e10.jpg?v=1776663689",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-pixaplay-77G-pic-2_7f714f4c-82e8-400b-987b-0d54d392c28f.jpg?v=1776663689",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-pixaplay-77G-pic-3.jpg?v=1776663689",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-pixaplay-77G-pic-4.jpg?v=1776663689"
    ],
    "isFeatured": true,
    "isNewArrival": false,
    "isBestSeller": false
  },
  {
    "title": "Zeb PixaPlay 30 Smart LED Projector",
    "sku": "ZEB-ZEB-PIXAPLAY-30",
    "brand": "Zebronics",
    "categorySlug": "projectors",
    "hsnCode": "85286200",
    "productType": "simple",
    "price": "17999",
    "salePrice": null,
    "stock": 10,
    "description": "Zeb PixaPlay 30 LED projector (1280 x 720p HD, 2800 Lumens). Official Zebronics India model featuring long-life LED lamp, multi-port connectivity, and built-in speaker.",
    "attrs": {
      "Brand": "Zebronics",
      "Screen size": "upto 254 cm screen size",
      "Native Resolution": "1280 x 720p HD",
      "Max. Supported Resolution": "1920*1080p",
      "RAM": "1 GB",
      "Processor": "Quad Core Processor",
      "Storage (ROM)": "8GB",
      "Android Version": "13.0",
      "Wi-Fi Connectivity": "Dual band Connectivity (2.4GHz & 5GHz)",
      "Bluetooth version": "v5.0",
      "Lamp Lifespan": "30,000h",
      "Brightness": "2800 Lumens",
      "Contrast ratio": "500:1",
      "Projection Distance": "1.2 - 4m",
      "Port Interface": "USB x 1,HDMI IN x 1, AUX OUT",
      "Product Dimension (W x D x H)": "10 x 11.5 x 18.5 cm",
      "Net. weight": "750 g",
      "Warranty": "1 Year Zebronics India Official Warranty"
    },
    "tags": [
      "zebronics",
      "projector",
      "led-projector",
      "zeb-pixaplay-30"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay-30pic-1.jpg?v=1771572403",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-pixaplay-30-pic-2.jpg?v=1771572403",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-pixaplay-30-pic-3.jpg?v=1771572403",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-pixaplay-30-pic-4.jpg?v=1771572403"
    ],
    "isFeatured": false,
    "isNewArrival": false,
    "isBestSeller": false
  },
  {
    "title": "Zeb PixaPlay 38 Smart LED Projector",
    "sku": "ZEB-ZEB-PIXAPLAY-38",
    "brand": "Zebronics",
    "categorySlug": "projectors",
    "hsnCode": "85286200",
    "productType": "simple",
    "price": "40499",
    "salePrice": null,
    "stock": 10,
    "description": "Zeb PixaPlay 38 LED projector (1920x1080P, 12000 Lumens). Official Zebronics India model featuring long-life LED lamp, multi-port connectivity, and built-in speaker.",
    "attrs": {
      "Brand": "Zebronics",
      "Screen size": "88.9-635cm",
      "Native Resolution": "1920x1080P",
      "Max. Supported Resolution": "4k",
      "RAM": "1 GB",
      "Processor": "Quad Core Processor",
      "Storage (ROM)": "8GB",
      "Android Version": "9.0",
      "Wi-Fi Connectivity": "WiFi 6 Dual Band Connectivity (2.4GHz & 5GHz)",
      "Bluetooth version": "v5.4",
      "Lamp Lifespan": "30,000h",
      "Brightness": "12000 Lumens",
      "Contrast ratio": "5000:1",
      "Projection Distance": "0.9 - 6m",
      "Port Interface": "1 x HDMI(Audio Out)",
      "Product Dimension (W x D x H)": "12.5 x 24.7 x 25.8 cm",
      "Net. weight": "1.90 kg",
      "Warranty": "1 Year Zebronics India Official Warranty"
    },
    "tags": [
      "zebronics",
      "projector",
      "led-projector",
      "zeb-pixaplay-38"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay-38-1.jpg?v=1779254331",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay-38-2.jpg?v=1779254331",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay-38-3.jpg?v=1779254331",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay-38-4.jpg?v=1779254330"
    ],
    "isFeatured": false,
    "isNewArrival": false,
    "isBestSeller": false
  },
  {
    "title": "Zeb PixaPlay 75 Smart LED Projector",
    "sku": "ZEB-ZEB-PIXAPLAY-75",
    "brand": "Zebronics",
    "categorySlug": "projectors",
    "hsnCode": "85286200",
    "productType": "simple",
    "price": "22999",
    "salePrice": null,
    "stock": 10,
    "description": "Zeb PixaPlay 75 LED projector (1280 x 720p HD, 4600 Lumens). Official Zebronics India model featuring long-life LED lamp, multi-port connectivity, and built-in speaker.",
    "attrs": {
      "Brand": "Zebronics",
      "Screen size": "127- 508 cm",
      "Native Resolution": "1280 x 720p HD",
      "Max. Supported Resolution": "4K",
      "RAM": "1 GB",
      "Core Processor": "Quad Core Processor",
      "Storage (ROM)": "8 GB",
      "Android Version": "13.0",
      "Wi-Fi Connectivity": "Wi-Fi 6 - Dual band Connectivity (2.4GHz & 5GHz)",
      "Bluetooth version": "v5.0",
      "Lamp Lifespan": "50,000h",
      "Brightness": "4600 Lumens",
      "Contrast ratio": "3000:1",
      "Projection Distance": "1.5 - 5m",
      "Port Interface": "USB x 1,HDMI IN x 1, AUX OUT",
      "Product Dimension (W x D x H)": "12.5 x 12.7 x 20.4 cm",
      "Net. weight": "1.90kg",
      "Warranty": "1 Year Zebronics India Official Warranty"
    },
    "tags": [
      "zebronics",
      "projector",
      "led-projector",
      "zeb-pixaplay-75"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay75-pic-1.jpg?v=1761297356",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay75-pic-2.jpg?v=1761297356",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay75-pic-3.jpg?v=1761297356",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay75-pic-4.jpg?v=1761297356"
    ],
    "isFeatured": false,
    "isNewArrival": false,
    "isBestSeller": false
  },
  {
    "title": "Zeb Pixaplay 72 Smart LED Projector",
    "sku": "ZEB-PIXAPLAY-72",
    "brand": "Zebronics",
    "categorySlug": "projectors",
    "hsnCode": "85286200",
    "productType": "simple",
    "price": "13999",
    "salePrice": null,
    "stock": 10,
    "description": "Zeb Pixaplay 72 LED projector (1280 x 720p HD, 4000 Lumens). Official Zebronics India model featuring long-life LED lamp, multi-port connectivity, and built-in speaker.",
    "attrs": {
      "Brand": "Zebronics",
      "Screen size": "101.6- 304 cm",
      "Native Resolution": "1280 x 720p HD",
      "Max. Supported Resolution": "1080p",
      "RAM": "1 GB",
      "Core Processor": "Quad Core Processor",
      "Storage (ROM)": "8 GB",
      "Android Version": "12.0",
      "Wi-Fi Connectivity": "Wi-Fi 6 - Dual band Connectivity (2.4GHz & 5GHz)",
      "Bluetooth version": "v5.4",
      "Lamp Lifespan": "30,000h",
      "Brightness": "4000 Lumens",
      "Contrast ratio": "500:1",
      "Projection Distance": "1.2- 4m",
      "Port Interface": "USB x 1, 1 x HDMI(Audio out), AUX OUT",
      "Product Dimension (W x D x H)": "10.2 x 15 x 13 cm",
      "Net. weight": "543g",
      "Warranty": "1 Year Zebronics India Official Warranty"
    },
    "tags": [
      "zebronics",
      "projector",
      "led-projector",
      "pixaplay-72"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay-720-pic9.jpg?v=1760616010",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay-720-pic1.jpg?v=1760616009",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay-720-pic2.jpg?v=1760616009",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay-720-pic3.jpg?v=1760616009"
    ],
    "isFeatured": false,
    "isNewArrival": false,
    "isBestSeller": false
  },
  {
    "title": "Zeb PixaPlay 35 Smart LED Projector",
    "sku": "ZEB-ZEB-PIXAPLAY-35",
    "brand": "Zebronics",
    "categorySlug": "projectors",
    "hsnCode": "85286200",
    "productType": "simple",
    "price": "14999",
    "salePrice": null,
    "stock": 10,
    "description": "Zeb PixaPlay 35 LED projector (1280x720P, 4000 Lumens). Official Zebronics India model featuring long-life LED lamp, multi-port connectivity, and built-in speaker.",
    "attrs": {
      "Brand": "Zebronics",
      "Screen size": "101.6-254cm",
      "Native Resolution": "1280x720P",
      "Max. Supported Resolution": "4k",
      "RAM": "1 GB",
      "Processor": "Quad Core Processor",
      "Storage (ROM)": "8GB",
      "Android Version": "11.0",
      "Wi-Fi Connectivity": "WiFi 6 Dual Band Connectivity (2.4GHz & 5GHz)",
      "Bluetooth version": "v5.4",
      "Lamp Lifespan": "30,000h",
      "Brightness": "4000 Lumens",
      "Contrast ratio": "1000:1",
      "Projection Distance": "0.65 - 2m",
      "Port Interface": "1 x HDMI",
      "Product Dimension (W x D x H)": "8.5 x 13.7 x 11 cm",
      "Net. weight": "355g",
      "Warranty": "1 Year Zebronics India Official Warranty"
    },
    "tags": [
      "zebronics",
      "projector",
      "led-projector",
      "zeb-pixaplay-35"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-pixaplay-35-pic-1_47c6b35e-3ad8-4ea7-b146-75922d42ba5a.jpg?v=1779254391",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-pixaplay-35-pic-2.jpg?v=1760340866",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-pixaplay-35-pic-3.jpg?v=1760340866",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-pixaplay-35-pic-4.jpg?v=1760340866"
    ],
    "isFeatured": false,
    "isNewArrival": false,
    "isBestSeller": false
  },
  {
    "title": "Zeb Pixaplay 74B Smart LED Projector",
    "sku": "ZEB-PIXAPLAY-74B",
    "brand": "Zebronics",
    "categorySlug": "projectors",
    "hsnCode": "85286200",
    "productType": "simple",
    "price": "25999",
    "salePrice": null,
    "stock": 10,
    "description": "Zeb Pixaplay 74B LED projector (1280 x 720p HD, 3600 Lumens). Official Zebronics India model featuring long-life LED lamp, multi-port connectivity, and built-in speaker.",
    "attrs": {
      "Brand": "Zebronics",
      "Screen size": "101.6- 381 cm",
      "Native Resolution": "1280 x 720p HD",
      "Max. Supported Resolution": "1080p",
      "RAM": "1 GB",
      "Core Processor": "Quad Core Processor",
      "Storage (ROM)": "8 GB",
      "Android Version": "13.0",
      "Wi-Fi Connectivity": "Wi-Fi 6 - Dual band Connectivity (2.4GHz & 5GHz)",
      "Bluetooth version": "v5.4",
      "Lamp Lifespan": "30,000h",
      "Brightness": "3600 Lumens",
      "Contrast ratio": "1000:1",
      "Projection Distance": "0.85- 4m",
      "Port Interface": "USB x 1,HDMI x 1, Type-C x 1",
      "Product Dimension (W x D x H)": "8 x 8 x 15.5 cm",
      "Net. weight": "575g",
      "Warranty": "1 Year Zebronics India Official Warranty"
    },
    "tags": [
      "zebronics",
      "projector",
      "led-projector",
      "pixaplay-74b"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay-74B-pic1.png?v=1764403842",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay-74B-pic2.jpg?v=1764403842",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay-74B-pic-3.jpg?v=1764403842",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay-74B-pic4.jpg?v=1764403842"
    ],
    "isFeatured": false,
    "isNewArrival": false,
    "isBestSeller": false
  },
  {
    "title": "Zeb PixaPlay 73 Smart LED Projector",
    "sku": "ZEB-ZEB-PIXAPLAY-73",
    "brand": "Zebronics",
    "categorySlug": "projectors",
    "hsnCode": "85286200",
    "productType": "simple",
    "price": "15299",
    "salePrice": null,
    "stock": 10,
    "description": "Zeb PixaPlay 73 LED projector (1280 x 720p HD, 3700 Lumens). Official Zebronics India model featuring long-life LED lamp, multi-port connectivity, and built-in speaker.",
    "attrs": {
      "Brand": "Zebronics",
      "Screen size": "101.6- 330cm",
      "Native Resolution": "1280 x 720p HD",
      "Max. Supported Resolution": "4K",
      "RAM": "1 GB",
      "Core Processor": "Quad Core Processor",
      "Storage (ROM)": "16 GB",
      "Android Version": "11.0",
      "Wi-Fi Connectivity": "Dual band Connectivity (2.4GHz & 5GHz)",
      "Bluetooth version": "v5.4",
      "Lamp Lifespan": "30,000h",
      "Brightness": "3700 Lumens",
      "Contrast ratio": "1500:1",
      "Projection Distance": "1 - 4m",
      "Port Interface": "USB x 1,HDMI IN x 1, AUX OUT",
      "Product Dimension (W x D x H)": "10 X 15.5 X 11.5 cm",
      "Net. weight": "465 g",
      "Warranty": "1 Year Zebronics India Official Warranty"
    },
    "tags": [
      "zebronics",
      "projector",
      "led-projector",
      "zeb-pixaplay-73"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay73-pic1.jpg?v=1748946479",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay73-pic2.jpg?v=1748946479",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay73-pic-3.jpg?v=1772862765",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay73-pic4.jpg?v=1772862765"
    ],
    "isFeatured": false,
    "isNewArrival": false,
    "isBestSeller": false
  },
  {
    "title": "Zeb PixaPlay 62 Smart LED Projector",
    "sku": "ZEB-ZEB-PIXAPLAY-62",
    "brand": "Zebronics",
    "categorySlug": "projectors",
    "hsnCode": "85286200",
    "productType": "simple",
    "price": "12999",
    "salePrice": null,
    "stock": 10,
    "description": "Zeb PixaPlay 62 LED projector (1280 x 720p HD, 3000 Lumens). Official Zebronics India model featuring long-life LED lamp, multi-port connectivity, and built-in speaker.",
    "attrs": {
      "Brand": "Zebronics",
      "Screen size": "101.6- 304cm",
      "Native Resolution": "1280 x 720p HD",
      "Max. Supported Resolution": "1080p",
      "RAM": "1 GB",
      "Core Processor": "Quad Core Processor",
      "Storage (ROM)": "8 GB",
      "Android Version": "11.0",
      "Wi-Fi Connectivity": "Dual band Connectivity (2.4GHz & 5GHz)",
      "Bluetooth version": "v5.0",
      "Lamp Lifespan": "30,000h",
      "Brightness": "3000 Lumens",
      "Contrast ratio": "800:1",
      "Projection Distance": "1.2 - 4m",
      "Port Interface": "USB x 1,HDMI IN x 1, AUX OUT",
      "Product Dimension (W x D x H)": "10.2 x 17 x 13.5 cm",
      "Net. weight": "540g",
      "Warranty": "1 Year Zebronics India Official Warranty"
    },
    "tags": [
      "zebronics",
      "projector",
      "led-projector",
      "zeb-pixaplay-62"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay-62-pic-1.jpg?v=1748858787",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay-62-pic-2.jpg?v=1748858787",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay-62-pic3.jpg?v=1748858787",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay-62-pic4.jpg?v=1748858787"
    ],
    "isFeatured": false,
    "isNewArrival": false,
    "isBestSeller": false
  },
  {
    "title": "Zeb PixaPlay Pro 500 Smart LED Projector",
    "sku": "ZEB-ZEB-PIXAPLAY-PRO-500",
    "brand": "Zebronics",
    "categorySlug": "projectors",
    "hsnCode": "85286200",
    "productType": "simple",
    "price": "149999",
    "salePrice": null,
    "stock": 10,
    "description": "Zeb PixaPlay Pro 500 LED projector (1920 x 1080 FHD, 12500 lumens). Official Zebronics India model featuring long-life LED lamp, multi-port connectivity, and built-in speaker.",
    "attrs": {
      "Brand": "Zebronics",
      "Screen size": "76.2 cm - 228 cm",
      "Native Resolution": "1920 x 1080 FHD",
      "Max. Supported Resolution": "1080p(Max.)",
      "Android Version": "9",
      "RAM": "2 GB",
      "Core Processor": "Quad Core Processor",
      "Storage (ROM)": "16 GB",
      "Wi-Fi Connectivity": "Dual band Connectivity(2.4GHz & 5 GHz)",
      "Bluetooth version": "v5.0",
      "Brightness": "12500 lumens",
      "Contrast ratio": "500:1",
      "Projection Distance": "0-40 cm",
      "Port Interface": "USB x 2",
      "Product Dimension (W x D x H)": "10.4 x 21 x 6.9 cm",
      "Net. weight": "756 g",
      "Warranty": "1 Year Zebronics India Official Warranty"
    },
    "tags": [
      "zebronics",
      "projector",
      "led-projector",
      "zeb-pixaplay-pro-500"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-PixaplayPro500-pic1.jpg?v=1738755303",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-PixaplayPro500-pic-2.jpg?v=1739965327",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-PixaplayPro500-pic3.jpg?v=1739965327",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-PixaplayPro500-pic-4.jpg?v=1739965327"
    ],
    "isFeatured": false,
    "isNewArrival": false,
    "isBestSeller": false
  },
  {
    "title": "Zeb PixaPlay 63 Smart LED Projector",
    "sku": "ZEB-ZEB-PIXAPLAY-63",
    "brand": "Zebronics",
    "categorySlug": "projectors",
    "hsnCode": "85286200",
    "productType": "simple",
    "price": "19349",
    "salePrice": null,
    "stock": 10,
    "description": "Zeb PixaPlay 63 LED projector (1920 x 1080p FHD, 5000 Lumens). Official Zebronics India model featuring long-life LED lamp, multi-port connectivity, and built-in speaker.",
    "attrs": {
      "Brand": "Zebronics",
      "Screen size": "101.6- 381cm",
      "Native Resolution": "1920 x 1080p FHD",
      "Max. Supported Resolution": "1920 x 1080P (Max.)",
      "Android Version": "12",
      "RAM": "1 GB",
      "Core Processor": "Quad Core Processor",
      "Storage (ROM)": "8 GB",
      "Wi-Fi Connectivity": "Dual band Connectivity (2.4GHz & 5GHz)",
      "Bluetooth version": "v5.4",
      "Lamp Lifespan": "30,000h",
      "Brightness": "5000 Lumens",
      "Contrast ratio": "1000:1",
      "Projection Distance": "1.06 - 3.98 m",
      "Port Interface": "USB x 1,HDMI IN x 1, AUX OUT",
      "Product Dimension (W x D x H)": "13 x 19.5 x 14.6 cm",
      "Net. weight": "850 g",
      "Warranty": "1 Year Zebronics India Official Warranty"
    },
    "tags": [
      "zebronics",
      "projector",
      "led-projector",
      "zeb-pixaplay-63"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay63-pic1.jpg?v=1738669879",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay63-pic2.jpg?v=1738669879",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay63-pic3.jpg?v=1738669879",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay63-pic4.jpg?v=1738669879"
    ],
    "isFeatured": false,
    "isNewArrival": false,
    "isBestSeller": false
  },
  {
    "title": "Zeb PixaPlay 68 Smart LED Projector",
    "sku": "ZEB-ZEB-PIXAPLAY-68",
    "brand": "Zebronics",
    "categorySlug": "projectors",
    "hsnCode": "85286200",
    "productType": "simple",
    "price": "55309",
    "salePrice": null,
    "stock": 10,
    "description": "Zeb PixaPlay 68 LED projector (1920 x 1080 FHD, 20000 lumens). Official Zebronics India model featuring long-life LED lamp, multi-port connectivity, and built-in speaker.",
    "attrs": {
      "Brand": "Zebronics",
      "Screen size": "114 - 508cm",
      "Native Resolution": "1920 x 1080 FHD",
      "Max. Supported Resolution": "1080p (Max.)",
      "Android version": "12",
      "RAM": "2 GB",
      "Core Processor": "Quad Core Processor",
      "Storage (ROM)": "64 GB",
      "Wi-Fi Connectivity": "Dual band Connectivity (2.4GHz & 5GHz)",
      "Bluetooth version": "v5.0",
      "Brightness": "20000 lumens",
      "Contrast ratio": "1000:1",
      "Projection Distance": "1.5m - 6 m",
      "Port Interface": "AUX OUT, USB x 2, HDMI x 2, RJ45 x 1",
      "Product Dimension (W x D x H)": "27 x 25 x 15.5 cm",
      "Net. weight": "3.6Kg",
      "Warranty": "1 Year Zebronics India Official Warranty"
    },
    "tags": [
      "zebronics",
      "projector",
      "led-projector",
      "zeb-pixaplay-68"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay-68-pic1.jpg?v=1737365490",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay-68-pic2.jpg?v=1737365491",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay-68-pic3.jpg?v=1737365490",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay-68-pic4_1bd9962b-310e-4641-a3ec-de60ad471aeb.jpg?v=1756376286"
    ],
    "isFeatured": false,
    "isNewArrival": false,
    "isBestSeller": false
  },
  {
    "title": "Zeb PixaPlay 65 Smart LED Projector",
    "sku": "ZEB-ZEB-PIXAPLAY-65",
    "brand": "Zebronics",
    "categorySlug": "projectors",
    "hsnCode": "85286200",
    "productType": "simple",
    "price": "34099",
    "salePrice": null,
    "stock": 10,
    "description": "Zeb PixaPlay 65 LED projector (1920 x 1080 FHD, 8500 Lumens). Official Zebronics India model featuring long-life LED lamp, multi-port connectivity, and built-in speaker.",
    "attrs": {
      "Brand": "Zebronics",
      "Screen size": "127 cm-508 cm",
      "Native Resolution": "1920 x 1080 FHD",
      "Max. Supported Resolution": "4K",
      "RAM": "2 GB",
      "Core Processor": "Quad Core Processor",
      "Storage (ROM)": "16 GB",
      "Android Version": "11",
      "Wi-Fi Connectivity": "Dual band Connectivity (2.4GHz & 5GHz)",
      "Bluetooth version": "v5.0",
      "Lamp Lifespan": "50,000h",
      "Brightness": "8500 Lumens",
      "Contrast ratio": "3000:1",
      "Projection Distance": "1.5-5M",
      "Port Interface": "AV IN, AUX OUT, USB x 2, HDMI x 2",
      "Product Dimension (W x D x H)": "22.6 x 17.3 x 8.6 cm",
      "Net. weight": "1.35 Kg",
      "Warranty": "1 Year Zebronics India Official Warranty"
    },
    "tags": [
      "zebronics",
      "projector",
      "led-projector",
      "zeb-pixaplay-65"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay-65-pic1.jpg?v=1737356131",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay65-pic2.jpg?v=1737356131",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay65-pic3.jpg?v=1737356131",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay65-pic-4.jpg?v=1758610548"
    ],
    "isFeatured": false,
    "isNewArrival": false,
    "isBestSeller": false
  },
  {
    "title": "Zeb PixaPlay 67 Smart LED Projector",
    "sku": "ZEB-ZEB-PIXAPLAY-67",
    "brand": "Zebronics",
    "categorySlug": "projectors",
    "hsnCode": "85286200",
    "productType": "simple",
    "price": "41479",
    "salePrice": null,
    "stock": 10,
    "description": "Zeb PixaPlay 67 LED projector (1920 x 1080 FHD, 9000 lumens). Official Zebronics India model featuring long-life LED lamp, multi-port connectivity, and built-in speaker.",
    "attrs": {
      "Brand": "Zebronics",
      "Screen size": "101cm -381 cm",
      "Native Resolution": "1920 x 1080 FHD",
      "Max. Supported Resolution": "4K",
      "Android Version": "13",
      "RAM": "2 GB",
      "Core Processor": "Quad Core Processor",
      "Storage (ROM)": "16 GB",
      "Wi-Fi Connectivity": "Dual band Connectivity (2.4GHz & 5GHz)",
      "Bluetooth version": "v5.2",
      "Brightness": "9000 lumens",
      "Contrast ratio": "2500:1",
      "Projection Distance": "1.2m - 4.5m",
      "Port Interface": "HDMI x 1, USB x 1 , AUX OUT x1, AV x 1, RJ45 x1",
      "Product Dimension (W x D x H)": "24 x 18.5 x 20.7 cm",
      "Net. weight": "2.0 kg",
      "Warranty": "1 Year Zebronics India Official Warranty"
    },
    "tags": [
      "zebronics",
      "projector",
      "led-projector",
      "zeb-pixaplay-67"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay67-pic1.jpg?v=1745408086",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay67-pic2.jpg?v=1745408109",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay67-pic3.jpg?v=1745408116",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-pixaplay-67-pic-4.jpg?v=1756367936"
    ],
    "isFeatured": false,
    "isNewArrival": false,
    "isBestSeller": false
  },
  {
    "title": "Zeb PixaPlay 64 Smart LED Projector",
    "sku": "ZEB-ZEB-PIXAPLAY-64",
    "brand": "Zebronics",
    "categorySlug": "projectors",
    "hsnCode": "85286200",
    "productType": "simple",
    "price": "22999",
    "salePrice": null,
    "stock": 10,
    "description": "Zeb PixaPlay 64 LED projector (1920 x 1080 HD, 5800 Lumens). Official Zebronics India model featuring long-life LED lamp, multi-port connectivity, and built-in speaker.",
    "attrs": {
      "Brand": "Zebronics",
      "Screen size": "76.2 - 381 cm",
      "Native Resolution": "1920 x 1080 HD",
      "Max. Supported Resolution": "4K",
      "RAM": "1 GB",
      "Core Processor": "Quad Core Processor",
      "Storage (ROM)": "8 GB",
      "Android Version": "11.0",
      "Wi-Fi Connectivity": "Dual band Connectivity (2.4GHz & 5GHz)",
      "Bluetooth version": "v5.0",
      "Lamp Lifespan": "50,000h",
      "Brightness": "5800 Lumens",
      "Contrast ratio": "2000:1",
      "Projection Distance": "1 - 4 m",
      "Port Interface": "USB x 1,HDMI x 1, AUX OUT",
      "Product Dimension (W x D x H)": "10.5 x 18.5 x14 cm",
      "Net. weight": "907g",
      "Warranty": "1 Year Zebronics India Official Warranty"
    },
    "tags": [
      "zebronics",
      "projector",
      "led-projector",
      "zeb-pixaplay-64"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay64-pic-1.jpg?v=1736759795",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay64-pic2.jpg?v=1736759795",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay64-pic3.jpg?v=1736759795",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay64-pic4.jpg?v=1736759795"
    ],
    "isFeatured": false,
    "isNewArrival": false,
    "isBestSeller": false
  },
  {
    "title": "Zeb PixaPlay 66 Smart LED Projector",
    "sku": "ZEB-ZEB-PIXAPLAY-66",
    "brand": "Zebronics",
    "categorySlug": "projectors",
    "hsnCode": "85286200",
    "productType": "simple",
    "price": "42999",
    "salePrice": null,
    "stock": 10,
    "description": "Zeb PixaPlay 66 LED projector (1920 x 1080 FHD, 11000 Lumens). Official Zebronics India model featuring long-life LED lamp, multi-port connectivity, and built-in speaker.",
    "attrs": {
      "Brand": "Zebronics",
      "Screen size": "124 - 508cm",
      "Native Resolution": "1920 x 1080 FHD",
      "Max. Supported Resolution": "1080p (Max.)",
      "Android Version": "12",
      "RAM": "1 GB",
      "Core Processor": "Quad core processor",
      "Storage (ROM)": "8 GB",
      "Wi-Fi Connectivity": "Dual band Connectivity (2.4GHz & 5GH)",
      "Bluetooth version": "v5.1",
      "Brightness": "11000 Lumens",
      "Contrast ratio": "1000:1",
      "Projection Distance": "1.5m - 5.9m",
      "Port Interface": "HDMI (ARC) x 1",
      "Product Dimension (W x D x H)": "25.6 x 20.8x 8.8 cm",
      "Net. weight": "1.92 Kg",
      "Warranty": "1 Year Zebronics India Official Warranty"
    },
    "tags": [
      "zebronics",
      "projector",
      "led-projector",
      "zeb-pixaplay-66"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay-66-pic-1.jpg?v=1738910532",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay-66-pic-2.jpg?v=1738910533",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay-66-pic-3.jpg?v=1738910532",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay-66-pic-4.jpg?v=1774339294"
    ],
    "isFeatured": false,
    "isNewArrival": false,
    "isBestSeller": false
  },
  {
    "title": "Zeb PixaPlay 33 Smart LED Projector",
    "sku": "ZEB-ZEB-PIXAPLAY-33",
    "brand": "Zebronics",
    "categorySlug": "projectors",
    "hsnCode": "85286200",
    "productType": "simple",
    "price": "21999",
    "salePrice": null,
    "stock": 10,
    "description": "Zeb PixaPlay 33 LED projector (1280 x 720P, 4800 Lumens). Official Zebronics India model featuring long-life LED lamp, multi-port connectivity, and built-in speaker.",
    "attrs": {
      "Brand": "Zebronics",
      "Screen size": "91-431 cm",
      "Native Resolution": "1280 x 720P",
      "Max. Supported Resolution": "1920 x 1080P (Max)",
      "RAM": "512 MB",
      "ROM": "8GB",
      "Android version": "9",
      "Brightness": "4800 Lumens",
      "Contrast ratio": "1000:1",
      "Wi-Fi Connectivity": "Dual band Connectivity (2.4GHz & 5GHz)",
      "Bluetooth version": "v5.0",
      "Projection Distance": "1.2m - 5.2m",
      "Port Interface": "AUX OUT, USB x 2, HDMI",
      "Product Dimension (W x D x H)": "14.3 x 13.4 x 10.2 cm",
      "Net. weight": "822 g",
      "Warranty": "1 Year Zebronics India Official Warranty"
    },
    "tags": [
      "zebronics",
      "projector",
      "led-projector",
      "zeb-pixaplay-33"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay33-pic-1.jpg?v=1736158047",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay33-pic-2.jpg?v=1736158047",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay33-pic3.jpg?v=1736158047",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay33-pic4.jpg?v=1736158047"
    ],
    "isFeatured": false,
    "isNewArrival": false,
    "isBestSeller": false
  },
  {
    "title": "Zeb PixaPlay 34 Smart LED Projector",
    "sku": "ZEB-ZEB-PIXAPLAY-34",
    "brand": "Zebronics",
    "categorySlug": "projectors",
    "hsnCode": "85286200",
    "productType": "variable",
    "price": "27999",
    "salePrice": null,
    "stock": 20,
    "description": "Zeb PixaPlay 34 LED projector (1280 x 720 HD, 5200 Lumens) with selectable official finish variants.",
    "attrs": {
      "Brand": "Zebronics",
      "Screen size": "121.9-508 cm",
      "Native Resolution": "1280 x 720 HD",
      "Max. Supported Resolution": "1920 x 1080P (Max.)",
      "RAM": "1 GB",
      "Processor": "Quad Core Processor",
      "Storage (ROM)": "8GB",
      "Android Version": "12",
      "Wi-Fi Connectivity": "Dual band Connectivity (2.4GHz & 5GHz)",
      "Bluetooth version": "v5.1",
      "Lamp Lifespan": "30,000h",
      "Brightness": "5200 Lumens",
      "Contrast ratio": "1000:1",
      "Projection Distance": "1.2m - 5.7m",
      "Port Interface": "USB x 1, HDMI x 1, AUX OUT",
      "Product Dimension (W x D x H)": "19 x 16 x 17.5 cm",
      "Net. weight": "1.2kg",
      "Warranty": "1 Year Zebronics India Official Warranty"
    },
    "tags": [
      "zebronics",
      "projector",
      "led-projector",
      "zeb-pixaplay-34"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay34-blue-pic1.jpg?v=1736335937",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay34-yellow-pic1.jpg?v=1736335941",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay34-pic2.jpg?v=1736335941",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay34-pic4.jpg?v=1736335941"
    ],
    "options": [
      {
        "name": "Color",
        "values": [
          {
            "label": "Blue",
            "colorSwatch": "#1F3A60"
          },
          {
            "label": "Yellow",
            "colorSwatch": "#EAB308"
          }
        ]
      }
    ],
    "variants": [
      {
        "sku": "ZEB-ZEB-PIXAPLAY-34-BLUE",
        "price": "27999",
        "salePrice": null,
        "stockQuantity": 10,
        "image": "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay34-blue-pic1.jpg?v=1736335937",
        "optionCombinationKey": "color:blue",
        "optionValueLabels": [
          {
            "optionName": "Color",
            "valueLabel": "Blue"
          }
        ]
      },
      {
        "sku": "ZEB-ZEB-PIXAPLAY-34-YELLOW",
        "price": "27999",
        "salePrice": null,
        "stockQuantity": 10,
        "image": "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay34-yellow-pic1.jpg?v=1736335941",
        "optionCombinationKey": "color:yellow",
        "optionValueLabels": [
          {
            "optionName": "Color",
            "valueLabel": "Yellow"
          }
        ]
      }
    ],
    "isFeatured": true,
    "isNewArrival": false,
    "isBestSeller": false
  },
  {
    "title": "Zeb PixaPlay 26 Smart LED Projector",
    "sku": "ZEB-ZEB-PIXAPLAY-26",
    "brand": "Zebronics",
    "categorySlug": "projectors",
    "hsnCode": "85286200",
    "productType": "simple",
    "price": "64999",
    "salePrice": null,
    "stock": 10,
    "description": "Zeb PixaPlay 26 LED projector (1920 x 1080 FHD, 9000 lumens). Official Zebronics India model featuring long-life LED lamp, multi-port connectivity, and built-in speaker.",
    "attrs": {
      "Brand": "Zebronics",
      "Screen size": "111 - 508cm",
      "Native Resolution": "1920 x 1080 FHD",
      "RAM": "1 GB",
      "Core Processor": "Quad Core Processor",
      "Storage (ROM)": "8 GB",
      "WI-Fi Connectivity": "Dual band Connectivity (2.4GHz & 5GHz)",
      "Bluetooth Version": "v5.0",
      "Brightness": "9000 lumens",
      "Contrast ratio": "1000:1",
      "Projection Distance": "1.35m - 5.7m",
      "Port Interface": "HDMI (ARC), Dual USB: 1 x USB",
      "Product Dimension (W x D x H)": "22.4 x 22 x 13.5 cm",
      "Net. weight": "2Kg",
      "Warranty": "1 Year Zebronics India Official Warranty"
    },
    "tags": [
      "zebronics",
      "projector",
      "led-projector",
      "zeb-pixaplay-26"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/zeb-pixaplay26-pic1.jpg?v=1723094667",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/zeb-pixaplay26-pic2.jpg?v=1723094492",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/zeb-pixaplay26-pic3.jpg?v=1723094492",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/zeb-pixaplay26-pic4.jpg?v=1723094492"
    ],
    "isFeatured": false,
    "isNewArrival": false,
    "isBestSeller": false
  },
  {
    "title": "Zeb PixaPlay 24 Smart LED Projector",
    "sku": "ZEB-ZEB-PIXAPLAY-24",
    "brand": "Zebronics",
    "categorySlug": "projectors",
    "hsnCode": "85286200",
    "productType": "simple",
    "price": "29499",
    "salePrice": null,
    "stock": 10,
    "description": "Zeb PixaPlay 24 LED projector (1280 x 720P, 4000 lumens). Official Zebronics India model featuring long-life LED lamp, multi-port connectivity, and built-in speaker.",
    "attrs": {
      "Brand": "Zebronics",
      "Screen size": "63.5 - 406 cm",
      "Native Resolution": "1280 x 720P",
      "Max. Supported Resolution": "1920 x 1080P (Max)",
      "RAM": "1 GB",
      "Core Processor": "Quad Core Processor",
      "Storage (ROM)": "8 GB",
      "Android Version": "9.0",
      "WI-Fi Connectivity": "Dual band Connectivity (2.4GHz & 5GHz)",
      "Bluetooth Version": "v5.0",
      "Brightness": "4000 lumens",
      "Contrast ratio": "1000:1",
      "Projection Distance": "0.8m - 4.9m",
      "Port Interface": "HDMI (ARC) / USB / AUX OUT",
      "Product Dimension (W x D x H)": "11.5 x 13.5 x 17.5 cm",
      "Net. weight": "1.08Kg",
      "Warranty": "1 Year Zebronics India Official Warranty"
    },
    "tags": [
      "zebronics",
      "projector",
      "led-projector",
      "zeb-pixaplay-24"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-pixaplay24-pic-1.jpg?v=1722513421",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-pixaplay24-pic-2.jpg?v=1722513421",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-pixaplay24-pic-3.jpg?v=1722513421",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-pixaplay24-pic-4.jpg?v=1722513421"
    ],
    "isFeatured": false,
    "isNewArrival": false,
    "isBestSeller": false
  },
  {
    "title": "Zeb PixaPlay 25 Smart LED Projector",
    "sku": "ZEB-ZEB-PIXAPLAY-25",
    "brand": "Zebronics",
    "categorySlug": "projectors",
    "hsnCode": "85286200",
    "productType": "simple",
    "price": "30999",
    "salePrice": null,
    "stock": 10,
    "description": "Zeb PixaPlay 25 LED projector (1920 x 1080 FHD, 6300 Lumens). Official Zebronics India model featuring long-life LED lamp, multi-port connectivity, and built-in speaker.",
    "attrs": {
      "Brand": "Zebronics",
      "Screen size": "111 - 508cm",
      "Native Resolution": "1920 x 1080 FHD",
      "Max. Supported Resolution": "1080p (max)",
      "Android Version": "12",
      "RAM": "1 GB",
      "Core Processor": "Quad core Processors",
      "Storage (ROM)": "8 GB",
      "WI-Fi Connectivity": "Dual band Connectivity (2.4GHz & 5GHz)",
      "Bluetooth Version": "v5.1",
      "Brightness": "6300 Lumens",
      "Contrast ratio": "1000:1",
      "Projection Distance": "1.5m - 5.9m",
      "Port Interface": "HDMI (ARC), USBx1, AUX OUT",
      "Product Dimension (W x D x H)": "20 x 16.7 x 8 cm",
      "Net. weight": "1.11Kg",
      "Warranty": "1 Year Zebronics India Official Warranty"
    },
    "tags": [
      "zebronics",
      "projector",
      "led-projector",
      "zeb-pixaplay-25"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay25-pic-1.jpg?v=1728540252",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-pixaplay25-pic2.jpg?v=1728477604",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-pixaplay25-pic3_e6a7e915-bfd9-4117-9991-f1ace8bd144e.jpg?v=1756377188",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-pixaplay25-pic4.jpg?v=1756377188"
    ],
    "isFeatured": false,
    "isNewArrival": false,
    "isBestSeller": false
  },
  {
    "title": "Zeb PixaPlay 23 Smart LED Projector",
    "sku": "ZEB-ZEB-PIXAPLAY-23",
    "brand": "Zebronics",
    "categorySlug": "projectors",
    "hsnCode": "85286200",
    "productType": "simple",
    "price": "64999",
    "salePrice": null,
    "stock": 10,
    "description": "Zeb PixaPlay 23 LED projector (1920 x 1080 FHD, 9000 lumens). Official Zebronics India model featuring long-life LED lamp, multi-port connectivity, and built-in speaker.",
    "attrs": {
      "Brand": "Zebronics",
      "Screen size": "114 - 508cm",
      "Native Resolution": "1920 x 1080 FHD",
      "RAM": "1 GB",
      "Core Processor": "Quad Core Processor",
      "Storage (ROM)": "8 GB",
      "WI-Fi Connectivity": "Dual band Connectivity (2.4GHz & 5GHz)",
      "Bluetooth Version": "v5.0",
      "Brightness": "9000 lumens",
      "Contrast ratio": "5000:1",
      "Projection Distance": "1.3m - 5.3m",
      "Port Interface": "AUX OUT, USB x 2, HDMI x 2",
      "Product Dimension (W x D x H)": "33 x 24 x 11 cm",
      "Net. weight": "2.8Kg",
      "Warranty": "1 Year Zebronics India Official Warranty"
    },
    "tags": [
      "zebronics",
      "projector",
      "led-projector",
      "zeb-pixaplay-23"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay-23-pic1.jpg?v=1696656066",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay-23-pic9a.jpg?v=1696656147",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay-23-pic5.jpg?v=1696656147",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay-23-pic2.jpg?v=1696656147"
    ],
    "isFeatured": false,
    "isNewArrival": false,
    "isBestSeller": false
  },
  {
    "title": "Zeb PixaPlay 22 Smart LED Projector",
    "sku": "ZEB-ZEB-PIXAPLAY-22",
    "brand": "Zebronics",
    "categorySlug": "projectors",
    "hsnCode": "85286200",
    "productType": "simple",
    "price": "35029",
    "salePrice": null,
    "stock": 10,
    "description": "Zeb PixaPlay 22 LED projector (1280 x 720P, 3400 lumens). Official Zebronics India model featuring long-life LED lamp, multi-port connectivity, and built-in speaker.",
    "attrs": {
      "Brand": "Zebronics",
      "Screen size": "63.5 - 406cm",
      "Native Resolution": "1280 x 720P",
      "RAM": "1 GB",
      "Core Processor": "Quad Core Processor",
      "Storage (ROM)": "8 GB",
      "Android Version": "9.0",
      "WI-Fi Connectivity": "Dual band Connectivity",
      "Bluetooth Version": "v5.1",
      "Brightness": "3400 lumens",
      "Contrast ratio": "1000:1",
      "Projection Distance": "0.8m - 4.9m",
      "Port Interface": "HDMI / USB / AUX OUT",
      "Net. weight": "790g",
      "Warranty": "1 Year Zebronics India Official Warranty"
    },
    "tags": [
      "zebronics",
      "projector",
      "led-projector",
      "zeb-pixaplay-22"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay22-pic1.jpg?v=1685427192",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay22-pic-2.jpg?v=1723809299",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay22-pic3.jpg?v=1723809303",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay22-pic4.jpg?v=1723809303"
    ],
    "isFeatured": false,
    "isNewArrival": false,
    "isBestSeller": false
  },
  {
    "title": "Zeb PixaPlay 27 Smart LED Projector",
    "sku": "ZEB-ZEB-PIXAPLAY-27",
    "brand": "Zebronics",
    "categorySlug": "projectors",
    "hsnCode": "85286200",
    "productType": "variable",
    "price": "57149",
    "salePrice": null,
    "stock": 20,
    "description": "Zeb PixaPlay 27 LED projector (1920 x 1080 FHD, 7500 lumens) with selectable official finish variants.",
    "attrs": {
      "Brand": "Zebronics",
      "Screen size": "96.5 - 569cm",
      "Native Resolution": "1920 x 1080 FHD",
      "Max. Supported Resolution": "1080p (max)",
      "RAM": "1 GB",
      "Core Processor": "Quad Core Processor",
      "Storage (ROM)": "32 GB",
      "Android Version": "9.0",
      "Wi-Fi Connectivity": "Dual band Connectivity (2.4GHz & 5GHz)",
      "Bluetooth Version": "v5.1",
      "Brightness": "7500 lumens",
      "Contrast ratio": "1000:1",
      "Projection Distance": "1.2m - 6.5m",
      "Port Interface": "AUX OUT,2 x USB,2 x HDMI",
      "Product Dimension (W x D x H)": "29.5 x 22.5 x 10 cm",
      "Net. weight": "2.3 kg",
      "Warranty": "1 Year Zebronics India Official Warranty"
    },
    "tags": [
      "zebronics",
      "projector",
      "led-projector",
      "zeb-pixaplay-27"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay-27-pic1.jpg?v=1684154314",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay-27-pic8.jpg?v=1714716113",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay-27-pic9.jpg?v=1714716113",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay-27-pic2.jpg?v=1714716109"
    ],
    "options": [
      {
        "name": "Color",
        "values": [
          {
            "label": "White+Grey",
            "colorSwatch": "#E5E7EB"
          },
          {
            "label": "Metal Grey",
            "colorSwatch": "#6B7280"
          }
        ]
      }
    ],
    "variants": [
      {
        "sku": "ZEB-ZEB-PIXAPLAY-27-WHITE-GREY",
        "price": "61999",
        "salePrice": null,
        "stockQuantity": 10,
        "image": "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay-27-pic1.jpg?v=1684154314",
        "optionCombinationKey": "color:white+grey",
        "optionValueLabels": [
          {
            "optionName": "Color",
            "valueLabel": "White+Grey"
          }
        ]
      },
      {
        "sku": "ZEB-ZEB-PIXAPLAY-27-METAL-GREY",
        "price": "57149",
        "salePrice": null,
        "stockQuantity": 10,
        "image": "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay-27-pic9.jpg?v=1714716113",
        "optionCombinationKey": "color:metal-grey",
        "optionValueLabels": [
          {
            "optionName": "Color",
            "valueLabel": "Metal Grey"
          }
        ]
      }
    ],
    "isFeatured": true,
    "isNewArrival": false,
    "isBestSeller": false
  },
  {
    "title": "Zeb PixaPlay 15 Smart LED Projector",
    "sku": "ZEB-ZEB-PIXAPLAY-15-DOLBY",
    "brand": "Zebronics",
    "categorySlug": "projectors",
    "hsnCode": "85286200",
    "productType": "simple",
    "price": "38699",
    "salePrice": null,
    "stock": 10,
    "description": "Zeb PixaPlay 15 LED projector (1920 x 1080 FHD, 5500 lumens). Official Zebronics India model featuring long-life LED lamp, multi-port connectivity, and built-in speaker.",
    "attrs": {
      "Brand": "Zebronics",
      "Screen size": "106-457cm",
      "Native Resolution": "1920 x 1080 FHD",
      "Max. Supported Resolution": "1080P (Max)",
      "RAM": "1GB",
      "Core Processor": "Quad Core Processor",
      "Android Version": "9.0",
      "Wi-Fi Connectivity": "Dual band Connectivity (2.4GHz & 5GHz)",
      "Bluetooth Version": "v5.1",
      "Brightness": "5500 lumens",
      "Contrast ratio": "1000:1",
      "Projection Distance": "1.5m - 5.6m",
      "Port Interface": "AV IN, AUX OUT, USB x 2, HDMI (Arc)",
      "Product Dimension (W x D x H)": "24 x 18.5 x 9 cm",
      "Net. weight": "1.5 kg",
      "Warranty": "1 Year Zebronics India Official Warranty"
    },
    "tags": [
      "zebronics",
      "projector",
      "led-projector",
      "zeb-pixaplay-15-dolby"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/zeb-pixaplay15-dolby-pic1_da03e9fb-4732-493e-becc-7f67de50df2c.jpg?v=1710841767",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/zeb-pixaplay15-dolby-pic-2.jpg?v=1723892680",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/zeb-pixaplay15-dolby-pic3_6b3a4255-a052-4009-ae26-5647a9dbb570.jpg?v=1723893029",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/zeb-pixaplay15-dolby-pic-4.jpg?v=1723893024"
    ],
    "isFeatured": false,
    "isNewArrival": false,
    "isBestSeller": false
  },
  {
    "title": "Zeb PixaPlay 12 Smart LED Projector",
    "sku": "ZEB-ZEB-PIXAPLAY-12",
    "brand": "Zebronics",
    "categorySlug": "projectors",
    "hsnCode": "85286200",
    "productType": "simple",
    "price": "20279",
    "salePrice": null,
    "stock": 10,
    "description": "Zeb PixaPlay 12 LED projector (1280 x 720P, 4400 lumens). Official Zebronics India model featuring long-life LED lamp, multi-port connectivity, and built-in speaker.",
    "attrs": {
      "Brand": "Zebronics",
      "Screen size": "110-508cm",
      "Native Resolution": "1280 x 720P",
      "Max. Supported Resolution": "1920 x 1080P (Max)",
      "Brightness": "4400 lumens",
      "Contrast ratio": "2000:1",
      "Projection Distance": "1.5m - 5.6m",
      "Port Interface": "VGA ,AV IN,AUX OUT, USB x 2, HDMI",
      "Product Dimension (W x D x H)": "254 x 165 x 85 mm",
      "Net. weight": "1.31 kg",
      "Warranty": "1 Year Zebronics India Official Warranty"
    },
    "tags": [
      "zebronics",
      "projector",
      "led-projector",
      "zeb-pixaplay-12"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/products/ZEB-PixaPlay12-pic1_2236a196-8dd9-4e1f-bd08-d6f3ec6d65aa.jpg?v=1650623307",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/products/ZEB-PixaPlay12-pic6_93e6c3ed-c940-4f84-93ed-5b668a7de80a.jpg?v=1650623307",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/products/ZEB-PixaPlay12-pic3.jpg?v=1650623307",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/products/ZEB-PixaPlay12-pic5.jpg?v=1650623307"
    ],
    "isFeatured": false,
    "isNewArrival": false,
    "isBestSeller": false
  },
  {
    "title": "Zeb PixaPlay 29 Smart LED Projector",
    "sku": "ZEB-ZEB-PIXAPLAY-29",
    "brand": "Zebronics",
    "categorySlug": "projectors",
    "hsnCode": "85286200",
    "productType": "simple",
    "price": "89999",
    "salePrice": null,
    "stock": 10,
    "description": "Zeb PixaPlay 29 LED projector (1920 x 1080 FHD, 14500 Lumens (Max.)). Official Zebronics India model featuring long-life LED lamp, multi-port connectivity, and built-in speaker.",
    "attrs": {
      "Brand": "Zebronics",
      "Screen size": "99 - 508cm",
      "Native Resolution": "1920 x 1080 FHD",
      "Max. Supported Resolution": "1080p (max)",
      "RAM": "1 GB",
      "Core Processor": "Quad Core Processor",
      "Storage (ROM)": "8 GB",
      "WI-Fi Connectivity": "Dual band Connectivity (2.4GHz & 5GHz)",
      "Bluetooth Version": "v 5.0",
      "Brightness": "14500 Lumens (Max.)",
      "Contrast ratio": "2000:1",
      "Projection Distance": "1.2m - 5.9 m",
      "Port Interface": "AUX OUT, USB x 2, HDMI IN x 2",
      "Product Dimension (W x D x H)": "31.7 x 9.8 x 39.4 cm (Folded)",
      "Net. weight": "3.33 Kg",
      "Warranty": "1 Year Zebronics India Official Warranty"
    },
    "tags": [
      "zebronics",
      "projector",
      "led-projector",
      "zeb-pixaplay-29"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/zeb-pixaplay29-pic1.jpg?v=1699353224",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/zeb-pixaplay-29-pic-2.jpg?v=1723805742",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/zeb-pixaplay29-pic9.jpg?v=1723805746",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/zeb-pixaplay29-pic3.jpg?v=1723805746"
    ],
    "isFeatured": false,
    "isNewArrival": false,
    "isBestSeller": false
  },
  {
    "title": "Zeb PixaPlay 51 Smart LED Projector",
    "sku": "ZEB-ZEB-PIXAPLAY-51",
    "brand": "Zebronics",
    "categorySlug": "projectors",
    "hsnCode": "85286200",
    "productType": "simple",
    "price": "14999",
    "salePrice": null,
    "stock": 10,
    "description": "Zeb PixaPlay 51 LED projector (1280 x 720p HD, 2400 Lumens). Official Zebronics India model featuring long-life LED lamp, multi-port connectivity, and built-in speaker.",
    "attrs": {
      "Brand": "Zebronics",
      "Screen size": "51-305cm",
      "Native Resolution": "1280 x 720p HD",
      "Max. Supported Resolution": "1920 x 1080P (Max.)",
      "Brightness": "2400 Lumens",
      "Contrast ratio": "1000:1",
      "Projection Distance": "1.0m - 4.0m",
      "Port Interface": "mSD, AV IN, AUX OUT, USB, HDMI",
      "Product Dimension (W x D x H)": "14.5 x 12.2 x 6.2 cm",
      "Net. weight": "486g",
      "Warranty": "1 Year Zebronics India Official Warranty"
    },
    "tags": [
      "zebronics",
      "projector",
      "led-projector",
      "zeb-pixaplay-51"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay-51-pic1.jpg?v=1718107669",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay-51-pic2.jpg?v=1718107669",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay-51-pic3.jpg?v=1718107669",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-Pixaplay-51-pic4.jpg?v=1718107669"
    ],
    "isFeatured": false,
    "isNewArrival": false,
    "isBestSeller": true
  },
  {
    "title": "Zeb PixaPlay 53 Smart LED Projector",
    "sku": "ZEB-ZEB-PIXAPLAY-53",
    "brand": "Zebronics",
    "categorySlug": "projectors",
    "hsnCode": "85286200",
    "productType": "simple",
    "price": "23959",
    "salePrice": null,
    "stock": 10,
    "description": "Zeb PixaPlay 53 LED projector (1280 x 720 HD, 3500 Lumens). Official Zebronics India model featuring long-life LED lamp, multi-port connectivity, and built-in speaker.",
    "attrs": {
      "Brand": "Zebronics",
      "Screen size": "102-305cm",
      "Native Resolution": "1280 x 720 HD",
      "Max. Supported Resolution": "1920 x 1080P (Max.)",
      "RAM": "1 GB",
      "Core Processor": "Quad Core Processor",
      "Storage (ROM)": "8 GB",
      "Android Version": "9.0",
      "Wi-Fi Connectivity": "2.4GHz",
      "Lamp Lifespan": "50,000h",
      "Brightness": "3500 Lumens",
      "Contrast ratio": "1000:1",
      "Projection Distance": "1m - 3.3m",
      "Port Interface": "USB x 1, HDMI IN x 1, AUX OUT",
      "Product Dimension (W x D x H)": "11.6 x 14.5 x 15.7cm",
      "Net. weight": "906g",
      "Warranty": "1 Year Zebronics India Official Warranty"
    },
    "tags": [
      "zebronics",
      "projector",
      "led-projector",
      "zeb-pixaplay-53"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-pixaplay-53-pic1.jpg?v=1717843972",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-pixaplay-53-pic2.jpg?v=1717843990",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-pixaplay-53-pic3.jpg?v=1717843990",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-pixaplay-53-pic4.jpg?v=1717843990"
    ],
    "isFeatured": false,
    "isNewArrival": false,
    "isBestSeller": true
  },
  {
    "title": "Zeb PixaPlay 54 Smart LED Projector",
    "sku": "ZEB-ZEB-PIXAPLAY-54",
    "brand": "Zebronics",
    "categorySlug": "projectors",
    "hsnCode": "85286200",
    "productType": "simple",
    "price": "25809",
    "salePrice": null,
    "stock": 10,
    "description": "Zeb PixaPlay 54 LED projector (1280 x 720 HD, 3800 Lumens). Official Zebronics India model featuring long-life LED lamp, multi-port connectivity, and built-in speaker.",
    "attrs": {
      "Brand": "Zebronics",
      "Screen size": "86 - 356 cm",
      "Native Resolution": "1280 x 720 HD",
      "Max. Supported Resolution": "1920 x 1080P (Max.)",
      "RAM": "1 GB",
      "Core Processor": "Quad Core Processor",
      "Storage (ROM)": "8 GB",
      "Android Version": "9.0",
      "Wi-Fi Connectivity": "Dual band Connectivity (2.4GHz & 5GHz)",
      "Bluetooth Version": "v5.1",
      "Lamp Lifespan": "50,000h",
      "Brightness": "3800 Lumens",
      "Contrast ratio": "1000:1",
      "Projection Distance": "1 - 4 m",
      "Port Interface": "USB x 1,HDMI IN x 1, AUX OUT",
      "Product Dimension (W x D x H)": "12.5 x 21.5 x 19cm",
      "Net. weight": "1.13 Kg",
      "Warranty": "1 Year Zebronics India Official Warranty"
    },
    "tags": [
      "zebronics",
      "projector",
      "led-projector",
      "zeb-pixaplay-54"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-pixaplay54-pic1_72975375-2425-4770-a20c-a4e10a1d3958.jpg?v=1733212651",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-pixaplay54-pic2_89ae938f-c133-4bce-9543-8cedfb146dd7.jpg?v=1733212651",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-pixaplay-54-pic-3.jpg?v=1733210534",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-pixaplay-54-pic-4.jpg?v=1733210534"
    ],
    "isFeatured": false,
    "isNewArrival": false,
    "isBestSeller": false
  },
  {
    "title": "Zeb PixaPlay 55 Smart LED Projector",
    "sku": "ZEB-ZEB-PIXAPLAY-55",
    "brand": "Zebronics",
    "categorySlug": "projectors",
    "hsnCode": "85286200",
    "productType": "simple",
    "price": "33999",
    "salePrice": null,
    "stock": 10,
    "description": "Zeb PixaPlay 55 LED projector (1920 x 1080 FHD, 10000 Lumens). Official Zebronics India model featuring long-life LED lamp, multi-port connectivity, and built-in speaker.",
    "attrs": {
      "Brand": "Zebronics",
      "Screen size": "152-381cm",
      "Native Resolution": "1920 x 1080 FHD",
      "Max. Supported Resolution": "1080p (Max.)",
      "RAM": "1 GB",
      "Core Processor": "Quad Core Processor",
      "Storage (ROM)": "8 GB",
      "Android Version": "9.0",
      "Wi-Fi Connectivity": "Dual band Connectivity (2.4GHz & 5GHz)",
      "Bluetooth Version": "v5.0",
      "Lamp Lifespan": "50,000h",
      "Brightness": "10000 Lumens",
      "Contrast ratio": "1000:1",
      "Projection Distance": "1.7m - 4.0m",
      "Port Interface": "AV IN, AUX OUT, USB, HDMI x 2, mSD",
      "Product Dimension (W x D x H)": "25.5 x 20.5 x 10.5 cm (W x D x H)",
      "Net. weight": "1.7kg",
      "Warranty": "1 Year Zebronics India Official Warranty"
    },
    "tags": [
      "zebronics",
      "projector",
      "led-projector",
      "zeb-pixaplay-55"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/zeb-pixaplay-55-pic1.jpg?v=1717845375",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/zeb-pixaplay-55-pic2.jpg?v=1717845387",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/zeb-pixaplay-55-pic3_0ea1bd12-59bd-4009-a44a-5f5e3882caa4.jpg?v=1756365645",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/zeb-pixaplay-55-pic4.jpg?v=1756365645"
    ],
    "isFeatured": false,
    "isNewArrival": false,
    "isBestSeller": false
  },
  {
    "title": "Zeb PixaPlay 58 Smart LED Projector",
    "sku": "ZEB-ZEB-PIXAPLAY-58",
    "brand": "Zebronics",
    "categorySlug": "projectors",
    "hsnCode": "85286200",
    "productType": "simple",
    "price": "33299",
    "salePrice": null,
    "stock": 10,
    "description": "Zeb PixaPlay 58 LED projector (1920 x 1080 FHD, 12000 Lumens). Official Zebronics India model featuring long-life LED lamp, multi-port connectivity, and built-in speaker.",
    "attrs": {
      "Brand": "Zebronics",
      "Screen size": "127-533cm",
      "Native Resolution": "1920 x 1080 FHD",
      "RAM": "1GB",
      "Core Processor": "Quad core processor",
      "Android Version": "9.0",
      "Wi-Fi Connectivity": "Dual band connectivity (2.4GHz & 5GHz)",
      "Bluetooth version": "v5.0",
      "Brightness": "12000 Lumens",
      "Contrast ratio": "1500:1",
      "Projection Distance": "1.8m - 7.0m",
      "Port Interface": "AV IN,AUX OUT,USB x 2,HDMI x 3",
      "Product Dimension (W x D x H)": "25.5 x 19.8 x 10.6 cm",
      "Net. weight": "1.9kg",
      "Warranty": "1 Year Zebronics India Official Warranty"
    },
    "tags": [
      "zebronics",
      "projector",
      "led-projector",
      "zeb-pixaplay-58"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-pixaplay58-pic1.jpg?v=1717850548",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-pixaplay58-pic2.jpg?v=1717850561",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-pixaplay58-pic3_cf039906-8e8f-4d37-88e9-9a7d1c7f0aab.jpg?v=1756367081",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/Zeb-pixaplay58-pic4.jpg?v=1756367081"
    ],
    "isFeatured": false,
    "isNewArrival": false,
    "isBestSeller": false
  },
  {
    "title": "Zeb PixaPlay 59 Smart LED Projector",
    "sku": "ZEB-ZEB-PIXAPLAY-59",
    "brand": "Zebronics",
    "categorySlug": "projectors",
    "hsnCode": "85286200",
    "productType": "simple",
    "price": "57599",
    "salePrice": null,
    "stock": 10,
    "description": "Zeb PixaPlay 59 LED projector (1920 x 1080 FHD, 20000 lumens). Official Zebronics India model featuring long-life LED lamp, multi-port connectivity, and built-in speaker.",
    "attrs": {
      "Brand": "Zebronics",
      "Screen size": "152.4 - 508cm",
      "Native Resolution": "1920 x 1080 FHD",
      "Android Version": "9",
      "RAM": "1 GB",
      "Core Processor": "Quad core processor",
      "Storage (ROM)": "32 GB",
      "Wi-Fi Connectivity": "Dual band Connectivity (2.4GHz & 5GHz)",
      "Bluetooth version": "v5.0",
      "Brightness": "20000 lumens",
      "Contrast ratio": "1000:1",
      "Projection Distance": "1.8m - 6m",
      "Port Interface": "HDMI x2",
      "Product Dimension (W x D x H)": "28 x 29x 18 cm",
      "Net. weight": "4.07Kg",
      "Warranty": "1 Year Zebronics India Official Warranty"
    },
    "tags": [
      "zebronics",
      "projector",
      "led-projector",
      "zeb-pixaplay-59"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/zeb-pixaplay59-pic1.jpg?v=1729573046",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/zeb-pixaplay59-pic2.jpg?v=1729573046",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/zeb-pixaplay59-pic3.jpg?v=1729573046",
      "https://cdn.shopify.com/s/files/1/0356/9850/7909/files/zeb-pixaplay59-pic4.jpg?v=1729573046"
    ],
    "isFeatured": false,
    "isNewArrival": false,
    "isBestSeller": false
  }
];

async function seedAdditionalCatalog() {
  logger.info('🌱 Starting standalone seed: Instax Cameras, External HDDs (Toshiba/WD/Seagate), SanDisk SSDs, Zebronics Projectors...');

  // 0. Ensure schema columns from migration 0025 exist cleanly even if db:migrate hasn't run yet
  await pool.query(`
    ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "product_type" varchar(20) DEFAULT 'simple' NOT NULL;
    ALTER TABLE "product_variants" ADD COLUMN IF NOT EXISTS "image" varchar(2048);
    UPDATE "products" p
    SET "product_type" = 'variable'
    WHERE p."product_type" = 'simple'
      AND EXISTS (SELECT 1 FROM "product_options" po WHERE po."product_id" = p."id");
  `);

  // 1. Ensure parent main categories & minimum necessary subcategories exist cleanly
  const requiredParents = [
    {
      name: 'Cameras',
      slug: 'cameras',
      description: 'Mirrorless, DSLR, compact, cinema, medium format, and instant cameras',
      bannerImage: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=1200',
    },
    {
      name: 'Camera Accessories & Media',
      slug: 'camera-accessories-media',
      description: 'Storage drives, SSDs, memory cards, batteries, lighting, tripods, microphones, and projectors',
      bannerImage: 'https://images.unsplash.com/photo-1542038784456-1ea8e935640e?w=1200',
    },
  ];

  const requiredSubCategories = [
    {
      name: 'Instant & Hybrid Cameras',
      slug: 'instant-cameras',
      parentSlug: 'cameras',
      description: 'Analog instant film cameras and hybrid digital/instant cameras',
      bannerImage: 'https://images.unsplash.com/photo-1519638831568-d9897f54ed69?w=1200',
    },
    {
      name: 'External Hard Drives',
      slug: 'external-hard-drives',
      parentSlug: 'camera-accessories-media',
      description: 'Portable and desktop USB external hard drives from Toshiba, Western Digital, and Seagate for photo & video backup',
      bannerImage: 'https://images.unsplash.com/photo-1588508065123-287b28e013da?w=1200',
    },
    {
      name: 'Internal & External SSDs',
      slug: 'ssds',
      parentSlug: 'camera-accessories-media',
      description: 'High-speed portable NVMe, SATA III, and M.2 PCIe Gen 4.0 solid state drives from SanDisk',
      bannerImage: 'https://images.unsplash.com/photo-1628191010210-a59de33e5941?w=1200',
    },
    {
      name: 'Projectors',
      slug: 'projectors',
      parentSlug: 'camera-accessories-media',
      description: 'Smart LED, Full HD, 4K-supported, and portable home cinema projectors from Zebronics',
      bannerImage: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=1200',
    },
  ];

  for (const parent of requiredParents) {
    await db.insert(categories).values(parent).onConflictDoNothing();
  }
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

  // Verify the 2 existing Instax products are untouched
  for (const existingId of PRESERVED_EXISTING_INSTAX_IDS) {
    const [row] = await db.select({ id: products.id, title: products.title }).from(products).where(eq(products.id, existingId)).limit(1);
    if (row) {
      logger.info(`🛡️  Preserving existing Instax product untouched: ${row.title} (${row.id})`);
    }
  }

  let barcodeSeq = 890202700001;
  const nextBarcode = () => String(barcodeSeq++);

  let insertedProducts = 0;
  let skippedExisting = 0;
  let insertedVariants = 0;

  for (const item of RAW_PRODUCTS) {
    const cat = categoryBySlug.get(item.categorySlug);
    if (!cat) {
      throw new Error(`Missing target category slug "${item.categorySlug}" for "${item.title}"`);
    }

    const slug = slugify(`${item.title}-${item.sku}`);
    const [existingBySku] = await db.select({ id: products.id }).from(products).where(eq(products.sku, item.sku)).limit(1);
    const [existingBySlug] = await db.select({ id: products.id }).from(products).where(eq(products.slug, slug)).limit(1);

    if (existingBySku || existingBySlug) {
      skippedExisting++;
      nextBarcode();
      continue;
    }

    const parentBarcode = nextBarcode();

    await db.transaction(async (tx) => {
      const [insertedProduct] = await tx
        .insert(products)
        .values({
          title: item.title,
          slug,
          sku: item.sku,
          barcode: parentBarcode,
          description: item.description,
          price: item.price,
          salePrice: item.salePrice,
          stock: item.stock,
          lowStockThreshold: 5,
          images: item.images,
          tags: item.tags,
          attributes: toAttrs(item.attrs),
          brand: item.brand,
          hsnCode: item.hsnCode,
          gstRateBps: 1800,
          productType: item.productType,
          categoryId: cat.id,
          isActive: true,
          isFeatured: item.isFeatured,
          isNewArrival: item.isNewArrival,
          isBestSeller: item.isBestSeller,
        })
        .returning();

      insertedProducts++;

      if (item.productType === 'simple' || !item.options || !item.variants || item.variants.length === 0) {
        const priceMinor = Math.round(Number(insertedProduct.price) * 100);
        const salePriceMinor = insertedProduct.salePrice ? Math.round(Number(insertedProduct.salePrice) * 100) : null;
        await tx
          .insert(productVariants)
          .values({
            productId: insertedProduct.id,
            sku: insertedProduct.sku,
            barcode: parentBarcode,
            price: insertedProduct.price,
            salePrice: insertedProduct.salePrice,
            priceMinor,
            salePriceMinor,
            stockQuantity: insertedProduct.stock,
            lowStockThreshold: 5,
            image: null,
            isActive: true,
            optionCombinationKey: 'default',
          })
          .onConflictDoNothing();
        insertedVariants++;
        return;
      }

      // Variable product: insert options + option values + selectable variants + mappings
      const labelToIds = new Map<string, { optionId: string; valueId: string }>();

      for (let i = 0; i < item.options.length; i++) {
        const opt = item.options[i];
        const [insertedOpt] = await tx
          .insert(productOptions)
          .values({
            productId: insertedProduct.id,
            name: opt.name,
            normalizedKey: opt.name.trim().toLowerCase().replace(/\s+/g, '-'),
            displayOrder: i,
          })
          .returning();

        for (let j = 0; j < opt.values.length; j++) {
          const val = opt.values[j];
          const [insertedVal] = await tx
            .insert(productOptionValues)
            .values({
              optionId: insertedOpt.id,
              label: val.label,
              normalizedValue: val.label.trim().toLowerCase().replace(/\s+/g, '-'),
              displayOrder: j,
              colorSwatch: val.colorSwatch ?? null,
            })
            .returning();

          labelToIds.set(`${opt.name.toLowerCase()}:::${val.label.toLowerCase()}`, {
            optionId: insertedOpt.id,
            valueId: insertedVal.id,
          });
        }
      }

      for (const v of item.variants) {
        const [existingVarSku] = await tx
          .select({ id: productVariants.id })
          .from(productVariants)
          .where(and(eq(productVariants.sku, v.sku)))
          .limit(1);
        const safeSku = existingVarSku ? `${v.sku}-${insertedProduct.id.slice(0, 6)}`.slice(0, 100) : v.sku;

        const [insertedVar] = await tx
          .insert(productVariants)
          .values({
            productId: insertedProduct.id,
            sku: safeSku,
            barcode: nextBarcode(),
            price: v.price,
            salePrice: v.salePrice,
            priceMinor: Math.round(Number(v.price) * 100),
            salePriceMinor: v.salePrice ? Math.round(Number(v.salePrice) * 100) : null,
            stockQuantity: v.stockQuantity,
            lowStockThreshold: 5,
            image: v.image ?? null,
            isActive: true,
            optionCombinationKey: v.optionCombinationKey,
          })
          .returning();

        insertedVariants++;

        for (const pair of v.optionValueLabels) {
          const key = `${pair.optionName.toLowerCase()}:::${pair.valueLabel.toLowerCase()}`;
          const mapped = labelToIds.get(key);
          if (mapped) {
            await tx
              .insert(variantOptionValues)
              .values({
                variantId: insertedVar.id,
                optionId: mapped.optionId,
                optionValueId: mapped.valueId,
              })
              .onConflictDoNothing();
          }
        }
      }
    });
  }

  logger.info(
    `✅ Standalone seed complete: inserted ${insertedProducts} parent products (${insertedVariants} variants), skipped ${skippedExisting} already present.`,
  );
  await pool.end();
}

seedAdditionalCatalog().catch((err) => {
  logger.error('❌ Standalone seed failed:', err);
  process.exit(1);
});
