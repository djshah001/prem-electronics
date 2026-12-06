import { Router } from 'express';
import { asyncHandler } from '../../core/middlewares/asyncHandler.js';
import { authenticate } from '../../core/middlewares/authGuard.js';
import { honeypotMiddleware } from '../../core/middlewares/honeypot.middleware.js';
import { authLimiter, refreshLimiter } from '../../core/middlewares/rateLimiter.js';
import { turnstileMiddleware } from '../../core/middlewares/turnstile.middleware.js';
import { authController } from './auth.controller.js';

const router = Router();

router.post('/login', authLimiter, asyncHandler(authController.loginCustomer));
router.post('/admin/login', authLimiter, asyncHandler(authController.loginAdmin));

router.post('/register/request-otp', authLimiter, honeypotMiddleware, turnstileMiddleware, asyncHandler(authController.requestSignupOtp));
router.post('/register/resend-otp', authLimiter, asyncHandler(authController.resendSignupOtp));
router.post('/register/verify', authLimiter, asyncHandler(authController.verifySignupAndRegister));
router.post('/register/cancel', authLimiter, asyncHandler(authController.cancelSignupOtp));

router.post('/forgot-password/request-otp', authLimiter, honeypotMiddleware, turnstileMiddleware, asyncHandler(authController.requestCustomerForgotPasswordOtp));
router.post('/forgot-password/resend-otp', authLimiter, asyncHandler(authController.resendCustomerForgotPasswordOtp));
router.post('/forgot-password/verify-otp', authLimiter, asyncHandler(authController.verifyCustomerForgotPasswordOtp));
router.post('/forgot-password/reset', authLimiter, asyncHandler(authController.resetCustomerPassword));
router.post('/forgot-password/cancel', authLimiter, asyncHandler(authController.cancelCustomerForgotPasswordOtp));

router.post('/admin/forgot-password/request-otp', authLimiter, honeypotMiddleware, turnstileMiddleware, asyncHandler(authController.requestAdminForgotPasswordOtp));
router.post('/admin/forgot-password/resend-otp', authLimiter, asyncHandler(authController.resendAdminForgotPasswordOtp));
router.post('/admin/forgot-password/verify-otp', authLimiter, asyncHandler(authController.verifyAdminForgotPasswordOtp));
router.post('/admin/forgot-password/reset', authLimiter, asyncHandler(authController.resetAdminPassword));
router.post('/admin/forgot-password/cancel', authLimiter, asyncHandler(authController.cancelAdminForgotPasswordOtp));

router.post('/refresh', refreshLimiter, asyncHandler(authController.refresh));

router.get('/me', authenticate, asyncHandler(authController.getMe));
router.post('/phone-change/request', authenticate, authLimiter, asyncHandler(authController.phoneChangeRequest));
router.post('/phone-change/verify', authenticate, authLimiter, asyncHandler(authController.phoneChangeVerify));
router.post('/phone-change/complete', authenticate, authLimiter, asyncHandler(authController.phoneChangeComplete));
router.post('/logout', asyncHandler(authController.logout));

export default router;
