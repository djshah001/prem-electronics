import type { NextFunction, Request, Response } from 'express';
import logger from '../logger/logger.js';
import { sendError } from '../utils/responseHandler.js';

/**
 * Reject automated submissions that populate the hidden honeypot field (`website`)
 * before running Turnstile verification, schema validation, or business logic.
 */
export const honeypotMiddleware = (req: Request, res: Response, next: NextFunction): void => {
  if (req.body && typeof req.body === 'object' && Object.prototype.hasOwnProperty.call(req.body, 'website')) {
    const honeypotValue: unknown = (req.body as Record<string, unknown>).website;
    const isFilled =
      typeof honeypotValue === 'string'
        ? honeypotValue.trim().length > 0
        : honeypotValue !== undefined && honeypotValue !== null && honeypotValue !== false;

    if (isFilled) {
      logger.warn(`Honeypot triggered on ${req.method} ${req.originalUrl}`, { ip: req.ip });
      sendError(res, 'Unable to process request.', 400);
      return;
    }

    delete (req.body as Record<string, unknown>).website;
  }

  next();
};
