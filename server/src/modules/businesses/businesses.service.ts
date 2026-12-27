import { AppError, ConflictError, NotFoundError } from '../../core/errors/appError.js';
import { validateGstin } from '../../infrastructure/gst/gstin.js';
import { businessesRepository } from './businesses.repository.js';
import type { CreateBusinessInput, UpdateBusinessInput } from './businesses.schema.js';

export const businessesService = {
  list(userId: string) {
    return businessesRepository.list(userId);
  },

  async create(userId: string, input: CreateBusinessInput) {
    const gstValidation = validateGstin(input.gstin);
    if (!gstValidation.valid || !gstValidation.stateCode || !gstValidation.stateName) {
      throw new AppError(gstValidation.error ?? 'Invalid GSTIN format or checksum.', 400);
    }

    const registeredAddress = {
      ...input.registeredAddress,
      country: input.registeredAddress.country || 'India',
      source: 'customer' as const,
    };
    const billingAddress = {
      ...(input.billingAddress ?? input.registeredAddress),
      country: (input.billingAddress ?? input.registeredAddress).country || 'India',
      source: 'customer' as const,
    };

    return businessesRepository.createManual(userId, {
      gstin: gstValidation.normalizedGstin,
      legalName: input.legalName,
      tradeName: input.tradeName,
      taxpayerType: input.taxpayerType,
      registrationStateCode: gstValidation.stateCode,
      registrationStateName: gstValidation.stateName,
      registeredAddress,
      billingAddress,
      nickname: input.nickname,
      contactPerson: input.contactPerson,
      contactPhone: input.contactPhone,
      contactEmail: input.contactEmail,
      isDefault: input.isDefault,
    });
  },

  async update(userId: string, id: string, input: UpdateBusinessInput) {
    const { version, ...data } = input;
    const result = await businessesRepository.update(id, userId, version, data);
    if (result.kind === 'missing') throw new NotFoundError('Business profile not found.');
    if (result.kind === 'conflict') throw new ConflictError('This business profile changed in another session. Refresh and retry.');
    return result.profile;
  },

  async archive(userId: string, id: string) {
    if (!(await businessesRepository.archive(id, userId))) {
      throw new NotFoundError('Business profile not found.');
    }
  },
};
