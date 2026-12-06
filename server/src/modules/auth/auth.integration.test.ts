import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import test from 'node:test';
import { eq } from 'drizzle-orm';
import app from '../../app.js';
import { env } from '../../config/env.js';
import { db, pool } from '../../infrastructure/database/db.js';
import { otpChallenges, users } from '../../infrastructure/database/schema/index.js';
import { authRepository } from './auth.repository.js';

test('revoking an old refresh token invalidates the entire rotated session family', async () => {
  const suffix = crypto.randomUUID();
  const [user] = await db.insert(users).values({
    name: 'OTP Auth Fixture', email: `otp-auth-${suffix}@example.test`, passwordHash: null, isVerified: true,
    authPhoneE164: `+919${suffix.replaceAll('-', '').replace(/[^0-9]/g, '').padEnd(9, '7').slice(0, 9)}`,
    phoneVerifiedAt: new Date(), onboardingCompletedAt: new Date(),
  }).returning();
  try {
    const initial = await authRepository.createSession(user.id, `a${suffix.replaceAll('-', '')}`, new Date(Date.now() + 60_000));
    const rotated = await authRepository.rotateSession(`a${suffix.replaceAll('-', '')}`, `b${suffix.replaceAll('-', '')}`, new Date(Date.now() + 60_000));
    assert.ok(rotated);
    assert.ok(await authRepository.findActiveSession(rotated.sessionId, user.id));
    await authRepository.revokeSessionFamily({ tokenHash: `a${suffix.replaceAll('-', '')}` });
    assert.equal(await authRepository.findActiveSession(rotated.sessionId, user.id), undefined);
    assert.equal(await authRepository.findActiveSession(initial.id, user.id), undefined);
  } finally {
    await db.delete(users).where(eq(users.id, user.id));
  }
});

test('Registration and Forgot Password full HTTP flows succeed with valid Turnstile and empty honeypot', async () => {
  const previousSecret = process.env.TURNSTILE_SECRET_KEY;
  // Cloudflare official always-pass dummy secret key for automated testing
  process.env.TURNSTILE_SECRET_KEY = '1x0000000000000000000000000000000AA';

  const randomDigits = String(Math.floor(100000000 + Math.random() * 899999999));
  const testPhone = `+919${randomDigits}`;
  const origin = env.CLIENT_URL;
  let registeredUserId: string | undefined;

  const server = app.listen(0, '127.0.0.1');
  await new Promise<void>((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });

  const { port } = server.address() as AddressInfo;
  const base = `http://127.0.0.1:${port}/api/v1/auth`;

  try {
    // 1. Register: request OTP with Turnstile + empty honeypot
    const regReq = await fetch(`${base}/register/request-otp`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin },
      body: JSON.stringify({
        name: 'Turnstile Test User',
        phone: testPhone,
        password: 'TestPassword123!',
        website: '',
        turnstileToken: 'XXXX.DUMMY.TOKEN.XXXX',
      }),
    });
    assert.equal(regReq.status, 201);
    const regCookies = regReq.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');
    const regChallenge = ((await regReq.json()) as { data: { challengeId: string } }).data;

    // 2. Register: verify OTP and create user
    const regVerify = await fetch(`${base}/register/verify`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin, cookie: regCookies },
      body: JSON.stringify({
        challengeId: regChallenge.challengeId,
        code: env.OTP_FAKE_CODE,
        name: 'Turnstile Test User',
        password: 'TestPassword123!',
        marketingConsent: false,
        whatsappConsent: false,
      }),
    });
    assert.equal(regVerify.status, 201);
    const regVerifyJson = (await regVerify.json()) as { data: { user: { id: string } } };
    registeredUserId = regVerifyJson.data.user.id;

    // 3. Forgot Password: request OTP with Turnstile + empty honeypot
    const fpReq = await fetch(`${base}/forgot-password/request-otp`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin },
      body: JSON.stringify({
        phone: testPhone,
        website: '',
        turnstileToken: 'XXXX.DUMMY.TOKEN.XXXX',
      }),
    });
    assert.equal(fpReq.status, 201);
    const fpCookies = fpReq.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');
    const fpChallenge = ((await fpReq.json()) as { data: { challengeId: string } }).data;

    // 4. Forgot Password: verify OTP and reset password
    const fpVerify = await fetch(`${base}/forgot-password/verify-otp`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin, cookie: fpCookies },
      body: JSON.stringify({
        challengeId: fpChallenge.challengeId,
        code: env.OTP_FAKE_CODE,
      }),
    });
    assert.equal(fpVerify.status, 200);
    const { resetToken } = ((await fpVerify.json()) as { data: { resetToken: string } }).data;

    const fpReset = await fetch(`${base}/forgot-password/reset`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin },
      body: JSON.stringify({
        resetToken,
        password: 'NewPassword123!',
      }),
    });
    assert.equal(fpReset.status, 200);
  } finally {
    if (previousSecret === undefined) delete process.env.TURNSTILE_SECRET_KEY;
    else process.env.TURNSTILE_SECRET_KEY = previousSecret;
    await db.delete(otpChallenges).where(eq(otpChallenges.canonicalPhone, testPhone));
    if (registeredUserId) {
      await db.delete(users).where(eq(users.id, registeredUserId));
    }
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});

test.after(async () => {
  await pool.end();
});
