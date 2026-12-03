export const MAX_CHECKOUT_AMOUNT_INR = 1_500_000;
export const MAX_CHECKOUT_AMOUNT_MINOR = MAX_CHECKOUT_AMOUNT_INR * 100;

export const isCheckoutPaymentLimitExceeded = (amountMinor: number): boolean =>
  amountMinor > MAX_CHECKOUT_AMOUNT_MINOR;

export const formatInrAmount = (amountInr: number): string =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(amountInr);
