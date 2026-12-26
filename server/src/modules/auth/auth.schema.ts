import { z } from 'zod';

export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters.')
  .max(128, 'Password cannot exceed 128 characters.');

export const otpRequestSchema = z.object({
  phone: z.string().trim().min(8).max(30),
});

export const otpChallengeSchema = z.object({
  challengeId: z.string().uuid(),
});

export const otpVerifySchema = otpChallengeSchema.extend({
  code: z.string().regex(/^\d{6}$/, 'Enter the 6-digit OTP.'),
});

export const loginSchema = z.object({
  phone: z.string().trim().min(8).max(30),
  password: z.string().min(1, 'Password is required.').max(128),
});

export const signupOtpRequestSchema = z.object({
  name: z.string().trim().min(2, 'Enter your full name.').max(100),
  phone: z.string().trim().min(8).max(30),
  password: passwordSchema,
  email: z.string().trim().email('Enter a valid email address.').max(255).optional().or(z.literal('')),
});

export const signupVerifySchema = otpVerifySchema.extend({
  name: z.string().trim().min(2, 'Enter your full name.').max(100),
  password: passwordSchema,
  email: z.string().trim().email('Enter a valid email address.').max(255).optional().or(z.literal('')),
  marketingConsent: z.boolean().default(false),
  whatsappConsent: z.boolean().default(false),
});

export const forgotPasswordResetSchema = z.object({
  resetToken: z.string().min(32).max(256),
  password: passwordSchema,
});

export const phoneChangeRequestSchema = z.discriminatedUnion('stage', [
  z.object({ stage: z.literal('current') }),
  z.object({ stage: z.literal('new'), phone: z.string().trim().min(8).max(30) }),
]);

export const phoneChangeCompleteSchema = z.object({
  currentProof: z.string().min(32).max(256),
  newProof: z.string().min(32).max(256),
});

export type OtpRequestInput = z.infer<typeof otpRequestSchema>;
export type OtpVerifyInput = z.infer<typeof otpVerifySchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type SignupOtpRequestInput = z.infer<typeof signupOtpRequestSchema>;
export type SignupVerifyInput = z.infer<typeof signupVerifySchema>;
export type ForgotPasswordResetInput = z.infer<typeof forgotPasswordResetSchema>;
export type PhoneChangeRequestInput = z.infer<typeof phoneChangeRequestSchema>;
export type PhoneChangeCompleteInput = z.infer<typeof phoneChangeCompleteSchema>;
