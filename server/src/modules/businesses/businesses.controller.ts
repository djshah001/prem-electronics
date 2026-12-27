import type { Request, Response } from 'express';
import { sendCreated, sendNoContent, sendSuccess } from '../../core/utils/responseHandler.js';
import { businessesService } from './businesses.service.js';
import { businessIdSchema, createBusinessSchema, updateBusinessSchema } from './businesses.schema.js';

export const businessesController = {
  async list(req: Request, res: Response) {
    sendSuccess(res, await businessesService.list(req.user!.id));
  },
  async create(req: Request, res: Response) {
    sendCreated(
      res,
      await businessesService.create(req.user!.id, createBusinessSchema.parse(req.body)),
      'Business details saved.',
    );
  },
  async update(req: Request, res: Response) {
    sendSuccess(
      res,
      await businessesService.update(
        req.user!.id,
        businessIdSchema.parse(req.params.id),
        updateBusinessSchema.parse(req.body),
      ),
      'Business profile updated.',
    );
  },
  async archive(req: Request, res: Response) {
    await businessesService.archive(req.user!.id, businessIdSchema.parse(req.params.id));
    sendNoContent(res);
  },
};
