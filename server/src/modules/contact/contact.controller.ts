import type { NextFunction, Request, Response } from 'express';
import { sendCreated } from '../../core/utils/responseHandler.js';
import { contactSubmissionSchema, type ContactSubmissionInput } from './contact.schema.js';
import { contactService } from './contact.service.js';

export const validateContactSubmission = (req: Request, _res: Response, next: NextFunction): void => {
  req.body = contactSubmissionSchema.parse(req.body);
  next();
};

export const createContactController = (submitInquiry = contactService.submitInquiry) => ({
  async submit(req: Request, res: Response): Promise<void> {
    const input = contactSubmissionSchema.parse(req.body) as ContactSubmissionInput;
    await submitInquiry(input);
    sendCreated(
      res,
      { submitted: true },
      'Your message has been sent successfully! Our team will get back to you within 24 hours.',
    );
  },
});

export const contactController = createContactController();
