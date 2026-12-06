import type { NextFunction, Request, Response } from 'express';
import { extractClientIp, verifyTurnstileToken, type TurnstileVerificationResult } from '../services/turnstile.service.js';
import { sendError } from '../utils/responseHandler.js';

export type TurnstileVerifier = (token: string, remoteIp?: string) => Promise<TurnstileVerificationResult>;

/**
 * Express middleware that verifies `req.body.turnstileToken` via Cloudflare Turnstile
 * and strips it from `req.body` before downstream strict validation/controllers run.
 */
export const createTurnstileMiddleware = (verifier: TurnstileVerifier = verifyTurnstileToken) => {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const rawToken: unknown = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>).turnstileToken : undefined;

    if (typeof rawToken !== 'string' || rawToken.trim().length === 0) {
      sendError(res, 'Please complete the security verification before submitting.', 400);
      return;
    }

    const remoteIp = extractClientIp(req);
    const result = await verifier(rawToken, remoteIp);

    if (!result.success) {
      sendError(res, result.message ?? 'Security verification failed. Please try again.', result.statusCode);
      return;
    }

    delete (req.body as Record<string, unknown>).turnstileToken;
    next();
  };
};

export const turnstileMiddleware = createTurnstileMiddleware();
