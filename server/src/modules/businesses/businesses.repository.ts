import { and, asc, eq, sql } from 'drizzle-orm';
import { db } from '../../infrastructure/database/db.js';
import {
  businessProfiles,
  gstVerifications,
  type BusinessAddress,
} from '../../infrastructure/database/schema/index.js';

export type ManualBusinessRecordInput = {
  gstin: string;
  legalName: string;
  tradeName: string;
  taxpayerType: string;
  registrationStateCode: string;
  registrationStateName: string;
  registeredAddress: BusinessAddress;
  billingAddress: BusinessAddress;
  nickname?: string;
  contactPerson?: string;
  contactPhone?: string;
  contactEmail?: string;
  isDefault: boolean;
};

export const businessesRepository = {
  async list(userId: string) {
    return db
      .select()
      .from(businessProfiles)
      .where(and(eq(businessProfiles.userId, userId), eq(businessProfiles.isArchived, false)))
      .orderBy(sql`${businessProfiles.isDefault} DESC`, asc(businessProfiles.createdAt));
  },

  async findById(id: string, userId: string) {
    const [profile] = await db
      .select()
      .from(businessProfiles)
      .where(and(eq(businessProfiles.id, id), eq(businessProfiles.userId, userId), eq(businessProfiles.isArchived, false)))
      .limit(1);
    return profile;
  },

  async findVerificationById(id: string, userId: string) {
    const [verification] = await db
      .select()
      .from(gstVerifications)
      .where(and(eq(gstVerifications.id, id), eq(gstVerifications.userId, userId)))
      .limit(1);
    return verification;
  },

  async createManual(userId: string, input: ManualBusinessRecordInput) {
    return db.transaction(async (tx) => {
      const now = new Date();
      // Preserve existing gst_verifications audit relation using offline checksum validation
      const [auditRecord] = await tx
        .insert(gstVerifications)
        .values({
          userId,
          gstin: input.gstin,
          provider: 'offline',
          registrationStatus: 'format_valid',
          legalName: input.legalName,
          tradeName: input.tradeName,
          taxpayerType: input.taxpayerType,
          stateCode: input.registrationStateCode,
          stateName: input.registrationStateName,
          principalAddress: input.registeredAddress,
          additionalAddresses: [],
          providerPayload: { validationMode: 'offline_format_checksum' },
          checkedAt: now,
          expiresAt: new Date('2099-12-31T23:59:59.000Z'),
        })
        .returning();

      const [existing] = await tx
        .select()
        .from(businessProfiles)
        .where(and(eq(businessProfiles.userId, userId), eq(businessProfiles.gstin, input.gstin)))
        .for('update')
        .limit(1);

      const hasOtherActive = await tx
        .select({ id: businessProfiles.id })
        .from(businessProfiles)
        .where(and(eq(businessProfiles.userId, userId), eq(businessProfiles.isArchived, false)))
        .limit(1);

      const shouldDefault = input.isDefault || !hasOtherActive[0];
      if (shouldDefault) {
        await tx.update(businessProfiles).set({ isDefault: false }).where(eq(businessProfiles.userId, userId));
      }

      const payload = {
        verificationId: auditRecord.id,
        gstin: input.gstin,
        legalName: input.legalName,
        tradeName: input.tradeName,
        taxpayerType: input.taxpayerType,
        registrationStatus: 'format_valid',
        registrationStateCode: input.registrationStateCode,
        registrationStateName: input.registrationStateName,
        registeredAddress: input.registeredAddress,
        billingAddress: input.billingAddress,
        nickname: input.nickname,
        contactPerson: input.contactPerson,
        contactPhone: input.contactPhone,
        contactEmail: input.contactEmail,
        isDefault: shouldDefault,
        isArchived: false,
        verifiedAt: now,
      };

      if (existing) {
        const [profile] = await tx
          .update(businessProfiles)
          .set({ ...payload, version: existing.version + 1, updatedAt: now })
          .where(eq(businessProfiles.id, existing.id))
          .returning();
        return profile;
      }

      const [profile] = await tx
        .insert(businessProfiles)
        .values({ userId, ...payload })
        .returning();
      return profile;
    });
  },

  async update(id: string, userId: string, version: number, data: Partial<typeof businessProfiles.$inferInsert>) {
    return db.transaction(async (tx) => {
      const [current] = await tx
        .select()
        .from(businessProfiles)
        .where(and(eq(businessProfiles.id, id), eq(businessProfiles.userId, userId), eq(businessProfiles.isArchived, false)))
        .for('update')
        .limit(1);
      if (!current) return { kind: 'missing' as const };
      if (current.version !== version) return { kind: 'conflict' as const };
      if (data.isDefault) {
        await tx.update(businessProfiles).set({ isDefault: false }).where(eq(businessProfiles.userId, userId));
      }
      const [profile] = await tx
        .update(businessProfiles)
        .set({ ...data, version: current.version + 1, updatedAt: new Date() })
        .where(eq(businessProfiles.id, id))
        .returning();
      return { kind: 'ok' as const, profile };
    });
  },

  async archive(id: string, userId: string) {
    return db.transaction(async (tx) => {
      const [current] = await tx
        .select()
        .from(businessProfiles)
        .where(and(eq(businessProfiles.id, id), eq(businessProfiles.userId, userId), eq(businessProfiles.isArchived, false)))
        .for('update')
        .limit(1);
      if (!current) return false;
      await tx
        .update(businessProfiles)
        .set({ isArchived: true, isDefault: false, version: current.version + 1, updatedAt: new Date() })
        .where(eq(businessProfiles.id, id));
      if (current.isDefault) {
        const [replacement] = await tx
          .select({ id: businessProfiles.id })
          .from(businessProfiles)
          .where(and(eq(businessProfiles.userId, userId), eq(businessProfiles.isArchived, false)))
          .orderBy(asc(businessProfiles.createdAt))
          .limit(1);
        if (replacement) {
          await tx.update(businessProfiles).set({ isDefault: true, updatedAt: new Date() }).where(eq(businessProfiles.id, replacement.id));
        }
      }
      return true;
    });
  },
};
