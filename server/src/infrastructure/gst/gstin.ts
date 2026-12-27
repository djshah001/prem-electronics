import { indiaStateNameByCode } from '../../modules/pricing/stateCodes.js';

export const VALID_PAN_ENTITY_TYPES: Record<string, string> = {
  A: 'Association of Persons (AOP)',
  B: 'Body of Individuals (BOI)',
  C: 'Company',
  F: 'Firm / LLP',
  G: 'Government',
  H: 'Hindu Undivided Family (HUF)',
  J: 'Artificial Juridical Person',
  L: 'Local Authority',
  P: 'Individual / Person',
  T: 'Trust',
};

export type GstinValidationErrorCode =
  | 'REQUIRED'
  | 'INVALID_LENGTH'
  | 'INVALID_CHARACTERS'
  | 'INVALID_STATE_CODE'
  | 'INVALID_PAN_STRUCTURE'
  | 'INVALID_PAN_ENTITY_TYPE'
  | 'INVALID_ENTITY_NUMBER'
  | 'INVALID_DEFAULT_Z'
  | 'INVALID_CHECKSUM';

export interface GstinValidationResult {
  valid: boolean;
  normalizedGstin: string;
  stateCode?: string;
  stateName?: string;
  pan?: string;
  panEntityType?: string;
  error?: string;
  errorCode?: GstinValidationErrorCode;
}

const PAN_STRUCTURE_REGEX = /^[A-Z]{5}\d{4}[A-Z]$/;

const charValue = (char: string): number =>
  char >= '0' && char <= '9' ? char.charCodeAt(0) - 48 : char.charCodeAt(0) - 55;

const valueChar = (value: number): string =>
  value < 10 ? String(value) : String.fromCharCode(value + 55);

export const normalizeGstin = (value: string): string =>
  String(value ?? '').replace(/\s+/g, '').toUpperCase();

/**
 * Computes the GSTN Mod-36 check digit for the first 14 characters of a GSTIN.
 */
export const computeGstinChecksum = (firstFourteen: string): string => {
  const cleaned = normalizeGstin(firstFourteen);
  if (cleaned.length !== 14 || !/^[0-9A-Z]{14}$/.test(cleaned)) return '';

  let factor = 2;
  let sum = 0;
  for (let index = cleaned.length - 1; index >= 0; index -= 1) {
    const product = charValue(cleaned[index]) * factor;
    sum += Math.floor(product / 36) + (product % 36);
    factor = factor === 2 ? 1 : 2;
  }

  return valueChar((36 - (sum % 36)) % 36);
};

/** Backwards-compatible alias for computeGstinChecksum */
export const calculateGstinCheckDigit = computeGstinChecksum;

export const validateGstin = (input: string): GstinValidationResult => {
  const normalized = normalizeGstin(input);

  if (!normalized) {
    return {
      valid: false,
      normalizedGstin: normalized,
      errorCode: 'REQUIRED',
      error: 'GSTIN is required.',
    };
  }

  if (normalized.length !== 15) {
    return {
      valid: false,
      normalizedGstin: normalized,
      errorCode: 'INVALID_LENGTH',
      error: 'GSTIN must be exactly 15 characters long.',
    };
  }

  if (!/^[0-9A-Z]{15}$/.test(normalized)) {
    return {
      valid: false,
      normalizedGstin: normalized,
      errorCode: 'INVALID_CHARACTERS',
      error: 'GSTIN must contain only uppercase letters (A–Z) and digits (0–9).',
    };
  }

  const stateCode = normalized.slice(0, 2);
  const stateName = indiaStateNameByCode(stateCode);
  if (!stateName) {
    return {
      valid: false,
      normalizedGstin: normalized,
      errorCode: 'INVALID_STATE_CODE',
      error: `Invalid Indian GST state/UT code "${stateCode}" in positions 1–2.`,
    };
  }

  const pan = normalized.slice(2, 12);
  if (!PAN_STRUCTURE_REGEX.test(pan)) {
    return {
      valid: false,
      normalizedGstin: normalized,
      errorCode: 'INVALID_PAN_STRUCTURE',
      error: 'Invalid PAN structure in positions 3–12 of GSTIN (expected AAAAA9999A).',
    };
  }

  const panEntityChar = pan[3];
  const panEntityType = VALID_PAN_ENTITY_TYPES[panEntityChar];
  if (!panEntityType) {
    return {
      valid: false,
      normalizedGstin: normalized,
      errorCode: 'INVALID_PAN_ENTITY_TYPE',
      error: `Invalid PAN entity type character "${panEntityChar}" at position 6 of GSTIN.`,
    };
  }

  const entityNumberChar = normalized[12];
  if (!/^[1-9A-Z]$/.test(entityNumberChar)) {
    return {
      valid: false,
      normalizedGstin: normalized,
      errorCode: 'INVALID_ENTITY_NUMBER',
      error: 'Invalid entity registration character at position 13 (expected 1–9 or A–Z).',
    };
  }

  if (normalized[13] !== 'Z') {
    return {
      valid: false,
      normalizedGstin: normalized,
      errorCode: 'INVALID_DEFAULT_Z',
      error: 'Position 14 of GSTIN must be the letter "Z".',
    };
  }

  const expectedChecksum = computeGstinChecksum(normalized.slice(0, 14));
  if (!expectedChecksum || normalized[14] !== expectedChecksum) {
    return {
      valid: false,
      normalizedGstin: normalized,
      errorCode: 'INVALID_CHECKSUM',
      error: 'Invalid GSTIN checksum character at position 15.',
    };
  }

  return {
    valid: true,
    normalizedGstin: normalized,
    stateCode,
    stateName,
    pan,
    panEntityType,
  };
};

export const isValidGstin = (input: string): boolean => validateGstin(input).valid;
