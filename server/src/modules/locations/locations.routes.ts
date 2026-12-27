import { Router, type Request, type Response } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../../core/middlewares/asyncHandler.js';
import { AppError, NotFoundError } from '../../core/errors/appError.js';
import { sendSuccess } from '../../core/utils/responseHandler.js';
import { indiaStateCode } from '../pricing/stateCodes.js';

export type PincodeLookupResult = {
  pincode: string;
  city: string;
  district: string;
  state: string;
  stateCode: string | null;
  country: 'India';
  areas: string[];
};

const pincodeParamSchema = z.string().trim().regex(/^\d{6}$/, 'Enter a valid 6-digit Indian PIN code.');

type CacheEntry = { data: PincodeLookupResult; expiresAt: number };
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const pincodeCache = new Map<string, CacheEntry>();

type PostalOfficeRaw = {
  Name?: string;
  District?: string;
  Block?: string;
  Division?: string;
  Region?: string;
  State?: string;
  Country?: string;
};

export const normalizePostalResponse = (pincode: string, payload: unknown): PincodeLookupResult | null => {
  if (!Array.isArray(payload) || payload.length === 0) return null;
  const entry = payload[0] as { Status?: string; PostOffice?: PostalOfficeRaw[] | null };
  if (entry?.Status !== 'Success' || !Array.isArray(entry.PostOffice) || entry.PostOffice.length === 0) {
    return null;
  }

  const primary = entry.PostOffice[0];
  const district = String(primary.District ?? '').trim();
  const state = String(primary.State ?? '').trim();
  const block = String(primary.Block ?? '').trim();

  if (!district && !state) return null;

  const cleanBlock = block && block.toUpperCase() !== 'NA' ? block : '';
  const city =
    cleanBlock &&
    /^(central|north|south|east|west|new)\s+/i.test(district) &&
    !/^(city|taluka|tehsil|sub)\s+/i.test(cleanBlock)
      ? cleanBlock
      : district || cleanBlock || String(primary.Division ?? '').trim();

  const areas = Array.from(
    new Set(
      entry.PostOffice.map((po) => String(po.Name ?? '').trim()).filter(Boolean)
    )
  ).slice(0, 20);

  return {
    pincode,
    city,
    district: district || city,
    state,
    stateCode: indiaStateCode(state) ?? null,
    country: 'India',
    areas,
  };
};

export const lookupIndianPincode = async (rawPincode: string): Promise<PincodeLookupResult> => {
  const pincode = pincodeParamSchema.parse(rawPincode);
  const now = Date.now();
  const cached = pincodeCache.get(pincode);
  if (cached && cached.expiresAt > now) {
    return cached.data;
  }

  let response: globalThis.Response;
  try {
    response = await fetch(`https://api.postalpincode.in/pincode/${encodeURIComponent(pincode)}`, {
      headers: { accept: 'application/json' },
      signal: AbortSignal.timeout(5000),
    });
  } catch (err) {
    const isTimeout = err instanceof DOMException && err.name === 'TimeoutError';
    throw new AppError(
      isTimeout
        ? 'PIN code lookup timed out. Please enter your city and state manually.'
        : 'PIN code lookup service is temporarily unavailable.',
      503
    );
  }

  if (!response.ok) {
    throw new AppError(`PIN code lookup failed with HTTP ${response.status}.`, 503);
  }

  const normalized = normalizePostalResponse(pincode, await response.json());
  if (!normalized) {
    throw new NotFoundError(`No location records found for PIN code ${pincode}.`);
  }

  if (pincodeCache.size > 2000) pincodeCache.clear();
  pincodeCache.set(pincode, { data: normalized, expiresAt: now + CACHE_TTL_MS });
  return normalized;
};

const router = Router();

router.get(
  '/pincode/:pincode',
  asyncHandler(async (req: Request, res: Response) => {
    const result = await lookupIndianPincode(String(req.params.pincode ?? ''));
    sendSuccess(res, result, 'PIN code details fetched.');
  })
);

export default router;
