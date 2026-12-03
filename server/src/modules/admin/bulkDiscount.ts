export type BulkDiscountMode = 'percentage' | 'flat' | 'clear';

export interface DiscountComputationResult {
  salePrice: string | null;
  salePriceMinor: number | null;
  skipped: boolean;
}

/**
 * Computes the discounted sale price from a regular price.
 * Percentage discounts round to whole rupees when strictly between 0 and regularPrice,
 * falling back to 2-decimal precision for low-priced items so salePrice stays below regularPrice.
 */
export const computeBulkDiscountPrice = (
  regularPriceInput: string | number,
  mode: BulkDiscountMode,
  value?: number
): DiscountComputationResult => {
  if (mode === 'clear') {
    return { salePrice: null, salePriceMinor: null, skipped: false };
  }

  const regularPrice = Number(regularPriceInput);
  if (
    !Number.isFinite(regularPrice) ||
    regularPrice <= 0 ||
    value === undefined ||
    !Number.isFinite(value) ||
    value <= 0
  ) {
    return { salePrice: null, salePriceMinor: null, skipped: true };
  }

  let discounted: number;
  if (mode === 'percentage') {
    if (value >= 100) {
      return { salePrice: null, salePriceMinor: null, skipped: true };
    }
    const raw = regularPrice * (1 - value / 100);
    const wholeRupees = Math.round(raw);
    if (wholeRupees > 0 && wholeRupees < regularPrice) {
      discounted = wholeRupees;
    } else {
      const twoDecimals = Math.round(raw * 100) / 100;
      if (twoDecimals <= 0 || twoDecimals >= regularPrice) {
        return { salePrice: null, salePriceMinor: null, skipped: true };
      }
      discounted = twoDecimals;
    }
  } else {
    const raw = regularPrice - value;
    const twoDecimals = Math.round(raw * 100) / 100;
    if (twoDecimals <= 0 || twoDecimals >= regularPrice) {
      return { salePrice: null, salePriceMinor: null, skipped: true };
    }
    discounted = twoDecimals;
  }

  return {
    salePrice: discounted.toFixed(2),
    salePriceMinor: Math.round(discounted * 100),
    skipped: false,
  };
};
