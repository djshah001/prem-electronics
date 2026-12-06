import type { Request } from 'express';
import { env } from '../../config/env.js';
import logger from '../logger/logger.js';

const TURNSTILE_VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const TURNSTILE_TIMEOUT_MS = 5_000;

interface TurnstileSiteVerifyResponse {
  success?: boolean;
  'error-codes'?: string[];
}

export interface TurnstileVerificationResult {
  success: boolean;
  errorCodes: string[];
  statusCode: number;
  message?: string;
}

export interface TurnstileVerifyOptions {
  secretKey?: string;
  fetchFn?: typeof fetch;
  timeoutMs?: number;
}

const firstHeaderValue = (header: string | string[] | undefined): string | undefined => {
  if (typeof header === 'string') return header;
  if (Array.isArray(header) && header.length > 0) return header[0];
  return undefined;
};

/**
 * Resolve the client IP with Cloudflare / reverse-proxy headers taking precedence over req.ip.
 */
export const extractClientIp = (req: Request): string | undefined => {
  const cfConnectingIp = firstHeaderValue(req.headers['cf-connecting-ip'])?.trim();
  if (cfConnectingIp) return cfConnectingIp;

  const forwardedFor = firstHeaderValue(req.headers['x-forwarded-for']);
  if (forwardedFor) {
    const firstIp = forwardedFor.split(',')[0]?.trim();
    if (firstIp) return firstIp;
  }

  const reqIp = req.ip?.trim();
  return reqIp || undefined;
};

export const verifyTurnstileToken = async (
  token: string,
  remoteIp?: string,
  options: TurnstileVerifyOptions = {},
): Promise<TurnstileVerificationResult> => {
  const trimmedToken = token.trim();
  if (!trimmedToken) {
    return {
      success: false,
      errorCodes: ['missing-input-response'],
      statusCode: 400,
      message: 'Please complete the security verification before submitting.',
    };
  }

  const secretKey =
    options.secretKey !== undefined
      ? options.secretKey.trim()
      : (process.env.TURNSTILE_SECRET_KEY?.trim() || env.TURNSTILE_SECRET_KEY || '');

  if (!secretKey) {
    logger.error('Turnstile verification rejected because TURNSTILE_SECRET_KEY is not configured.');
    return {
      success: false,
      errorCodes: ['missing-secret-key'],
      statusCode: 503,
      message: 'Security verification is temporarily unavailable. Please try again later.',
    };
  }

  const payload = new URLSearchParams({
    secret: secretKey,
    response: trimmedToken,
  });
  if (remoteIp) {
    payload.set('remoteip', remoteIp);
  }

  const fetchFn = options.fetchFn ?? fetch;
  const timeoutMs = options.timeoutMs ?? TURNSTILE_TIMEOUT_MS;

  try {
    const response = await fetchFn(TURNSTILE_VERIFY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: payload.toString(),
      signal: AbortSignal.timeout(timeoutMs),
    });

    if (!response.ok) {
      logger.warn(`Turnstile siteverify returned HTTP ${response.status}`);
      return {
        success: false,
        errorCodes: ['siteverify-http-error'],
        statusCode: 503,
        message: 'Security verification service could not be reached. Please try again.',
      };
    }

    const data = (await response.json()) as TurnstileSiteVerifyResponse;
    if (data.success !== true) {
      const errorCodes = Array.isArray(data['error-codes']) ? data['error-codes'] : [];
      logger.warn('Turnstile verification failed.', { errorCodes });
      return {
        success: false,
        errorCodes,
        statusCode: 400,
        message: 'Security verification failed or expired. Please try again.',
      };
    }

    return {
      success: true,
      errorCodes: [],
      statusCode: 200,
    };
  } catch (error) {
    logger.error('Turnstile verification network error.', {
      message: error instanceof Error ? error.message : String(error),
    });
    return {
      success: false,
      errorCodes: ['siteverify-network-error'],
      statusCode: 503,
      message: 'Security verification timed out. Please try again.',
    };
  }
};
