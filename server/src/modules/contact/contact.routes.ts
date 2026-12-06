import { Router, type RequestHandler } from 'express';
import { asyncHandler } from '../../core/middlewares/asyncHandler.js';
import { honeypotMiddleware } from '../../core/middlewares/honeypot.middleware.js';
import { contactLimiter } from '../../core/middlewares/rateLimiter.js';
import { turnstileMiddleware } from '../../core/middlewares/turnstile.middleware.js';
import { createContactController, validateContactSubmission } from './contact.controller.js';
import { contactService } from './contact.service.js';

export interface ContactRouterDeps {
  turnstile?: RequestHandler;
  submitInquiry?: typeof contactService.submitInquiry;
}

export const createContactRouter = (deps: ContactRouterDeps = {}) => {
  const router = Router();
  const controller = createContactController(deps.submitInquiry);

  router.post(
    '/',
    contactLimiter,
    honeypotMiddleware,
    deps.turnstile ?? turnstileMiddleware,
    validateContactSubmission,
    asyncHandler(controller.submit),
  );

  return router;
};

export default createContactRouter();
