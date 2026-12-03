import crypto from 'crypto';
import type { Request, Response } from 'express';
import { env } from '../../config/env.js';
import { sendCreated, sendSuccess } from '../../core/utils/responseHandler.js';
import { authService } from './auth.service.js';
import {
  forgotPasswordResetSchema,
  loginSchema,
  otpChallengeSchema,
  otpRequestSchema,
  otpVerifySchema,
  phoneChangeCompleteSchema,
  phoneChangeRequestSchema,
  signupOtpRequestSchema,
  signupVerifySchema,
} from './auth.schema.js';

const ACCESS_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  maxAge: 15 * 60 * 1000,
  path: '/',
};

const REFRESH_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  maxAge: env.REFRESH_TOKEN_DAYS * 24 * 60 * 60 * 1000,
  path: '/api/v1/auth',
};

const FLOW_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: env.NODE_ENV === 'production',
  sameSite: 'strict' as const,
  maxAge: Math.max(env.OTP_LIFETIME_SECONDS, 600) * 1000,
  path: '/api/v1/auth',
};

const CLEAR_COOKIE_OPTIONS = { httpOnly: true, secure: env.NODE_ENV === 'production', sameSite: 'lax' as const, path: '/' };

const setSessionCookies = (res: Response, accessToken: string, refreshToken: string) => {
  res.cookie('accessToken', accessToken, ACCESS_COOKIE_OPTIONS);
  res.cookie('refreshToken', refreshToken, REFRESH_COOKIE_OPTIONS);
  res.setHeader('Cache-Control', 'no-store');
};

const context = (req: Request) => ({ ip: req.ip || req.socket.remoteAddress || 'unknown', userAgent: req.get('user-agent') ?? 'unknown' });
const newFlowBinding = () => crypto.randomBytes(32).toString('base64url');
const requireFlowBinding = (req: Request): string => {
  const value = req.cookies?.otpFlow as string | undefined;
  if (!value) throw Object.assign(new Error('OTP browser session expired. Request a new code.'), { statusCode: 401, isOperational: true, details: { code: 'session_expired' } });
  return value;
};

const loginWithPassword = (audience: 'customer' | 'admin') => async (req: Request, res: Response) => {
  const input = loginSchema.parse(req.body);
  const result = await authService.loginWithPassword(input, audience);
  setSessionCookies(res, result.accessToken, result.refreshToken);
  sendSuccess(res, { user: result.user, onboardingRequired: false as const }, 'Signed in successfully.');
};

const requestForgotPasswordOtp = (audience: 'customer' | 'admin') => async (req: Request, res: Response) => {
  const { phone } = otpRequestSchema.parse(req.body);
  const binding = newFlowBinding();
  const result = await authService.requestForgotPasswordOtp(phone, audience, binding, context(req));
  res.cookie('otpFlow', binding, FLOW_COOKIE_OPTIONS);
  sendCreated(res, result, 'If an eligible account exists, an OTP has been sent.');
};

const resendForgotPasswordOtp = (audience: 'customer' | 'admin') => async (req: Request, res: Response) => {
  const { challengeId } = otpChallengeSchema.parse(req.body);
  const result = await authService.resendForgotPasswordOtp(challengeId, audience, requireFlowBinding(req), context(req));
  sendSuccess(res, result, 'OTP resend requested.');
};

const verifyForgotPasswordOtp = (audience: 'customer' | 'admin') => async (req: Request, res: Response) => {
  const input = otpVerifySchema.parse(req.body);
  const result = await authService.verifyForgotPasswordOtp(input, audience, requireFlowBinding(req));
  res.clearCookie('otpFlow', { ...CLEAR_COOKIE_OPTIONS, sameSite: 'strict', path: '/api/v1/auth' });
  sendSuccess(res, result, 'Phone verified. Set your new password.');
};

const resetForgotPassword = (audience: 'customer' | 'admin') => async (req: Request, res: Response) => {
  const input = forgotPasswordResetSchema.parse(req.body);
  await authService.resetPasswordWithToken(input, audience);
  sendSuccess(res, null, 'Password updated successfully. Please sign in.');
};

const cancelForgotPasswordOtp = (audience: 'customer' | 'admin') => async (req: Request, res: Response) => {
  const { challengeId } = otpChallengeSchema.parse(req.body);
  await authService.cancelForgotPasswordOtp(challengeId, audience, requireFlowBinding(req));
  sendSuccess(res, null, 'OTP session cancelled.');
};

export const authController = {
  loginCustomer: loginWithPassword('customer'),
  loginAdmin: loginWithPassword('admin'),

  async requestSignupOtp(req: Request, res: Response) {
    const input = signupOtpRequestSchema.parse(req.body);
    const binding = newFlowBinding();
    const result = await authService.requestSignupOtp(input, binding, context(req));
    res.cookie('otpFlow', binding, FLOW_COOKIE_OPTIONS);
    sendCreated(res, result, 'OTP sent to verify your mobile number.');
  },

  async resendSignupOtp(req: Request, res: Response) {
    const { challengeId } = otpChallengeSchema.parse(req.body);
    const result = await authService.resendSignupOtp(challengeId, requireFlowBinding(req), context(req));
    sendSuccess(res, result, 'OTP resend requested.');
  },

  async verifySignupAndRegister(req: Request, res: Response) {
    const input = signupVerifySchema.parse(req.body);
    const result = await authService.verifySignupAndRegister(input, requireFlowBinding(req));
    setSessionCookies(res, result.accessToken, result.refreshToken);
    res.clearCookie('otpFlow', { ...CLEAR_COOKIE_OPTIONS, sameSite: 'strict', path: '/api/v1/auth' });
    sendCreated(res, { user: result.user, onboardingRequired: false as const }, 'Account created successfully.');
  },

  async cancelSignupOtp(req: Request, res: Response) {
    const { challengeId } = otpChallengeSchema.parse(req.body);
    await authService.cancelSignupOtp(challengeId, requireFlowBinding(req));
    sendSuccess(res, null, 'OTP session cancelled.');
  },

  requestCustomerForgotPasswordOtp: requestForgotPasswordOtp('customer'),
  resendCustomerForgotPasswordOtp: resendForgotPasswordOtp('customer'),
  verifyCustomerForgotPasswordOtp: verifyForgotPasswordOtp('customer'),
  resetCustomerPassword: resetForgotPassword('customer'),
  cancelCustomerForgotPasswordOtp: cancelForgotPasswordOtp('customer'),

  requestAdminForgotPasswordOtp: requestForgotPasswordOtp('admin'),
  resendAdminForgotPasswordOtp: resendForgotPasswordOtp('admin'),
  verifyAdminForgotPasswordOtp: verifyForgotPasswordOtp('admin'),
  resetAdminPassword: resetForgotPassword('admin'),
  cancelAdminForgotPasswordOtp: cancelForgotPasswordOtp('admin'),

  async phoneChangeRequest(req: Request, res: Response) {
    const input = phoneChangeRequestSchema.parse(req.body);
    const result = await authService.requestPhoneChange(req.user!.id, req.user!.sid, input.stage, input.stage === 'new' ? input.phone : undefined, context(req));
    sendCreated(res, result, 'OTP sent for phone verification.');
  },

  async phoneChangeVerify(req: Request, res: Response) {
    const stage = req.body?.stage === 'current' ? 'current' : 'new';
    const input = otpVerifySchema.parse(req.body);
    const result = await authService.verifyPhoneChange(req.user!.id, req.user!.sid, input, stage);
    sendSuccess(res, result, 'Phone ownership verified.');
  },

  async phoneChangeComplete(req: Request, res: Response) {
    const result = await authService.completePhoneChange(req.user!.id, req.user!.sid, phoneChangeCompleteSchema.parse(req.body));
    setSessionCookies(res, result.accessToken, result.refreshToken);
    sendSuccess(res, { user: result.user }, 'Login phone changed. Other sessions were signed out.');
  },

  async getMe(req: Request, res: Response) {
    sendSuccess(res, await authService.getMe(req.user!.id));
  },

  async refresh(req: Request, res: Response) {
    const refreshToken = req.cookies?.refreshToken as string | undefined;
    if (!refreshToken) return res.status(401).json({ success: false, message: 'No refresh session provided.' });
    const session = await authService.refresh(refreshToken);
    setSessionCookies(res, session.accessToken, session.refreshToken);
    sendSuccess(res, { user: session.user }, 'Session refreshed.');
  },

  async logout(req: Request, res: Response) {
    await authService.logout(req.cookies?.refreshToken as string | undefined, req.cookies?.accessToken as string | undefined);
    res.clearCookie('accessToken', CLEAR_COOKIE_OPTIONS);
    res.clearCookie('refreshToken', { ...CLEAR_COOKIE_OPTIONS, path: '/api/v1/auth' });
    res.clearCookie('otpFlow', { ...CLEAR_COOKIE_OPTIONS, sameSite: 'strict', path: '/api/v1/auth' });
    sendSuccess(res, null, 'Logged out successfully.');
  },
};
