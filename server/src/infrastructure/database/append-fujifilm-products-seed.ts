/**
 * Standalone non-destructive seed script for verified Indian-market Fujifilm X India additions
 * sourced directly from the six official collections on https://fujifilmxindia.com/:
 *   1. X-Series Cameras (7 new eligible models; excludes & preserves existing X-H2, X-S20, X-T5, X-T50)
 *   2. GFX-Series Cameras (2 new eligible models; excludes & preserves existing GFX 100S II and Sold-Out / unpriced items)
 *   3. XF / XC Lenses (26 new in-stock models; excludes & preserves 6 existing DB XF lenses and Sold-Out lenses)
 *   4. GF Teleconverter (1 in-stock converter; excludes 19 Sold-Out GF lenses)
 *   5. Fujinon Binoculars (6 in-stock optical/IS models; excludes 1 Sold-Out model)
 *   6. Fujifilm Accessories (3 in-stock accessories; excludes existing FUJI-NP-W235 & Sold-Out accessories)
 *
 * Strictly non-destructive & standalone:
 * - Zero edits to existing Fujifilm records, seed.ts registration, or package.json scripts
 * - Reuses existing main categories & subcategories; creates only the missing 'binoculars' subcategory
 *   under 'camera-accessories-media' via ON CONFLICT DO NOTHING
 * - Idempotent across repeated executions
 *
 * Run independently from server/:
 *   npx tsx src/infrastructure/database/append-fujifilm-products-seed.ts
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

const PRESERVED_EXISTING_FUJIFILM_SKUS = [
  'FUJI-XH2-BODY',
  'FUJI-XS20-BODY',
  'FUJI-XT5-BODY-BLK',
  'FUJI-XT50-15-45-KIT',
  'FUJI-GFX-100S-II',
  'FUJI-NP-W235',
  'FUJI-INSTAX-MINI-FILM-20',
  'FUJINON-XF-16-55-F28',
  'FUJINON-XF-18-120-PZ',
  'FUJINON-XF-33-F14',
  'FUJINON-XF-50-140-F28',
  'FUJINON-XF-56-F12-WR',
  'FUJINON-XF-70-300-OIS',
];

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

const RAW_FUJIFILM_PRODUCTS: ProductSeedSpec[] = [
  {
    "title": "Fujifilm X-M5 APS-C Mirrorless Creator Camera",
    "sku": "FUJI-X-M5",
    "brand": "Fujifilm",
    "categorySlug": "aps-c-mirrorless-cameras",
    "hsnCode": "85258900",
    "productType": "variable",
    "price": "83999",
    "salePrice": "78000",
    "stock": 48,
    "description": "The Fujifilm X-M5 is a compact and lightweight mirrorless camera designed for everyday creators, offering high-quality photos and advanced video capabilities in a portable body. It features a 26.1MP sensor, AI-powered autofocus, and up to 6.2K video recording, making it ideal for both beginners and content creators who want professional results on the go.",
    "attrs": {
      "Sensor": "26.1MP APS-C X-Trans CMOS 4",
      "Processor": "X-Processor 5",
      "Mount": "Fujifilm X-Mount",
      "Video": "6.2K/30p & 4K/60p 10-bit",
      "Warranty": "2 Years Fujifilm India Official Warranty"
    },
    "tags": [
      "fujifilm",
      "x-series",
      "x-m5",
      "mirrorless",
      "vlog-camera",
      "aps-c"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/X-M5_front_XC15-45_silver.jpg?v=1780381808",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/X-M5_TG-BT1_open_front.png?v=1768234118",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/X-M5_front_CMOS_silver_fd96c3b6-11d8-46d8-bf7c-7e5dbc60862e.png?v=1773054530",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/X-M5_front_CMOS_black_cad9d5f7-5cb3-4dfe-9e6b-98b18dca1fd1.png?v=1772998577"
    ],
    "options": [
      {
        "name": "Color",
        "values": [
          {
            "label": "Silver",
            "colorSwatch": "#d4d4d8"
          },
          {
            "label": "Black",
            "colorSwatch": "#1c1917"
          }
        ]
      },
      {
        "name": "Configuration",
        "values": [
          {
            "label": "Body"
          },
          {
            "label": "XC 15-45mm Lens"
          }
        ]
      }
    ],
    "variants": [
      {
        "sku": "FUJI-X-M5-SILVER-BODY",
        "price": "83999",
        "salePrice": "78000",
        "stockQuantity": 12,
        "image": "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/X-M5_front_CMOS_silver_fd96c3b6-11d8-46d8-bf7c-7e5dbc60862e.png?v=1773054530",
        "optionCombinationKey": "color:silver|configuration:body",
        "optionValueLabels": [
          {
            "optionName": "Color",
            "valueLabel": "Silver"
          },
          {
            "optionName": "Configuration",
            "valueLabel": "Body"
          }
        ]
      },
      {
        "sku": "FUJI-X-M5-SILVER-XC-15-45MM-LEN",
        "price": "94999",
        "salePrice": "88000",
        "stockQuantity": 12,
        "image": "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/X-M5_front_XC15-45_silver.jpg?v=1780381808",
        "optionCombinationKey": "color:silver|configuration:xc-15-45mm-lens",
        "optionValueLabels": [
          {
            "optionName": "Color",
            "valueLabel": "Silver"
          },
          {
            "optionName": "Configuration",
            "valueLabel": "XC 15-45mm Lens"
          }
        ]
      },
      {
        "sku": "FUJI-X-M5-BLACK-BODY",
        "price": "83999",
        "salePrice": "78000",
        "stockQuantity": 12,
        "image": "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/X-M5_front_CMOS_black.png?v=1771333048",
        "optionCombinationKey": "color:black|configuration:body",
        "optionValueLabels": [
          {
            "optionName": "Color",
            "valueLabel": "Black"
          },
          {
            "optionName": "Configuration",
            "valueLabel": "Body"
          }
        ]
      },
      {
        "sku": "FUJI-X-M5-BLACK-XC-15-45MM-LEN",
        "price": "94999",
        "salePrice": "88000",
        "stockQuantity": 12,
        "image": "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/X-M5_front_XC15-45_black.png?v=1768234118",
        "optionCombinationKey": "color:black|configuration:xc-15-45mm-lens",
        "optionValueLabels": [
          {
            "optionName": "Color",
            "valueLabel": "Black"
          },
          {
            "optionName": "Configuration",
            "valueLabel": "XC 15-45mm Lens"
          }
        ]
      }
    ],
    "isFeatured": true,
    "isNewArrival": true,
    "isBestSeller": true
  },
  {
    "title": "Fujifilm X100VI 40.2MP Compact Digital Camera with Fixed 23mm f/2 Lens",
    "sku": "FUJI-X100VI",
    "brand": "Fujifilm",
    "categorySlug": "compact-vlog-cameras",
    "hsnCode": "85258900",
    "productType": "variable",
    "price": "214999",
    "salePrice": "199999",
    "stock": 24,
    "description": "Enjoy photography in its purest form with Fujifilm’s X100 Series digital cameras. Using a timeless dial-based design, passed down from model to model, the stunning 6th-generation X100VI offers an indulgent, tactile image-making experience",
    "attrs": {
      "Sensor": "40.2MP APS-C X-Trans CMOS 5 HR",
      "Lens": "Fixed Fujinon 23mm f/2 (35mm Eq.)",
      "Stabilization": "6.0-Stop 5-Axis IBIS",
      "FilmSimulations": "20 Film Simulations w/ RELA Ace",
      "Warranty": "2 Years Fujifilm India Official Warranty"
    },
    "tags": [
      "fujifilm",
      "x100vi",
      "x-series",
      "compact-camera",
      "street-photography"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/X100__front_Silver.png?v=1788867634",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/X100__front_Black_ec56a918-be62-4c02-af05-1f1f6f1c9199.png?v=1773036772",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/X100__bottom_Silver.png?v=1773036772",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/X100__leftSide_Black.png?v=1773036772"
    ],
    "options": [
      {
        "name": "Color",
        "values": [
          {
            "label": "Silver",
            "colorSwatch": "#d4d4d8"
          },
          {
            "label": "Black",
            "colorSwatch": "#1c1917"
          }
        ]
      }
    ],
    "variants": [
      {
        "sku": "FUJI-X100VI-SILVER",
        "price": "214999",
        "salePrice": "199999",
        "stockQuantity": 12,
        "image": "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/X100__front_Silver.png?v=1788867634",
        "optionCombinationKey": "color:silver",
        "optionValueLabels": [
          {
            "optionName": "Color",
            "valueLabel": "Silver"
          }
        ]
      },
      {
        "sku": "FUJI-X100VI-BLACK",
        "price": "214999",
        "salePrice": "199999",
        "stockQuantity": 12,
        "image": "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/X100__front_Black_ec56a918-be62-4c02-af05-1f1f6f1c9199.png?v=1773036772",
        "optionCombinationKey": "color:black",
        "optionValueLabels": [
          {
            "optionName": "Color",
            "valueLabel": "Black"
          }
        ]
      }
    ],
    "isFeatured": true,
    "isNewArrival": false,
    "isBestSeller": true
  },
  {
    "title": "Fujifilm X-T30 III APS-C Mirrorless Camera",
    "sku": "FUJI-X-T30-III",
    "brand": "Fujifilm",
    "categorySlug": "aps-c-mirrorless-cameras",
    "hsnCode": "85258900",
    "productType": "variable",
    "price": "102999",
    "salePrice": "95499",
    "stock": 60,
    "description": "A lightweight mirrorless camera that blends classic design with modern performance. Capture stunning photos with Fujifilm’s renowned color science and fast, responsive shooting.",
    "attrs": {
      "Mount": "Fujifilm X-Mount (APS-C)",
      "Style": "Compact Rangefinder / SLR Dial Ergonomics",
      "FilmSimulations": "Built-in Film Simulation Modes",
      "Warranty": "2 Years Fujifilm India Official Warranty"
    },
    "tags": [
      "fujifilm",
      "x-t30-iii",
      "x-series",
      "mirrorless",
      "aps-c"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/X-T30__front_XC13-33_silver.jpg?v=1780387060",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/X-T30__top_XC13-33_black.png?v=1772998793",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/X-T30__side_USB_XC15-45_black.png?v=1772998793",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/X-T30__back_black_6273ee8c-cd12-4769-8ebe-1eb6b04f9a75.png?v=1766995133"
    ],
    "options": [
      {
        "name": "Color",
        "values": [
          {
            "label": "Silver",
            "colorSwatch": "#d4d4d8"
          },
          {
            "label": "Charcoal",
            "colorSwatch": "#3f3f46"
          },
          {
            "label": "Black",
            "colorSwatch": "#1c1917"
          }
        ]
      },
      {
        "name": "Configuration",
        "values": [
          {
            "label": "Body"
          },
          {
            "label": "XC 13-33mm lens"
          }
        ]
      }
    ],
    "variants": [
      {
        "sku": "FUJI-X-T30-III-SILVER-BODY",
        "price": "102999",
        "salePrice": "95499",
        "stockQuantity": 12,
        "image": "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/X-T30__front_CMOS_silver.png?v=1772998793",
        "optionCombinationKey": "color:silver|configuration:body",
        "optionValueLabels": [
          {
            "optionName": "Color",
            "valueLabel": "Silver"
          },
          {
            "optionName": "Configuration",
            "valueLabel": "Body"
          }
        ]
      },
      {
        "sku": "FUJI-X-T30-III-SILVER-XC-13-33MM-LEN",
        "price": "119999",
        "salePrice": "111499",
        "stockQuantity": 12,
        "image": "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/X-T30__front_XC13-33_silver.jpg?v=1780387060",
        "optionCombinationKey": "color:silver|configuration:xc-13-33mm-lens",
        "optionValueLabels": [
          {
            "optionName": "Color",
            "valueLabel": "Silver"
          },
          {
            "optionName": "Configuration",
            "valueLabel": "XC 13-33mm lens"
          }
        ]
      },
      {
        "sku": "FUJI-X-T30-III-CHARCOAL-BODY",
        "price": "102999",
        "salePrice": "95499",
        "stockQuantity": 12,
        "image": "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/X-T30__front_CMOS_chacoalSilver.png?v=1772998793",
        "optionCombinationKey": "color:charcoal|configuration:body",
        "optionValueLabels": [
          {
            "optionName": "Color",
            "valueLabel": "Charcoal"
          },
          {
            "optionName": "Configuration",
            "valueLabel": "Body"
          }
        ]
      },
      {
        "sku": "FUJI-X-T30-III-BLACK-BODY",
        "price": "102999",
        "salePrice": "95499",
        "stockQuantity": 12,
        "image": "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/X-T30__front_CMOS_black.png?v=1772998793",
        "optionCombinationKey": "color:black|configuration:body",
        "optionValueLabels": [
          {
            "optionName": "Color",
            "valueLabel": "Black"
          },
          {
            "optionName": "Configuration",
            "valueLabel": "Body"
          }
        ]
      },
      {
        "sku": "FUJI-X-T30-III-BLACK-XC-13-33MM-LEN",
        "price": "119999",
        "salePrice": "111499",
        "stockQuantity": 12,
        "image": "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/X-T30__front_XC13-33_black.png?v=1772998793",
        "optionCombinationKey": "color:black|configuration:xc-13-33mm-lens",
        "optionValueLabels": [
          {
            "optionName": "Color",
            "valueLabel": "Black"
          },
          {
            "optionName": "Configuration",
            "valueLabel": "XC 13-33mm lens"
          }
        ]
      }
    ],
    "isFeatured": false,
    "isNewArrival": true,
    "isBestSeller": true
  },
  {
    "title": "Fujifilm X-E5 Rangefinder-Style APS-C Mirrorless Camera",
    "sku": "FUJI-X-E5",
    "brand": "Fujifilm",
    "categorySlug": "aps-c-mirrorless-cameras",
    "hsnCode": "85258900",
    "productType": "variable",
    "price": "159999",
    "salePrice": "148999",
    "stock": 36,
    "description": "A sleek, rangefinder-style camera crafted for everyday storytelling. Compact yet powerful, it offers premium image quality with intuitive controls for a seamless shooting experience.",
    "attrs": {
      "Mount": "Fujifilm X-Mount (APS-C)",
      "Style": "Rangefinder-Style Compact Mirrorless",
      "Viewfinder": "Offset Electronic Viewfinder",
      "Warranty": "2 Years Fujifilm India Official Warranty"
    },
    "tags": [
      "fujifilm",
      "x-e5",
      "x-series",
      "rangefinder",
      "mirrorless",
      "aps-c"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/X-E5_front_XF23F2_8_silver.jpg?v=1772998704",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/X-E5_front_CMOS_silver_c65b9b0e-e278-4f42-9137-8cdf8b71c82f.jpg?v=1765346115",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/X-E5_front_CMOS_black.png?v=1772998704",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/X-E5_side_USB_XF16-50_black.jpg?v=1772998704"
    ],
    "options": [
      {
        "name": "Color",
        "values": [
          {
            "label": "Silver",
            "colorSwatch": "#d4d4d8"
          },
          {
            "label": "Black",
            "colorSwatch": "#1c1917"
          }
        ]
      },
      {
        "name": "Configuration",
        "values": [
          {
            "label": "Body"
          },
          {
            "label": "with XF 23mm f/2.8 R WR Lens"
          }
        ]
      }
    ],
    "variants": [
      {
        "sku": "FUJI-X-E5-SILVER-BODY",
        "price": "159999",
        "salePrice": "148999",
        "stockQuantity": 12,
        "image": "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/X-E5_front_CMOS_silver_c65b9b0e-e278-4f42-9137-8cdf8b71c82f.jpg?v=1765346115",
        "optionCombinationKey": "color:silver|configuration:body",
        "optionValueLabels": [
          {
            "optionName": "Color",
            "valueLabel": "Silver"
          },
          {
            "optionName": "Configuration",
            "valueLabel": "Body"
          }
        ]
      },
      {
        "sku": "FUJI-X-E5-SILVER-WITH-XF-23MM-F",
        "price": "182999",
        "salePrice": "169999",
        "stockQuantity": 12,
        "image": "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/X-E5_front_XF23F2_8_silver.jpg?v=1772998704",
        "optionCombinationKey": "color:silver|configuration:with-xf-23mm-f-2-8-r-wr-lens",
        "optionValueLabels": [
          {
            "optionName": "Color",
            "valueLabel": "Silver"
          },
          {
            "optionName": "Configuration",
            "valueLabel": "with XF 23mm f/2.8 R WR Lens"
          }
        ]
      },
      {
        "sku": "FUJI-X-E5-BLACK-WITH-XF-23MM-F",
        "price": "182999",
        "salePrice": "169999",
        "stockQuantity": 12,
        "image": "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/X-E5_front_XF23F2_8_hood_black.jpg?v=1765346115",
        "optionCombinationKey": "color:black|configuration:with-xf-23mm-f-2-8-r-wr-lens",
        "optionValueLabels": [
          {
            "optionName": "Color",
            "valueLabel": "Black"
          },
          {
            "optionName": "Configuration",
            "valueLabel": "with XF 23mm f/2.8 R WR Lens"
          }
        ]
      }
    ],
    "isFeatured": true,
    "isNewArrival": true,
    "isBestSeller": false
  },
  {
    "title": "Fujifilm X half Vertical Compact Digital Camera",
    "sku": "FUJI-X-HALF",
    "brand": "Fujifilm",
    "categorySlug": "compact-vlog-cameras",
    "hsnCode": "85258900",
    "productType": "variable",
    "price": "76999",
    "salePrice": "71499",
    "stock": 24,
    "description": "Make time for your photography with X half – a camera dedicated to distraction-free creativity. A default vertical format, 2-in-1 imagery, and Fujifilm’s legendary color reproduction all in a compact body, X half combines a classic image-making experience with a fresh way to share your vision. Alongside Fujifilm’s unique Film Simulation modes, X half adds new creative opportunities with film-inspired filters. It’s never been easier to make your mark on eve",
    "attrs": {
      "Format": "Half-Frame Inspired Vertical Digital Camera",
      "Features": "2-in-1 Diptych Mode & Optical Viewfinder",
      "Warranty": "2 Years Fujifilm India Official Warranty"
    },
    "tags": [
      "fujifilm",
      "x-half",
      "compact-camera",
      "half-frame",
      "x-series"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/X-half_front_Silver-scaled_7b53b03b-0401-4e36-a450-0058d26a42ef.webp?v=1777453316",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/X-half_front_Black-scaled.webp?v=1777453298",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/Xhalf_leftdiagonal_Black.png?v=1773651531",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/Xhalf_rightdiagonal_Silver.png?v=1773651531"
    ],
    "options": [
      {
        "name": "Color",
        "values": [
          {
            "label": "Silver",
            "colorSwatch": "#d4d4d8"
          },
          {
            "label": "Charcoal Silver",
            "colorSwatch": "#52525b"
          }
        ]
      }
    ],
    "variants": [
      {
        "sku": "FUJI-X-HALF-SILVER",
        "price": "76999",
        "salePrice": "71499",
        "stockQuantity": 12,
        "image": "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/X-half_front_Silver-scaled_7b53b03b-0401-4e36-a450-0058d26a42ef.webp?v=1777453316",
        "optionCombinationKey": "color:silver",
        "optionValueLabels": [
          {
            "optionName": "Color",
            "valueLabel": "Silver"
          }
        ]
      },
      {
        "sku": "FUJI-X-HALF-CHARCOAL-SILVER",
        "price": "76999",
        "salePrice": "71499",
        "stockQuantity": 12,
        "image": "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/X-half_front_Charcoal-Silver-scaled_9ae1a614-ac78-46f7-b9a1-0ad27301066b.webp?v=1777453331",
        "optionCombinationKey": "color:charcoal-silver",
        "optionValueLabels": [
          {
            "optionName": "Color",
            "valueLabel": "Charcoal Silver"
          }
        ]
      }
    ],
    "isFeatured": false,
    "isNewArrival": true,
    "isBestSeller": false
  },
  {
    "title": "Fujifilm X-T6 Mirrorless Camera with XF 16-50mm f/2.8-4.8 R LM WR Lens (Black)",
    "sku": "FUJI-X-T6-1650-BLK",
    "brand": "Fujifilm",
    "categorySlug": "aps-c-mirrorless-cameras",
    "hsnCode": "85258900",
    "productType": "simple",
    "price": "289999",
    "salePrice": "269999",
    "stock": 15,
    "description": "One of X-T6’s defining features is its 40.2-megapixel sensor. Delivering stunning detail and rich image data, it accurately recreates the subtle details of a fleeting moment with exceptional precision.",
    "attrs": {
      "Sensor": "40.2MP X-Trans CMOS APS-C",
      "IncludedLens": "Fujinon XF 16-50mm f/2.8-4.8 R LM WR",
      "Mount": "Fujifilm X-Mount",
      "Color": "Black",
      "Warranty": "2 Years Fujifilm India Official Warranty"
    },
    "tags": [
      "fujifilm",
      "x-t6",
      "x-series",
      "40mp",
      "mirrorless",
      "kit"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/X-T6_front_CMOS_silver.jpg?v=1797228607",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/X-T6_back_silver.jpg?v=1797228498",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/X-T6_sideUSB_close_black.jpg?v=1797228590",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/X-T6_bottom_black.jpg?v=1797228589"
    ],
    "isFeatured": true,
    "isNewArrival": true,
    "isBestSeller": false
  },
  {
    "title": "Fujifilm X-H2S Stacked APS-C Mirrorless Camera (Body Only)",
    "sku": "FUJI-XH2S-BODY",
    "brand": "Fujifilm",
    "categorySlug": "aps-c-mirrorless-cameras",
    "hsnCode": "85258900",
    "productType": "simple",
    "price": "239999",
    "salePrice": "223000",
    "stock": 15,
    "description": "Fujifilm X-h2s- Fast and light to the limit. Go beyond your imagination. Fujifilm X-H2s – As the latest model of the “X series”, it is a flagship model equipped with a newly developed back-illuminated laminated sensor and high-speed image processing engine and demonstrates the highest performance in the history of the “X series” for both still image and video shooting. Fujifilm X-H2s – Achieves high-performance AF that enables blackout-free high-speed cont",
    "attrs": {
      "Sensor": "26.1MP Stacked X-Trans CMOS 5 HS",
      "Processor": "X-Processor 5",
      "BurstRate": "Up to 40 fps Electronic Shutter",
      "Video": "6.2K/30p & 4K/120p Apple ProRes Internal",
      "Stabilization": "7.0-Stop 5-Axis IBIS",
      "Warranty": "2 Years Fujifilm India Official Warranty"
    },
    "tags": [
      "fujifilm",
      "x-h2s",
      "x-series",
      "stacked-cmos",
      "sports",
      "cinema"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/X-H2S_front_CMOS_da897f17-9f7d-41b1-ac57-fcda98016de4.png?v=1772997195",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/X-H2S_left_diagonal_XF16-80mm.png?v=1772997195",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/X-H2S_back_diagonalunder_batteryOpen.png?v=1772997195",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/X-H2S_back_fan.png?v=1772997195"
    ],
    "isFeatured": true,
    "isNewArrival": false,
    "isBestSeller": false
  },
  {
    "title": "Fujifilm GFX 100 II Large Format Mirrorless Camera (Body Only)",
    "sku": "FUJI-GFX-100-II",
    "brand": "Fujifilm",
    "categorySlug": "medium-format-cameras",
    "hsnCode": "85258900",
    "productType": "simple",
    "price": "929999",
    "salePrice": "836999",
    "stock": 15,
    "description": "New beginnings don’t start with taking new steps, they start with moving in new directions. And every new GFX System camera has taken a direction that has redefined what it means to be More Than Full Frame. From its unparalleled image quality, to its overall mobility, the boundaries of large format imaging have continually been reimagined with every new iteration. GFX100 II continues this tradition by bringing unprecedented high-speed performance, expanded",
    "attrs": {
      "Sensor": "102MP GFX CMOS II HS Large Format (43.8 x 32.9mm)",
      "Processor": "X-Processor 5",
      "Mount": "Fujifilm G-Mount",
      "Video": "8K/30p & 4K/60p 4:2:2 10-bit ProRes",
      "Stabilization": "8.0-Stop 5-Axis IBIS",
      "Warranty": "2 Years Fujifilm India Official Warranty"
    },
    "tags": [
      "fujifilm",
      "gfx",
      "gfx-100-ii",
      "medium-format",
      "102mp",
      "large-format"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/GFX100__frontNanameUE_GF50mm.png?v=1772993148",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/GFX100__leftNanameUP_EVF-TL1_00.png?v=1772993148",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/GFX100__top_GF55mmF1_7.png?v=1772993148",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/GFX100S_back_diagonal_LCD45tilt_317040bb-ffa8-432a-9ada-abcde16aeb98.png?v=1772993148"
    ],
    "isFeatured": true,
    "isNewArrival": false,
    "isBestSeller": false
  },
  {
    "title": "Fujifilm GFX100RF 102MP Large Format Compact Camera (Silver)",
    "sku": "FUJI-GFX100RF-SLV",
    "brand": "Fujifilm",
    "categorySlug": "medium-format-cameras",
    "hsnCode": "85258900",
    "productType": "simple",
    "price": "629999",
    "salePrice": "585899",
    "stock": 15,
    "description": "Large format photography has never been so portable. The compact, lightweight design of GFX100RF means its detail-rich 102-megapixel resolution can always be close at hand. With a precision-crafted aluminum body, tactile analog controls, and versatile aspect ratios, it brings creative joy to your hands, eyes, and heart.",
    "attrs": {
      "Sensor": "102MP GFX CMOS II Large Format",
      "Lens": "Fixed Fujinon 35mm f/4 (28mm Eq.)",
      "Color": "Silver",
      "Features": "Leaf Shutter & Built-in 4-Stop ND Filter",
      "Warranty": "2 Years Fujifilm India Official Warranty"
    },
    "tags": [
      "fujifilm",
      "gfx",
      "gfx100rf",
      "medium-format",
      "102mp",
      "compact"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/GFX100RF_front_silver_ac4af19d-ccd7-4452-8f1c-3b6e539ee945.png?v=1772993496",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/GFX100RF_top_silver.png?v=1765285359",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/GFX100RF_back_silver.png?v=1765285359",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/GFX100RF_frontDiagnal_silver.png?v=1765285358"
    ],
    "isFeatured": true,
    "isNewArrival": true,
    "isBestSeller": false
  },
  {
    "title": "Fujinon XC 50-230mm f/4.5-6.7 OIS II Lens",
    "sku": "FUJINON-XC50-230-F4-5-6-7-OIS-II",
    "brand": "Fujifilm",
    "categorySlug": "fujifilm-x-lenses",
    "hsnCode": "90021100",
    "productType": "simple",
    "price": "34999",
    "salePrice": "32500",
    "stock": 15,
    "description": "The XC50-230mm F4.5–6.7 OIS II is a lightweight telephoto zoom featuring advanced optics for clear, detailed images across long distances. With fast, silent autofocus and approximately 3.5-stop optical image stabilization, it delivers sharp, steady results for both stills and video when shooting handheld.",
    "attrs": {
      "Mount": "Fujifilm X-Mount (APS-C)",
      "LensType": "Zoom lens",
      "WeatherResistant": "Compact Lightweight Design",
      "Warranty": "2 Years Fujifilm India Official Warranty"
    },
    "tags": [
      "fujifilm",
      "fujinon",
      "x-mount",
      "zoom-lens",
      "xc50-230mmf4-5-6-7-ois-ii"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/Lens_50-230mm_Black_Front-II_24a9965c-96f5-4c96-a22f-e781b841f66f.png?v=1776688244",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/lense-28.png?v=1776688244",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/lens_50-230mm_Silver_Front_8e837814-4ec7-4bac-99a4-5d110df0ab12.png?v=1776688244"
    ],
    "isFeatured": false,
    "isNewArrival": false,
    "isBestSeller": false
  },
  {
    "title": "Fujinon XF 23mm f/2.8 R WR Lens (Black)",
    "sku": "FUJINON-XF23-F2-8-R-WR",
    "brand": "Fujifilm",
    "categorySlug": "fujifilm-x-lenses",
    "hsnCode": "90021100",
    "productType": "simple",
    "price": "44999",
    "salePrice": "41999",
    "stock": 15,
    "description": "Inspired by the iconic 23mm focal length that defined the first X Series camera, the XF23mmF2.8 R WR delivers a natural field of view in a compact, interchangeable design. With weather resistance, smooth autofocus, and high-resolution performance, it’s lightweight, discreet, and a pleasure to use for everyday photography.",
    "attrs": {
      "Mount": "Fujifilm X-Mount (APS-C)",
      "LensType": "Zoom lens",
      "WeatherResistant": "Yes (Weather Resistant)",
      "Warranty": "2 Years Fujifilm India Official Warranty"
    },
    "tags": [
      "fujifilm",
      "fujinon",
      "x-mount",
      "zoom-lens",
      "xf23mmf2-8-r-wr"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/lense-25.png?v=1773001454",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/XF23mmF2_8_lensFront_FUKAN_silver.png?v=1773001454",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/XF23mmF2_8_front_XPro3_black.png?v=1773001454",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/XF23mmF2_8_front_X-T50_black.png?v=1773001454"
    ],
    "isFeatured": false,
    "isNewArrival": true,
    "isBestSeller": false
  },
  {
    "title": "Fujinon XF 27mm f/2.8 R WR Lens",
    "sku": "FUJINON-XF27-F2-8-R-WR",
    "brand": "Fujifilm",
    "categorySlug": "fujifilm-x-lenses",
    "hsnCode": "90021100",
    "productType": "simple",
    "price": "40999",
    "salePrice": "38000",
    "stock": 15,
    "description": "The old saying goes that the best camera is always the one you have with you. Carrying big heavy lenses everywhere is unrealistic but so is using something that doesn’t give you the quality you need. The XF27mmF2.8 R WR is the ideal lens to take everywhere to satisfy your demand for high quality and portability.",
    "attrs": {
      "Mount": "Fujifilm X-Mount (APS-C)",
      "LensType": "Prime Lens",
      "WeatherResistant": "Yes (Weather Resistant)",
      "Warranty": "2 Years Fujifilm India Official Warranty"
    },
    "tags": [
      "fujifilm",
      "fujinon",
      "x-mount",
      "prime-lens",
      "xf27mmf2-8-r-wr"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/XF27mm__lensFront.png?v=1776688484",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/XF27mm__lens.png?v=1776688484",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/XF27mm__lensNANAME_noHood.png?v=1776688484",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/XF27mm__cap.png?v=1776688484"
    ],
    "isFeatured": false,
    "isNewArrival": false,
    "isBestSeller": true
  },
  {
    "title": "Fujinon XF 35mm f/1.4 R Lens",
    "sku": "FUJINON-XF35-F1-4-R",
    "brand": "Fujifilm",
    "categorySlug": "fujifilm-x-lenses",
    "hsnCode": "90021100",
    "productType": "simple",
    "price": "59999",
    "salePrice": "56000",
    "stock": 15,
    "description": "As one of the original X mount lenses, the XF35mmF1.4 R has captured countless numbers of precious moments over the years. This lens is at the heart of all XF lenses, it represents the philosophy they all share, and charms everyone that has the pleasure of using it.",
    "attrs": {
      "Mount": "Fujifilm X-Mount (APS-C)",
      "LensType": "Prime Lens",
      "WeatherResistant": "Compact Lightweight Design",
      "Warranty": "2 Years Fujifilm India Official Warranty"
    },
    "tags": [
      "fujifilm",
      "fujinon",
      "x-mount",
      "prime-lens",
      "xf35mmf1-4-r"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/xf35-1.png?v=1766495679",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/xf35-2.png?v=1766495679"
    ],
    "isFeatured": false,
    "isNewArrival": false,
    "isBestSeller": true
  },
  {
    "title": "Fujinon XC 35mm f/2 Lens",
    "sku": "FUJINON-XC35-F2",
    "brand": "Fujifilm",
    "categorySlug": "fujifilm-x-lenses",
    "hsnCode": "90021100",
    "productType": "simple",
    "price": "20999",
    "salePrice": "19500",
    "stock": 15,
    "description": "The FUJINON XC35mmF2 offers a classic 52mm equivalent view in an ultra-compact, lightweight 130g design. With a refined optical structure for sharp, crisp images, fast and near-silent autofocus, and smooth, creamy bokeh, it combines excellent portability with high-performance everyday shooting.",
    "attrs": {
      "Mount": "Fujifilm X-Mount (APS-C)",
      "LensType": "Prime Lens",
      "WeatherResistant": "Compact Lightweight Design",
      "Warranty": "2 Years Fujifilm India Official Warranty"
    },
    "tags": [
      "fujifilm",
      "fujinon",
      "x-mount",
      "prime-lens",
      "xc35mmf2"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/lense-29.png?v=1773002167",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/lens_XC35_2.png?v=1773002167"
    ],
    "isFeatured": false,
    "isNewArrival": false,
    "isBestSeller": true
  },
  {
    "title": "Fujinon XF 50mm f/2 R WR Lens (Black)",
    "sku": "FUJINON-XF50-F2-R-WR",
    "brand": "Fujifilm",
    "categorySlug": "fujifilm-x-lenses",
    "hsnCode": "90021100",
    "productType": "simple",
    "price": "48999",
    "salePrice": "45500",
    "stock": 15,
    "description": "The XF50mmF2 R WR is a mid-telephoto lens with a focal length equivalent to 76mm*1 that delivers the very best results from Fujifilm’s unique X-Trans CMOS sensor. Its compact and lightweight design features 9 elements in 7 groups, including one aspherical ED lens, and has an inner focusing system*2, driven by a stepping motor*3 for fast and silent autofocusing. Metal parts are used extensively on the exterior for a stylish, robust design with a premium fee",
    "attrs": {
      "Mount": "Fujifilm X-Mount (APS-C)",
      "LensType": "Prime Lens",
      "WeatherResistant": "Yes (Weather Resistant)",
      "Warranty": "2 Years Fujifilm India Official Warranty"
    },
    "tags": [
      "fujifilm",
      "fujinon",
      "x-mount",
      "prime-lens",
      "xf50mmf2-r-wr"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/lense-15.png?v=1772999759",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/5_823ceeaa-5029-4c9c-a28a-688cda0a9f41.png?v=1772999759",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/6_1aa19867-7498-40cb-8e27-e45ab747bf37.png?v=1772999759",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/7_177da7b4-8cf4-442c-8d0b-7568b5d72ef3.png?v=1772999759"
    ],
    "isFeatured": false,
    "isNewArrival": false,
    "isBestSeller": false
  },
  {
    "title": "Fujinon XF 23mm f/2 R WR Lens (Black)",
    "sku": "FUJINON-XF23-F2-R-WR",
    "brand": "Fujifilm",
    "categorySlug": "fujifilm-x-lenses",
    "hsnCode": "90021100",
    "productType": "simple",
    "price": "47999",
    "salePrice": "44500",
    "stock": 15,
    "description": "The XF23mmF2 R WR is a wide-angle lens with advanced image resolution, capable of drawing out the full performance of Fujifilm’s proprietary X-Trans CMOS sensor. It has a similar size and design flair of the existing XF35mmF2 R WR, to make up a stylish collection of compact lenses. The inner-focus AF system uses a stepping motor*1 to drive the focusing group of lens elements for silent and fast autofocus. The metal exterior gives a sense of premium quality",
    "attrs": {
      "Mount": "Fujifilm X-Mount (APS-C)",
      "LensType": "Prime Lens",
      "WeatherResistant": "Yes (Weather Resistant)",
      "Warranty": "2 Years Fujifilm India Official Warranty"
    },
    "tags": [
      "fujifilm",
      "fujinon",
      "x-mount",
      "prime-lens",
      "xf23mmf2-r-wr"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/lense-12.png?v=1772999233",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/lense-1.png?v=1772999233",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/XF23mmF2RWR_Black_X-Pro2_eef8e785-e243-44ae-819d-b3b93b5e13d7.png?v=1772999233",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/IncludedHood_121703a4-09de-46a0-a99a-2d29d846514b.png?v=1772999233"
    ],
    "isFeatured": false,
    "isNewArrival": false,
    "isBestSeller": true
  },
  {
    "title": "Fujinon XF 55-200mm f/3.5-4.8 R LM OIS Lens",
    "sku": "FUJINON-XF55-200-F3-5-4-8-R-LM-OIS",
    "brand": "Fujifilm",
    "categorySlug": "fujifilm-x-lenses",
    "hsnCode": "90021100",
    "productType": "simple",
    "price": "69999",
    "salePrice": "65000",
    "stock": 15,
    "description": "Highly Portable Telephoto Zoom Built with an optical design that offers a large maximum aperture, and a linear motor that delivers high-speed AF performance, while featuring the image stabilization function that allows the use of shutter speeds 5.0 stops slower. This is a lens you can trust even in the toughest of shooting conditions. Using high-performance glass lens elements throughout.",
    "attrs": {
      "Mount": "Fujifilm X-Mount (APS-C)",
      "LensType": "Zoom lens",
      "WeatherResistant": "Compact Lightweight Design",
      "Warranty": "2 Years Fujifilm India Official Warranty"
    },
    "tags": [
      "fujifilm",
      "fujinon",
      "x-mount",
      "zoom-lens",
      "xf55-200mmf3-5-4-8-r-lm-ois"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/6_a794ebb6-4a68-4455-969d-80444d57cddd.png?v=1776688353",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/9_96baab70-5281-4760-bca7-d7756f306bf6.png?v=1773000781",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/lense-21.png?v=1776688353",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/2_4602f892-c77b-42f1-b405-a034accca930.png?v=1776688353"
    ],
    "isFeatured": false,
    "isNewArrival": false,
    "isBestSeller": false
  },
  {
    "title": "Fujinon XF 18mm f/1.4 R LM WR Lens",
    "sku": "FUJINON-XF18-F1-4-R-LM-WR",
    "brand": "Fujifilm",
    "categorySlug": "fujifilm-x-lenses",
    "hsnCode": "90021100",
    "productType": "simple",
    "price": "103999",
    "salePrice": "96500",
    "stock": 15,
    "description": "Get up close and wide open with Fujifilm’s versatile FUJINON XF18mmF1.4 R LM WR, a professional, portable, and weather-resistant prime lens. With a focal length equivalent to 27mm, it’s the perfect choice for sprawling landscapes, the sights and sounds of the street, and everything else in between. Be ready for any creative outburst with lightning-fast autofocus, a wide F1.4 aperture, and unmatched optical design. XF18mmF1.4 R LM WR is ready to go wherever",
    "attrs": {
      "Mount": "Fujifilm X-Mount (APS-C)",
      "LensType": "Prime Lens",
      "WeatherResistant": "Yes (Weather Resistant)",
      "Warranty": "2 Years Fujifilm India Official Warranty"
    },
    "tags": [
      "fujifilm",
      "fujinon",
      "x-mount",
      "prime-lens",
      "xf18mmf1-4-r-lm-wr"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/XF18mmF1.4_front_top.webp?v=1779093528",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/XF18mmF1.4_Side.webp?v=1779093527",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/XF18mmF1.4_Diagonal_Pro3_black.png?v=1765442285",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/LH-XF18.png?v=1765442284"
    ],
    "isFeatured": true,
    "isNewArrival": false,
    "isBestSeller": false
  },
  {
    "title": "Fujinon XF 18mm f/2 R Lens",
    "sku": "FUJINON-XF18-F2-R",
    "brand": "Fujifilm",
    "categorySlug": "fujifilm-x-lenses",
    "hsnCode": "90021100",
    "productType": "simple",
    "price": "56999",
    "salePrice": "53000",
    "stock": 15,
    "description": "This highly portable, easy-to-handle wide-angle lens has a field of view equivalent to 27mm in the 35mm film format so it’s perfect for landscapes, general snapshots, and by virtue of the 18cm minimum focusing distance, close-ups. The outstanding sharpness, combined with the maximum aperture of F2 for silky bokeh also makes it suitable for portraiture; the lens’ small size means your subjects won’t feel intimidated. Compact and lightweight “Pancake” type.",
    "attrs": {
      "Mount": "Fujifilm X-Mount (APS-C)",
      "LensType": "Prime Lens",
      "WeatherResistant": "Compact Lightweight Design",
      "Warranty": "2 Years Fujifilm India Official Warranty"
    },
    "tags": [
      "fujifilm",
      "fujinon",
      "x-mount",
      "prime-lens",
      "xf18mmf2-r"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/lense-2.png?v=1772997575",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/XF18mmF2R_front.png?v=1772997575"
    ],
    "isFeatured": false,
    "isNewArrival": false,
    "isBestSeller": false
  },
  {
    "title": "Fujinon XF 23mm f/1.4 R LM WR Lens",
    "sku": "FUJINON-XF23-F1-4-R-LM-WR",
    "brand": "Fujifilm",
    "categorySlug": "fujifilm-x-lenses",
    "hsnCode": "90021100",
    "productType": "simple",
    "price": "93999",
    "salePrice": "87500",
    "stock": 15,
    "description": "With 35mm equivalent focal length of 35mm, XF23mmF1.4 R LM WR offers a natural perspective – and is ready to document the world in incredible detail. From edge-to-edge, its performance provides stunning clarity and vibrant colors, with minimal imperfections that will last long into the future.",
    "attrs": {
      "Mount": "Fujifilm X-Mount (APS-C)",
      "LensType": "Prime Lens",
      "WeatherResistant": "Yes (Weather Resistant)",
      "Warranty": "2 Years Fujifilm India Official Warranty"
    },
    "tags": [
      "fujifilm",
      "fujinon",
      "x-mount",
      "prime-lens",
      "xf23mmf1-4-r-lm-wr"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/2_494e61d4-b8b2-4cda-a57a-75c407f16717.png?v=1776688171",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/lense-31.png?v=1776688171",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/1_338f2d03-e833-4176-98f2-8ea77f6d60bf.png?v=1776688171",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/3_f8ab9bb6-b5c9-481c-8e16-bfc171097842.png?v=1776688171"
    ],
    "isFeatured": true,
    "isNewArrival": false,
    "isBestSeller": false
  },
  {
    "title": "Fujinon XF 35mm f/2 R WR Lens (Black)",
    "sku": "FUJINON-XF35-F2-R-WR",
    "brand": "Fujifilm",
    "categorySlug": "fujifilm-x-lenses",
    "hsnCode": "90021100",
    "productType": "simple",
    "price": "45999",
    "salePrice": "43000",
    "stock": 15,
    "description": "The “FUJINON XF35mmF2 R WR” offers a focal length equivalent to 53mm*1 with an angle of view similar to that of the human eye and a maximum aperture of F2.0. It delivers sharp images with rich bokeh. The optical construction of 9 elements in 6 groups (including two aspherical elements) achieves the perfect balance of high image quality and compact size. The lens features the smallest diameter of the line-up and thanks to the inner focus system and stepping",
    "attrs": {
      "Mount": "Fujifilm X-Mount (APS-C)",
      "LensType": "Prime Lens",
      "WeatherResistant": "Yes (Weather Resistant)",
      "Warranty": "2 Years Fujifilm India Official Warranty"
    },
    "tags": [
      "fujifilm",
      "fujinon",
      "x-mount",
      "prime-lens",
      "xf35mmf2-r-wr"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/lense-14_f454e8c3-3d77-41c2-932d-bf8cb5ea7df4.png?v=1772999586",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/4_07025663-5c45-48f6-a3a4-4a9f48d0ce92.png?v=1772999586",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/8.png?v=1772999586",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/10.png?v=1772999586"
    ],
    "isFeatured": false,
    "isNewArrival": false,
    "isBestSeller": false
  },
  {
    "title": "Fujinon XF 16mm f/2.8 R WR Lens (Black)",
    "sku": "FUJINON-XF16-F2-8-R-WR",
    "brand": "Fujifilm",
    "categorySlug": "fujifilm-x-lenses",
    "hsnCode": "90021100",
    "productType": "simple",
    "price": "39999",
    "salePrice": "37000",
    "stock": 15,
    "description": "The “FUJINON XF16mmF2.8 R WR” features a focal length equivalent to 24mm (in the 35mm format) and has a maximum aperture of F2.8. It helps to deliver the best results from Fujifilm’s unique X-Trans™*1 CMOS sensors. Small and lightweight, the lens offers very high-resolution performance due to the optical design. The XF16mmF2.8 R WR lens adopts an inner focusing system*2 driven by a stepping motor*3 for faster and quieter auto-focusing. Metal parts are used",
    "attrs": {
      "Mount": "Fujifilm X-Mount (APS-C)",
      "LensType": "Prime Lens",
      "WeatherResistant": "Yes (Weather Resistant)",
      "Warranty": "2 Years Fujifilm India Official Warranty"
    },
    "tags": [
      "fujifilm",
      "fujinon",
      "x-mount",
      "prime-lens",
      "xf16mmf2-8-r-wr"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/lense-7.png?v=1772998493",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/PRF-49_Oblique.png?v=1772998493",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/XF16mmF2.8_Black_Silver_FrontUp_B.png?v=1772998493",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/XF16mmF2.8_Black_Vertical.png?v=1772998493"
    ],
    "isFeatured": false,
    "isNewArrival": false,
    "isBestSeller": false
  },
  {
    "title": "Fujinon XF 30mm f/2.8 R LM WR MACRO Lens",
    "sku": "FUJINON-XF30-F2-8-R-LM-WR-MACRO",
    "brand": "Fujifilm",
    "categorySlug": "fujifilm-x-lenses",
    "hsnCode": "90021100",
    "productType": "simple",
    "price": "61999",
    "salePrice": "57500",
    "stock": 15,
    "description": "Photography is constantly evolving. The modern creative requires a lens suitable for both stills and video across a broad range of applications. XF30mmF2.8 R LM WR Macro responds to these needs by offering a versatile focal length, 1:1 macro capability, fast inner focusing, and minimal focus breathing, all in a compact optic suitable for daily use. This is the standard lens for a new generation.",
    "attrs": {
      "Mount": "Fujifilm X-Mount (APS-C)",
      "LensType": "Prime Lens",
      "WeatherResistant": "Yes (Weather Resistant)",
      "Warranty": "2 Years Fujifilm India Official Warranty"
    },
    "tags": [
      "fujifilm",
      "fujinon",
      "x-mount",
      "prime-lens",
      "xf30mmf2-8-r-lm-wr-macro"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/XF30mmMacro_lensFront.png?v=1776688207",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/XF30mmMacro_lensLeftSide_withHood.png?v=1776688207",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/lense-26.png?v=1776688207",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/XF30mmMacro_hood.png?v=1776688207"
    ],
    "isFeatured": false,
    "isNewArrival": false,
    "isBestSeller": false
  },
  {
    "title": "Fujinon XF 100-400mm f/4.5-5.6 R LM OIS WR Lens",
    "sku": "FUJINON-XF100-400-F4-5-5-6-R-LM-OIS-WR",
    "brand": "Fujifilm",
    "categorySlug": "fujifilm-x-lenses",
    "hsnCode": "90021100",
    "productType": "simple",
    "price": "184999",
    "salePrice": "172000",
    "stock": 15,
    "description": "The FUJINON XF100-400mmF4.5-5.6 R LM OIS WR is a super-telephoto zoom lens that covers a 35mm focal length equivalent of 152-609mm. The high-performance optical construction of 21 elements in 14 groups includes five ED lenses and one Super ED lens to help reduce chromatic aberration that often occurs in telephoto lenses. As a result, it delivers the highest image quality in its class. The lens has been designed for handheld shooting with a 5.0-stop* image",
    "attrs": {
      "Mount": "Fujifilm X-Mount (APS-C)",
      "LensType": "Zoom lens",
      "WeatherResistant": "Yes (Weather Resistant)",
      "Warranty": "2 Years Fujifilm India Official Warranty"
    },
    "tags": [
      "fujifilm",
      "fujinon",
      "x-mount",
      "zoom-lens",
      "xf100-400mmf4-5-5-6-r-lm-ois-wr"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/lense-27.png?v=1773001947",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/1_1217fdce-cb9d-4db1-a65b-9f79dd9c7139.png?v=1773001947",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/2_2c76ff22-2efd-4066-8505-eb4f9601708e.png?v=1773001947",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/3_3ba769a8-0d01-49c8-a3ef-70e192855a5e.png?v=1773001947"
    ],
    "isFeatured": true,
    "isNewArrival": false,
    "isBestSeller": false
  },
  {
    "title": "Fujinon XF 90mm f/2 R LM WR Lens",
    "sku": "FUJINON-XF90-F2-R-LM-WR",
    "brand": "Fujifilm",
    "categorySlug": "fujifilm-x-lenses",
    "hsnCode": "90021100",
    "productType": "simple",
    "price": "90999",
    "salePrice": "84500",
    "stock": 15,
    "description": "The FUJINON XF90mmF2 R LM WR is a fast-aperture prime lens with a focal length equivalent to 137mm*1 and a maximum aperture of F2.0, that delivers ultra-sharp images with rich bokeh even at the maximum aperture setting. The optical construction of 11 elements in 8 groups (including three ED glass elements) minimizes vignetting and creates beautiful bokeh thanks to the rounded diaphragm, which makes it perfect for portraiture as well as other applications.",
    "attrs": {
      "Mount": "Fujifilm X-Mount (APS-C)",
      "LensType": "Prime Lens",
      "WeatherResistant": "Yes (Weather Resistant)",
      "Warranty": "2 Years Fujifilm India Official Warranty"
    },
    "tags": [
      "fujifilm",
      "fujinon",
      "x-mount",
      "prime-lens",
      "xf90mmf2-r-lm-wr"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/lense-8.png?v=1772998720",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/2_bb48184f-774b-402d-88cd-2b292c392d26.png?v=1772998720",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/3_5bbc115c-c791-4c76-b51c-0ee70a3af268.png?v=1772998720",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/4_ddd47c37-e2af-4060-8254-d8171d934f23.png?v=1772998720"
    ],
    "isFeatured": false,
    "isNewArrival": false,
    "isBestSeller": false
  },
  {
    "title": "Fujinon XC 13-33mm f/3.5-6.3 OIS Lens",
    "sku": "FUJINON-XC13-33-F3-5-6-3-OIS",
    "brand": "Fujifilm",
    "categorySlug": "fujifilm-x-lenses",
    "hsnCode": "90021100",
    "productType": "simple",
    "price": "39999",
    "salePrice": "36999",
    "stock": 15,
    "description": "FUJINON XC13-33mmF3.5-6.3 OIS is the lightest X Series zoom yet, delivering a highly portable camera and lens combination for complete creative freedom. Its 20mm wide-angle view (35mm equivalent) gives you more scope to explore the world, while the 20cm (7.87-inch) minimum focusing distance throughout the zoom range lets you get closer to subjects. Optical Image Stabilization of 4.0 stops also ensures you can create with confidence, even in low-light condi",
    "attrs": {
      "Mount": "Fujifilm X-Mount (APS-C)",
      "LensType": "Zoom lens",
      "WeatherResistant": "Compact Lightweight Design",
      "Warranty": "2 Years Fujifilm India Official Warranty"
    },
    "tags": [
      "fujifilm",
      "fujinon",
      "x-mount",
      "zoom-lens",
      "xc13-33mmf3-5-6-3-ois"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/XC13-33_front_TATE.webp?v=1779688401",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/XC13-33_front_FUKAN.webp?v=1779688401",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/XC13-33_front_TATE_33mm.webp?v=1779688401",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/XC13-33_front_X-M5.webp?v=1779688401"
    ],
    "isFeatured": false,
    "isNewArrival": true,
    "isBestSeller": false
  },
  {
    "title": "Fujinon XF 8mm f/3.5 R WR Lens",
    "sku": "FUJINON-XF8-F3-5-R-WR",
    "brand": "Fujifilm",
    "categorySlug": "fujifilm-x-lenses",
    "hsnCode": "90021100",
    "productType": "simple",
    "price": "77999",
    "salePrice": "72500",
    "stock": 15,
    "description": "Expand your view with FUJINON XF8mmF3.5 R WR, and take in the view. The ultra-wide field of view provides a dynamic perspective that brings your subjects closer while pushing your background to infinity. XF8mmF3.5 R WR is perfect for carrying with your standard zoom lens when you’re in a tight spot or for video use, such as vlogging when you plan on creating selfie-style.",
    "attrs": {
      "Mount": "Fujifilm X-Mount (APS-C)",
      "LensType": "Prime Lens",
      "WeatherResistant": "Yes (Weather Resistant)",
      "Warranty": "2 Years Fujifilm India Official Warranty"
    },
    "tags": [
      "fujifilm",
      "fujinon",
      "x-mount",
      "prime-lens",
      "xf8mmf3-5-r-wr"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/XF8mm_lensFrontFUKAN.png?v=1766750052",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/XF8mm_leftNANAME_X-H2S.png?v=1766750052",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/XF8mm_lensFront.png?v=1766750052",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/XF8mm_lensHood.png?v=1766749378"
    ],
    "isFeatured": false,
    "isNewArrival": true,
    "isBestSeller": false
  },
  {
    "title": "Fujinon XF 10-24mm f/4 R OIS WR II Lens",
    "sku": "FUJINON-XF10-24-F4-R-OIS-WR-II",
    "brand": "Fujifilm",
    "categorySlug": "fujifilm-x-lenses",
    "hsnCode": "90021100",
    "productType": "simple",
    "price": "104999",
    "salePrice": "97500",
    "stock": 15,
    "description": "The magnitude of the Colosseum, the extravagance of the Sagrada Família, and the grandeur of the Taj Mahal may dwarf us with their breathtaking beauty, but they also fill us with inspiration to make images of their awesome silhouettes towering over the horizon. Therefore, we challenge ourselves to find the right perspective to encapsulate the scene and connect with these architectural marvels, so we can channel the exhilaration of being in their presence i",
    "attrs": {
      "Mount": "Fujifilm X-Mount (APS-C)",
      "LensType": "Zoom lens",
      "WeatherResistant": "Yes (Weather Resistant)",
      "Warranty": "2 Years Fujifilm India Official Warranty"
    },
    "tags": [
      "fujifilm",
      "fujinon",
      "x-mount",
      "zoom-lens",
      "xf10-24mmf4-r-ois-wr-ii"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/2_a5371d2e-22d8-4515-b3e1-48e6d1c02406.png?v=1776688405",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/lense-17.png?v=1776688405",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/3_ec369d50-6639-4c88-a6df-524963c01f49.png?v=1773000003"
    ],
    "isFeatured": false,
    "isNewArrival": false,
    "isBestSeller": false
  },
  {
    "title": "Fujinon XF 50mm f/1.0 R WR Lens",
    "sku": "FUJINON-XF50-F1-0-R-WR",
    "brand": "Fujifilm",
    "categorySlug": "fujifilm-x-lenses",
    "hsnCode": "90021100",
    "productType": "simple",
    "price": "179999",
    "salePrice": "167500",
    "stock": 15,
    "description": "The FUJINON XF50mmF1.0 R WR will allow you to experience sharpness as you have never seen before. Free from vignetting and the ability to control aberrations, creates precision with extremely creamy bokeh. Autofocus on this F1.0 lens is effortless and the weather resistance removes any concerns that elements can cause. The XF50mmF1.0 R WR is a powerful lens that will change the way you capture the world.",
    "attrs": {
      "Mount": "Fujifilm X-Mount (APS-C)",
      "LensType": "Prime Lens",
      "WeatherResistant": "Yes (Weather Resistant)",
      "Warranty": "2 Years Fujifilm India Official Warranty"
    },
    "tags": [
      "fujifilm",
      "fujinon",
      "x-mount",
      "prime-lens",
      "xf50mmf1-0-r-wr"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/lense-18.png?v=1773000110",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/9_7e14dafb-4a14-4a14-b449-e9f31b801a68.png?v=1773000110",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/10_c44e0294-290a-4ebe-a227-1425cafa9f6f.png?v=1773000110",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/1_fc528290-68b7-40e2-ae70-181af6728c73.png?v=1773000110"
    ],
    "isFeatured": true,
    "isNewArrival": false,
    "isBestSeller": false
  },
  {
    "title": "Fujinon XF 18-135mm f/3.5-5.6 R LM OIS WR Lens",
    "sku": "FUJINON-XF18-135-F3-5-5-6-R-LM-OIS-WR",
    "brand": "Fujifilm",
    "categorySlug": "fujifilm-x-lenses",
    "hsnCode": "90021100",
    "productType": "simple",
    "price": "90999",
    "salePrice": "84500",
    "stock": 15,
    "description": "The FUJINON XF18-135mmF3.5-5.6 R LM OIS WR is a versatile all-in-one zoom lens built for travel, landscapes, portraits, and everyday storytelling with powerful image stabilization and weather resistance.",
    "attrs": {
      "Mount": "Fujifilm X-Mount (APS-C)",
      "LensType": "Zoom lens",
      "WeatherResistant": "Yes (Weather Resistant)",
      "Warranty": "2 Years Fujifilm India Official Warranty"
    },
    "tags": [
      "fujifilm",
      "fujinon",
      "x-mount",
      "zoom-lens",
      "xf18-135mmf3-5-5-6-r-lm-ois-wr"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/Lens_18-135mm_Black_Front.webp?v=1779688038",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/Lens_18-135mm_Black_Side.webp?v=1779688038",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/18-135mm_T1_S2.webp?v=1779688038",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/18-135mm_T1_GRP_S.webp?v=1779688038"
    ],
    "isFeatured": false,
    "isNewArrival": false,
    "isBestSeller": false
  },
  {
    "title": "Fujinon XF 8-16mm f/2.8 R LM WR Lens",
    "sku": "FUJINON-XF8-16-F2-8-R-LM-WR",
    "brand": "Fujifilm",
    "categorySlug": "fujifilm-x-lenses",
    "hsnCode": "90021100",
    "productType": "simple",
    "price": "199999",
    "salePrice": "186000",
    "stock": 15,
    "description": "Images that capture wide expansive views fuse together a sense of reality while feeling a little unnatural. This is the beauty of shooting with super wide-angle lenses. Take a fresh look at your familiar world using this lens to discover a few surprises.",
    "attrs": {
      "Mount": "Fujifilm X-Mount (APS-C)",
      "LensType": "Zoom lens",
      "WeatherResistant": "Yes (Weather Resistant)",
      "Warranty": "2 Years Fujifilm India Official Warranty"
    },
    "tags": [
      "fujifilm",
      "fujinon",
      "x-mount",
      "zoom-lens",
      "xf8-16mmf2-8-r-lm-wr"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/2_17733131-7ec8-40f6-b57f-e8aa22379d04.png?v=1776688326",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/3_d9171666-cec3-464c-87bc-f18e90579af4.png?v=1773000287",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/4_65102e02-4781-4273-80a7-16785ec8c0dc.png?v=1773000287",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/lense-19.png?v=1776688326"
    ],
    "isFeatured": true,
    "isNewArrival": false,
    "isBestSeller": false
  },
  {
    "title": "Fujinon XF 60mm f/2.4 R MACRO Lens",
    "sku": "FUJINON-XF60-F2-4-R-MACRO",
    "brand": "Fujifilm",
    "categorySlug": "fujifilm-x-lenses",
    "hsnCode": "90021100",
    "productType": "simple",
    "price": "62999",
    "salePrice": "58500",
    "stock": 15,
    "description": "This medium telephoto lens produces outstanding macro images. The use of one aspherical and one extra-low dispersion element effectively controls various aberrations, such as field curvature and chromatic aberration, plus all the lens groups are shifted together during focusing to achieve the highest level of sharpness in the X Series line up. As well as being perfect for close-ups, it can also be used for many other medium telephoto applications, with the",
    "attrs": {
      "Mount": "Fujifilm X-Mount (APS-C)",
      "LensType": "Prime Lens",
      "WeatherResistant": "Compact Lightweight Design",
      "Warranty": "2 Years Fujifilm India Official Warranty"
    },
    "tags": [
      "fujifilm",
      "fujinon",
      "x-mount",
      "prime-lens",
      "xf60mmf2-4-r-macro"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/lense-20.png?v=1773000449",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/2_89041a13-9acc-4633-829d-b9374f33dbce.png?v=1773000449"
    ],
    "isFeatured": false,
    "isNewArrival": false,
    "isBestSeller": false
  },
  {
    "title": "Fujinon XF 80mm f/2.8 R LM OIS WR MACRO Lens",
    "sku": "FUJINON-XF80-F2-8-R-LM-OIS-WR-MACRO",
    "brand": "Fujifilm",
    "categorySlug": "fujifilm-x-lenses",
    "hsnCode": "90021100",
    "productType": "simple",
    "price": "114999",
    "salePrice": "107000",
    "stock": 15,
    "description": "With the right light, composition, and texture, a macro lens can add beauty and excitement to even the simplest of subjects. Discover the wonders of a whole new miniature world through the unique perspective of XF80mmF2.8 R LM OIS WR Macro.",
    "attrs": {
      "Mount": "Fujifilm X-Mount (APS-C)",
      "LensType": "Prime Lens",
      "WeatherResistant": "Yes (Weather Resistant)",
      "Warranty": "2 Years Fujifilm India Official Warranty"
    },
    "tags": [
      "fujifilm",
      "fujinon",
      "x-mount",
      "prime-lens",
      "xf80mmf2-8-r-lm-ois-wr-macro"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/4_5f05eabd-a871-4779-8545-12cf90aac03e.png?v=1776688457",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/lense-10.png?v=1776688457",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/2_fe04d761-ea62-4839-90c4-4efae2909b56.png?v=1776688457",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/3_28fc9fe7-2737-44c7-bf99-a36f11f219dc.png?v=1776688457"
    ],
    "isFeatured": true,
    "isNewArrival": false,
    "isBestSeller": false
  },
  {
    "title": "Fujinon XF 16mm f/1.4 R WR Lens",
    "sku": "FUJINON-XF16-F1-4-R-WR",
    "brand": "Fujifilm",
    "categorySlug": "fujifilm-x-lenses",
    "hsnCode": "90021100",
    "productType": "simple",
    "price": "95999",
    "salePrice": "89000",
    "stock": 15,
    "description": "The XF16mmF1.4 R WR is a professional wide-angle prime lens. The bright maximum aperture of F1.4 and the ability to focus as close as 15cm means this lens can create beautiful bokeh and a unique perspective. This lens redefines your expectations of what a wide prime lens can do.",
    "attrs": {
      "Mount": "Fujifilm X-Mount (APS-C)",
      "LensType": "Prime Lens",
      "WeatherResistant": "Yes (Weather Resistant)",
      "Warranty": "2 Years Fujifilm India Official Warranty"
    },
    "tags": [
      "fujifilm",
      "fujinon",
      "x-mount",
      "prime-lens",
      "xf16mmf1-4-r-wr"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/lense-6.png?v=1772998362",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/XF16mm_LensHood.png?v=1772998362",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/XF16mm_X-TGS_QuaterView.png?v=1772998362",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/LH-XF16_Prototype.png?v=1772998362"
    ],
    "isFeatured": false,
    "isNewArrival": false,
    "isBestSeller": false
  },
  {
    "title": "Fujinon XF 14mm f/2.8 R Lens",
    "sku": "FUJINON-XF14-F2-8-R",
    "brand": "Fujifilm",
    "categorySlug": "fujifilm-x-lenses",
    "hsnCode": "90021100",
    "productType": "simple",
    "price": "85999",
    "salePrice": "80000",
    "stock": 15,
    "description": "Designed to capture images rich in perspective, this ultra-wide-angle lens with its extreme angle of view is the ideal choice. With minimized distortion and high resolution from the center to the periphery of the image frame, this lens has the versatility to capture not only powerful landscape and architectural photos, but also amazing image quality when shooting indoors in confined spaces. Using the focusing distance and depth-of-field scales on the focus",
    "attrs": {
      "Mount": "Fujifilm X-Mount (APS-C)",
      "LensType": "Prime Lens",
      "WeatherResistant": "Compact Lightweight Design",
      "Warranty": "2 Years Fujifilm India Official Warranty"
    },
    "tags": [
      "fujifilm",
      "fujinon",
      "x-mount",
      "prime-lens",
      "xf14mmf2-8-r"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/lense-5.png?v=1772998218",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/XF14mm_MF.jpg?v=1776259916",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/XF14mm_AF.jpg?v=1776259918"
    ],
    "isFeatured": false,
    "isNewArrival": false,
    "isBestSeller": false
  },
  {
    "title": "Fujinon GF 1.4X TC WR Teleconverter for G-Mount",
    "sku": "FUJINON-GF-14X-TC-WR",
    "brand": "Fujifilm",
    "categorySlug": "lens-converters-adapters",
    "hsnCode": "90021100",
    "productType": "simple",
    "price": "66599",
    "salePrice": null,
    "stock": 15,
    "description": "Weather-resistant 1.4x optical teleconverter engineered exclusively for Fujifilm G-Mount medium format telephoto lenses, extending focal reach by 1.4x while preserving optical sharpness and AF.",
    "attrs": {
      "Mount": "Fujifilm G-Mount",
      "Magnification": "1.4x Optical Teleconverter",
      "WeatherSealing": "Dust & Moisture Resistant (WR)",
      "Warranty": "2 Years Fujifilm India Official Warranty"
    },
    "tags": [
      "fujifilm",
      "fujinon",
      "gf",
      "teleconverter",
      "1.4x",
      "g-mount"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/GF1.4XTC_Vertical_c9c5ed84-d283-440e-85d4-ffeabdf02a9c.png?v=1772993956",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/GF250mmF4_HorizontalObl_GF1.4XTC.png?v=1772993956",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/GFX_50S_FrontObl_GF250mmF4_GF1.4XTC_Full.png?v=1772993956",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/GFX_50S_FrontObl_GF250mmF4_GF1.4XTC_VG_GFX1.png?v=1772993956"
    ],
    "isFeatured": false,
    "isNewArrival": false,
    "isBestSeller": false
  },
  {
    "title": "Fujinon Techno-Stabi TS-X 14x40 Image Stabilization Binoculars",
    "sku": "FUJINON-TSX-14X40",
    "brand": "Fujifilm",
    "categorySlug": "binoculars",
    "hsnCode": "90051000",
    "productType": "variable",
    "price": "149999",
    "salePrice": "134999",
    "stock": 36,
    "description": "The TS-X 1440 has an image-stabilization function based on Fujifilm’s optical and mechanical design technologies nurtured through the development of interchangeable lenses for digital cameras and broadcast lenses. The use of a gyro sensor enables accurate detection of the smallest of vibrations and controls the prisms inside the body to achieve a vibration correction angle of ± 6 degrees. With an effective diameter of 40mm for the objective lens elements,",
    "attrs": {
      "Brand": "Fujinon (Fujifilm)",
      "MagnificationObjective": "14x40",
      "Coating": "SUPER EBC Fujinon Multi-Coating",
      "Warranty": "Fujifilm India Official Warranty"
    },
    "tags": [
      "fujifilm",
      "fujinon",
      "binoculars",
      "14x40"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/Fujinon-Techno---Stabi-TS-X-14x40-Image-Stabilization-Binoculars---Black_32aa7c0e-a151-4cdb-b61d-2b051f74e4e7.png?v=1772994842",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/2_4b9445aa-0847-4ff9-9866-bd667ddc0d22.png?v=1772994842",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/3.png?v=1772994842",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/4.png?v=1772994842"
    ],
    "options": [
      {
        "name": "Color",
        "values": [
          {
            "label": "Black",
            "colorSwatch": "#1c1917"
          },
          {
            "label": "Yellow",
            "colorSwatch": "#eab308"
          },
          {
            "label": "Navy Blue",
            "colorSwatch": "#1e3a8a"
          }
        ]
      }
    ],
    "variants": [
      {
        "sku": "FUJINON-TSX-14X40-BLACK",
        "price": "149999",
        "salePrice": "134999",
        "stockQuantity": 12,
        "image": "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/Fujinon-Techno---Stabi-TS-X-14x40-Image-Stabilization-Binoculars---Black_32aa7c0e-a151-4cdb-b61d-2b051f74e4e7.png?v=1772994842",
        "optionCombinationKey": "color:black",
        "optionValueLabels": [
          {
            "optionName": "Color",
            "valueLabel": "Black"
          }
        ]
      },
      {
        "sku": "FUJINON-TSX-14X40-YELLOW",
        "price": "149999",
        "salePrice": "134999",
        "stockQuantity": 12,
        "image": "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/2_988a0397-a9ea-4afc-8a4d-f09f9755d226.png?v=1776414000",
        "optionCombinationKey": "color:yellow",
        "optionValueLabels": [
          {
            "optionName": "Color",
            "valueLabel": "Yellow"
          }
        ]
      },
      {
        "sku": "FUJINON-TSX-14X40-NAVY-BLUE",
        "price": "149999",
        "salePrice": "134999",
        "stockQuantity": 12,
        "image": "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/stabi-ts-x1.png?v=1776413179",
        "optionCombinationKey": "color:navy-blue",
        "optionValueLabels": [
          {
            "optionName": "Color",
            "valueLabel": "Navy Blue"
          }
        ]
      }
    ],
    "isFeatured": true,
    "isNewArrival": false,
    "isBestSeller": true
  },
  {
    "title": "Fujinon Hyper-Clarity HC 10x42 ED Binocular",
    "sku": "FUJINON-HC-10X42",
    "brand": "Fujifilm",
    "categorySlug": "binoculars",
    "hsnCode": "90051000",
    "productType": "simple",
    "price": "93999",
    "salePrice": "84999",
    "stock": 15,
    "description": "Experience crystal-clear viewing with advanced optics and superior light transmission. Built for precision and durability, it ensures sharp, vivid visuals in every environment.",
    "attrs": {
      "Brand": "Fujinon (Fujifilm)",
      "MagnificationObjective": "10x42",
      "Coating": "SUPER EBC Fujinon Multi-Coating",
      "Warranty": "Fujifilm India Official Warranty"
    },
    "tags": [
      "fujifilm",
      "fujinon",
      "binoculars",
      "10x42"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/Fujinon-Hyper-Clarity-HC-10x42-Binocular.png?v=1772994569",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/3_ada0a8b4-9f18-4787-b2aa-ea53015d45be.png?v=1772994569",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/1_790f0642-0b51-4a6e-a4ca-acef281cb404.png?v=1772994569",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/2_1b250e57-a35b-4937-9f8f-8b4cde9c26cb.png?v=1772994569"
    ],
    "isFeatured": false,
    "isNewArrival": false,
    "isBestSeller": true
  },
  {
    "title": "Fujinon Mariner 7x50 WP-XL Waterproof Porro Prism Binocular",
    "sku": "FUJINON-MARINER-7X50-WPXL",
    "brand": "Fujifilm",
    "categorySlug": "binoculars",
    "hsnCode": "90051000",
    "productType": "simple",
    "price": "22999",
    "salePrice": "20999",
    "stock": 15,
    "description": "Floats when used with provided strap., Individual Focus, Porro Prosm Optical Design, waterproof",
    "attrs": {
      "Brand": "Fujinon (Fujifilm)",
      "MagnificationObjective": "7x50",
      "Coating": "SUPER EBC Fujinon Multi-Coating",
      "Warranty": "Fujifilm India Official Warranty"
    },
    "tags": [
      "fujifilm",
      "fujinon",
      "binoculars",
      "7x50"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/WP_Marine_4.png?v=1765542753",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/WP_Marine_1.png?v=1765542753",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/WP_Marine_2.png?v=1765542753",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/WP_Marine_3.png?v=1765542753"
    ],
    "isFeatured": false,
    "isNewArrival": false,
    "isBestSeller": false
  },
  {
    "title": "Fujinon Hyper-Clarity HC 8x42 ED Binocular",
    "sku": "FUJINON-HC-8X42",
    "brand": "Fujifilm",
    "categorySlug": "binoculars",
    "hsnCode": "90051000",
    "productType": "simple",
    "price": "88999",
    "salePrice": "79999",
    "stock": 15,
    "description": "SUPER EBC FUJINON multi-coating increases light transmittance for bright, natural color reproduction ED lenses – These lenses have special glass with a low refractive index, reducing chromatic aberration for a clear view. Advanced operability and premium design – The ergonomically engineered, easy grip body shape features high-quality metal texturing and slip-resistant elastomeric material to ensure excellent hand-held stability. With the addition of long",
    "attrs": {
      "Brand": "Fujinon (Fujifilm)",
      "MagnificationObjective": "8x42",
      "Coating": "SUPER EBC Fujinon Multi-Coating",
      "Warranty": "Fujifilm India Official Warranty"
    },
    "tags": [
      "fujifilm",
      "fujinon",
      "binoculars",
      "8x42"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/Fujinon-Hyper-Clarity-HC-8x42-Binocular.png?v=1772994472",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/2_e3c99db4-3f95-4a9c-9487-9e89365a9aa5.png?v=1772994472",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/3_39372db7-56cc-45bf-ada6-1179287f8df5.png?v=1772994472",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/4_f8768614-b63d-46a8-85a3-a0c7554787e4.png?v=1772994472"
    ],
    "isFeatured": false,
    "isNewArrival": false,
    "isBestSeller": false
  },
  {
    "title": "Fujinon Techno-Stabi TS 16x28WP Image Stabilization Binocular",
    "sku": "FUJINON-TS-16X28WP",
    "brand": "Fujifilm",
    "categorySlug": "binoculars",
    "hsnCode": "90051000",
    "productType": "simple",
    "price": "90999",
    "salePrice": "81999",
    "stock": 15,
    "description": "Compact and light weight with a stabilization correction of ± 3 degrees Water Resistant for up to 30 minutes Ideal in a variety of settings, including concerts, theme parks, and bird-watching.",
    "attrs": {
      "Brand": "Fujinon (Fujifilm)",
      "MagnificationObjective": "16x28",
      "Coating": "SUPER EBC Fujinon Multi-Coating",
      "Warranty": "Fujifilm India Official Warranty"
    },
    "tags": [
      "fujifilm",
      "fujinon",
      "binoculars",
      "16x28"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/Fujinon-Techno---Stabi-TS-16x28WP-Image-Stabilization-Binocular_491ca366-fded-4b51-80d3-74691aaf51f0.png?v=1772994398",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/1_4badd6bb-3143-4b7e-92fd-036788f83ff7.png?v=1772994398",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/4_92196188-b8e2-42f2-bd28-fe7a4063c92e.png?v=1772994398"
    ],
    "isFeatured": false,
    "isNewArrival": false,
    "isBestSeller": false
  },
  {
    "title": "Fujinon Techno-Stabi TS 12x28WP Image Stabilization Binocular",
    "sku": "FUJINON-TS-12X28WP",
    "brand": "Fujifilm",
    "categorySlug": "binoculars",
    "hsnCode": "90051000",
    "productType": "simple",
    "price": "84999",
    "salePrice": "75999",
    "stock": 15,
    "description": "Compact and light weight with a stabilization correction of ± 3 degrees Water Resistant for up to 30 minutes Ideal in a variety of settings, including concerts, theme parks, and bird-watching.",
    "attrs": {
      "Brand": "Fujinon (Fujifilm)",
      "MagnificationObjective": "12x28",
      "Coating": "SUPER EBC Fujinon Multi-Coating",
      "Warranty": "Fujifilm India Official Warranty"
    },
    "tags": [
      "fujifilm",
      "fujinon",
      "binoculars",
      "12x28"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/Fujinon-Techno---Stabi-TS-12x28WP-Image-Stabilization-Binocular.png?v=1772994273",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/2_457dfb68-04cd-49cf-9bda-f508c8ddb539.png?v=1772994273",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/3_ea9fbefb-416e-44d1-9e5c-5a42db840364.png?v=1772994273"
    ],
    "isFeatured": false,
    "isNewArrival": false,
    "isBestSeller": false
  },
  {
    "title": "Fujifilm BC-W126 Compact Battery Charger",
    "sku": "FUJI-BC-W126",
    "brand": "Fujifilm",
    "categorySlug": "batteries-chargers-grips",
    "hsnCode": "85044090",
    "productType": "simple",
    "price": "3999",
    "salePrice": null,
    "stock": 15,
    "description": "Official Fujifilm BC-W126 compact AC wall battery charger engineered for Fujifilm NP-W126 and NP-W126S rechargeable Li-ion camera battery packs.",
    "attrs": {
      "Compatibility": "Fujifilm NP-W126 / NP-W126S Batteries",
      "ProductType": "Wall Battery Charger",
      "Warranty": "1 Year Fujifilm India Official Warranty"
    },
    "tags": [
      "fujifilm",
      "bc-w126",
      "battery-charger",
      "np-w126s"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/Battery-Charger-BC-W126.png?v=1772987261"
    ],
    "isFeatured": false,
    "isNewArrival": false,
    "isBestSeller": false
  },
  {
    "title": "Fujifilm BC-W235 Dual Battery Charger",
    "sku": "FUJI-BC-W235",
    "brand": "Fujifilm",
    "categorySlug": "batteries-chargers-grips",
    "hsnCode": "85044090",
    "productType": "simple",
    "price": "6299",
    "salePrice": null,
    "stock": 15,
    "description": "This is a dedicated charger for the lithium-ion battery “NP-W235”. Two large-capacity batteries “NP-W235” can be charged at the same time, providing excellent convenience. * When charging with BC-W235, the AC power adapter (AC-5VJ) and USB cable (TypeC) included with the camera are required.",
    "attrs": {
      "Compatibility": "Fujifilm NP-W235 Batteries (Dual Bay)",
      "Interface": "USB Type-C Powered w/ Status LCD",
      "Warranty": "1 Year Fujifilm India Official Warranty"
    },
    "tags": [
      "fujifilm",
      "bc-w235",
      "dual-charger",
      "np-w235",
      "usb-c"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/Dual-Battery-Charger-BC-W235.png?v=1772987152",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/bc-w235_diagonal_w_o_battery.webp?v=1772987152",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/bc-w235_diagonal.webp?v=1772987152"
    ],
    "isFeatured": false,
    "isNewArrival": false,
    "isBestSeller": true
  },
  {
    "title": "Fujinon XF 2X TC WR Teleconverter for X-Mount",
    "sku": "FUJINON-XF-2X-TC-WR",
    "brand": "Fujifilm",
    "categorySlug": "lens-converters-adapters",
    "hsnCode": "90021100",
    "productType": "simple",
    "price": "40999",
    "salePrice": null,
    "stock": 15,
    "description": "Weather-sealed 2.0x optical teleconverter designed for compatible Fujinon XF telephoto lenses, doubling focal length with high optical precision and phase-detection autofocus support.",
    "attrs": {
      "Mount": "Fujifilm X-Mount",
      "Magnification": "2.0x Optical Teleconverter",
      "WeatherSealing": "Dust & Moisture Resistant (WR)",
      "Warranty": "2 Years Fujifilm India Official Warranty"
    },
    "tags": [
      "fujifilm",
      "fujinon",
      "xf",
      "teleconverter",
      "2x",
      "x-mount"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/3_ad341ad9-ffd8-45c0-9536-d7063b467f9b.png?v=1766573430",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/4_edf7bfcc-9fe7-4525-9a78-e41097ff9c53.png?v=1766573430",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/1_9e6c3c37-5909-4164-8d12-9e8f08c40cdf.png?v=1766573430",
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/2_59ff0f31-cbd6-4bd8-bdc4-ebbda905f497.png?v=1766573430"
    ],
    "isFeatured": false,
    "isNewArrival": false,
    "isBestSeller": false
  },
  {
    "title": "Fujifilm FAN-001 Cooling Fan for X-H2S, X-H2 & X-S20",
    "sku": "FUJI-FAN-001",
    "brand": "Fujifilm",
    "categorySlug": "batteries-chargers-grips",
    "hsnCode": "85299090",
    "productType": "simple",
    "price": "16999",
    "salePrice": null,
    "stock": 15,
    "description": "This is a cooling fan, specifically designed for the X-H2S / X-H2 to facilitate extended shooting and video recording in high temperature. The fan can be fitted to the rear of the camera body without a cable and supplies power, extending continuous video recording time at high temperature, and eliminating concerns of heat-related camera shutdown. This is a cooling fan, specifically designed for the X-H2S / X-H2 to facilitate extended shooting and video rec",
    "attrs": {
      "Compatibility": "Fujifilm X-H2S, X-H2, X-S20",
      "Attachment": "Cable-Free Camera Back-Mount",
      "Application": "Extended High-Temperature Video Recording",
      "Warranty": "1 Year Fujifilm India Official Warranty"
    },
    "tags": [
      "fujifilm",
      "fan-001",
      "cooling-fan",
      "x-h2s",
      "x-h2",
      "video-accessory"
    ],
    "images": [
      "https://cdn.shopify.com/s/files/1/0951/4647/5815/files/Cooling-fan-FAN-001-1-600x600.webp?v=1775570088"
    ],
    "isFeatured": false,
    "isNewArrival": false,
    "isBestSeller": false
  }
];

async function seedFujifilmAdditions() {
  logger.info('🌱 Starting standalone Fujifilm X India catalogue seed...');

  // 1. Ensure 'camera-accessories-media' exists and create missing 'binoculars' subcategory only
  await db
    .insert(categories)
    .values({
      name: 'Camera Accessories & Media',
      slug: 'camera-accessories-media',
      description:
        'Memory cards, batteries, chargers, grips, flashes, lighting, tripods, microphones, and optical accessories',
      bannerImage: 'https://images.unsplash.com/photo-1542038784456-1ea8e935640e?w=1200',
    })
    .onConflictDoNothing();

  const [accParent] = await db
    .select()
    .from(categories)
    .where(eq(categories.slug, 'camera-accessories-media'))
    .limit(1);

  if (accParent) {
    await db
      .insert(categories)
      .values({
        name: 'Binoculars',
        slug: 'binoculars',
        parentId: accParent.id,
        description: 'Fujinon image-stabilized, waterproof marine, and high-clarity ED binoculars',
        bannerImage: 'https://cdn.shopify.com/s/files/1/0951/4647/5815/files/Fujinon-Hyper-Clarity-HC-10x42-Binocular.png?v=1772994569',
      })
      .onConflictDoNothing();
  }

  const allCategories = await db.select().from(categories);
  const categoryBySlug = new Map(allCategories.map((c) => [c.slug, c]));

  // Verify preserved Fujifilm records remain untouched
  for (const sku of PRESERVED_EXISTING_FUJIFILM_SKUS) {
    const [existing] = await db
      .select({ id: products.id, title: products.title })
      .from(products)
      .where(eq(products.sku, sku))
      .limit(1);
    if (existing) {
      logger.info(`🛡️  Preserving existing Fujifilm product untouched: ${existing.title} (${sku})`);
    }
  }

  let barcodeSeq = 890202800001;
  const nextBarcode = () => String(barcodeSeq++);

  let insertedProducts = 0;
  let skippedExisting = 0;
  let insertedVariants = 0;

  for (const item of RAW_FUJIFILM_PRODUCTS) {
    const cat = categoryBySlug.get(item.categorySlug);
    if (!cat) {
      throw new Error(`Missing target category slug "${item.categorySlug}" for "${item.title}"`);
    }

    const slug = slugify(`${item.title}-${item.sku}`);
    const [existingBySku] = await db
      .select({ id: products.id })
      .from(products)
      .where(eq(products.sku, item.sku))
      .limit(1);
    const [existingBySlug] = await db
      .select({ id: products.id })
      .from(products)
      .where(eq(products.slug, slug))
      .limit(1);

    if (existingBySku || existingBySlug) {
      skippedExisting++;
      nextBarcode();
      if (item.variants) {
        for (let i = 0; i < item.variants.length; i++) nextBarcode();
      }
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
          attributes: toAttrs({ Brand: item.brand, SKU: item.sku, ...item.attrs }),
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
        const salePriceMinor = insertedProduct.salePrice
          ? Math.round(Number(insertedProduct.salePrice) * 100)
          : null;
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

      const labelToIds = new Map<string, { optionId: string; valueId: string }>();

      for (let i = 0; i < item.options.length; i++) {
        const opt = item.options[i];
        const [insertedOpt] = await tx
          .insert(productOptions)
          .values({
            productId: insertedProduct.id,
            name: opt.name,
            normalizedKey: opt.name.trim().toLowerCase().replace(/[^a-z0-9.+_-]+/g, '-'),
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
              normalizedValue: val.label.trim().toLowerCase().replace(/[^a-z0-9.+_-]+/g, '-'),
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
        const safeSku = existingVarSku
          ? `${v.sku}-${insertedProduct.id.slice(0, 6)}`.slice(0, 100)
          : v.sku;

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
    `✅ Standalone Fujifilm seed complete: inserted ${insertedProducts} parent products (${insertedVariants} variants), skipped ${skippedExisting} already present.`,
  );
  await pool.end();
}

seedFujifilmAdditions().catch(async (err) => {
  logger.error('❌ Standalone Fujifilm seed failed:', err);
  await pool.end().catch(() => undefined);
  process.exit(1);
});
