import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import test from 'node:test';
import express, { type Request, type Response } from 'express';
import { errorHandler } from './errorHandler.js';
import { honeypotMiddleware } from './honeypot.middleware.js';
import { createTurnstileMiddleware } from './turnstile.middleware.js';
import { extractClientIp, verifyTurnstileToken } from '../services/turnstile.service.js';
import { createContactRouter } from '../../modules/contact/contact.routes.js';
import authRoutes from '../../modules/auth/auth.routes.js';

interface MockResponseState {
  statusCode: number;
  body: Record<string, unknown> | null;
}

const createMockRes = (): { res: Response; state: MockResponseState } => {
  const state: MockResponseState = { statusCode: 200, body: null };
  const res = {
    status(code: number) {
      state.statusCode = code;
      return this;
    },
    json(payload: Record<string, unknown>) {
      state.body = payload;
      return this;
    },
  } as unknown as Response;
  return { res, state };
};

test('honeypotMiddleware blocks non-empty website values before next() and strips empty ones', () => {
  let nextCalled = false;
  const spamReq = {
    method: 'POST',
    originalUrl: '/api/v1/contact',
    ip: '127.0.0.1',
    body: { name: 'Bot', website: 'https://spam.example.com' },
  } as unknown as Request;
  const spamRes = createMockRes();

  honeypotMiddleware(spamReq, spamRes.res, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, false);
  assert.equal(spamRes.state.statusCode, 400);
  assert.equal(spamRes.state.body?.success, false);

  const cleanReq = {
    method: 'POST',
    originalUrl: '/api/v1/contact',
    ip: '127.0.0.1',
    body: { name: 'Customer', website: '   ' },
  } as unknown as Request;
  const cleanRes = createMockRes();
  let cleanNextCalled = false;

  honeypotMiddleware(cleanReq, cleanRes.res, () => {
    cleanNextCalled = true;
  });

  assert.equal(cleanNextCalled, true);
  assert.equal(Object.prototype.hasOwnProperty.call(cleanReq.body, 'website'), false);
});

test('extractClientIp resolves cf-connecting-ip -> x-forwarded-for -> req.ip', () => {
  const cfReq = {
    headers: { 'cf-connecting-ip': '203.0.113.10', 'x-forwarded-for': '198.51.100.1, 10.0.0.1' },
    ip: '127.0.0.1',
  } as unknown as Request;
  assert.equal(extractClientIp(cfReq), '203.0.113.10');

  const xffReq = {
    headers: { 'x-forwarded-for': '198.51.100.2, 10.0.0.1' },
    ip: '127.0.0.1',
  } as unknown as Request;
  assert.equal(extractClientIp(xffReq), '198.51.100.2');

  const fallbackReq = {
    headers: {},
    ip: '192.0.2.5',
  } as unknown as Request;
  assert.equal(extractClientIp(fallbackReq), '192.0.2.5');
});

test('verifyTurnstileToken fails safely on missing secret, network errors, and failed verification', async () => {
  const missingSecret = await verifyTurnstileToken('tok', '1.2.3.4', { secretKey: '' });
  assert.equal(missingSecret.success, false);
  assert.equal(missingSecret.statusCode, 503);

  const networkError = await verifyTurnstileToken('tok', '1.2.3.4', {
    secretKey: 'test-secret',
    fetchFn: async () => {
      throw new Error('network down');
    },
  });
  assert.equal(networkError.success, false);
  assert.equal(networkError.statusCode, 503);

  const rejected = await verifyTurnstileToken('bad-token', '1.2.3.4', {
    secretKey: 'test-secret',
    fetchFn: async () =>
      new Response(JSON.stringify({ success: false, 'error-codes': ['invalid-input-response'] }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
  });
  assert.equal(rejected.success, false);
  assert.equal(rejected.statusCode, 400);

  let capturedBody = '';
  let capturedUrl = '';
  const passed = await verifyTurnstileToken('good-token', '203.0.113.9', {
    secretKey: 'test-secret',
    fetchFn: async (input, init) => {
      capturedUrl = String(input);
      capturedBody = String(init?.body ?? '');
      return new Response(JSON.stringify({ success: true }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    },
  });
  assert.equal(passed.success, true);
  assert.equal(capturedUrl, 'https://challenges.cloudflare.com/turnstile/v0/siteverify');
  const params = new URLSearchParams(capturedBody);
  assert.equal(params.get('secret'), 'test-secret');
  assert.equal(params.get('response'), 'good-token');
  assert.equal(params.get('remoteip'), '203.0.113.9');
});

test('Contact Us route enforces honeypot -> turnstile -> strict validation -> controller', async () => {
  let verifierCalls = 0;
  let inquiryCalls = 0;

  const mockTurnstile = createTurnstileMiddleware(async (token) => {
    verifierCalls += 1;
    if (token === 'valid-token') {
      return { success: true, errorCodes: [], statusCode: 200 };
    }
    return {
      success: false,
      errorCodes: ['invalid-input-response'],
      statusCode: 400,
      message: 'Turnstile failed.',
    };
  });

  const testApp = express();
  testApp.use(express.json());
  testApp.use(
    '/api/v1/contact',
    createContactRouter({
      turnstile: mockTurnstile,
      submitInquiry: async () => {
        inquiryCalls += 1;
      },
    }),
  );
  testApp.use(errorHandler);

  const server = testApp.listen(0, '127.0.0.1');
  await new Promise<void>((resolve) => server.once('listening', resolve));
  const { port } = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${port}/api/v1/contact`;

  try {
    // 1. Honeypot populated: rejected before hitting Turnstile or controller
    const honeypotRes = await fetch(baseUrl, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        name: 'Bot User',
        email: 'bot@example.com',
        subject: 'General Inquiry',
        message: 'Spam message content',
        website: 'http://bot-site.test',
        turnstileToken: 'valid-token',
      }),
    });
    assert.equal(honeypotRes.status, 400);
    assert.equal(verifierCalls, 0);
    assert.equal(inquiryCalls, 0);

    // 2. Missing Turnstile token: rejected before verifier or controller
    const missingTokenRes = await fetch(baseUrl, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        name: 'Asha Patel',
        email: 'asha@example.com',
        subject: 'General Inquiry',
        message: 'Looking for lens pricing.',
        website: '',
      }),
    });
    assert.equal(missingTokenRes.status, 400);
    assert.equal(verifierCalls, 0);
    assert.equal(inquiryCalls, 0);

    // 3. Invalid Turnstile token: verifier called, controller skipped
    const invalidTokenRes = await fetch(baseUrl, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        name: 'Asha Patel',
        email: 'asha@example.com',
        subject: 'General Inquiry',
        message: 'Looking for lens pricing.',
        website: '',
        turnstileToken: 'bad-token',
      }),
    });
    assert.equal(invalidTokenRes.status, 400);
    assert.equal(verifierCalls, 1);
    assert.equal(inquiryCalls, 0);

    // 4. Valid request: website and turnstileToken stripped so .strict() schema passes
    const validRes = await fetch(baseUrl, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        name: 'Asha Patel',
        email: 'asha@example.com',
        phone: '+91 9876543210',
        subject: 'Product Advice & Recommendations',
        message: 'Is the Sony 50mm f/1.4 GM in stock?',
        website: '',
        turnstileToken: 'valid-token',
      }),
    });
    assert.equal(validRes.status, 201);
    assert.equal(verifierCalls, 2);
    assert.equal(inquiryCalls, 1);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});

test('Registration and Forgot Password routes enforce honeypot and missing/failed Turnstile guards', async () => {
  const previousSecret = process.env.TURNSTILE_SECRET_KEY;
  // Cloudflare official always-fail dummy secret key for automated testing
  process.env.TURNSTILE_SECRET_KEY = '2x0000000000000000000000000000000AA';

  const testApp = express();
  testApp.use(express.json());
  testApp.use('/api/v1/auth', authRoutes);
  testApp.use(errorHandler);

  const server = testApp.listen(0, '127.0.0.1');
  await new Promise<void>((resolve) => server.once('listening', resolve));
  const { port } = server.address() as AddressInfo;
  const base = `http://127.0.0.1:${port}/api/v1/auth`;

  try {
    const endpoints = [
      {
        path: '/register/request-otp',
        body: { name: 'Rohan Mehta', phone: '+919876543210', password: 'Password123!' },
      },
      {
        path: '/forgot-password/request-otp',
        body: { phone: '+919876543210' },
      },
      {
        path: '/admin/forgot-password/request-otp',
        body: { phone: '+919876543210' },
      },
    ];

    for (const endpoint of endpoints) {
      const honeypotRes = await fetch(`${base}${endpoint.path}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ...endpoint.body, website: 'spam-bot', turnstileToken: 'XXXX.DUMMY.TOKEN.XXXX' }),
      });
      assert.equal(honeypotRes.status, 400);

      const missingRes = await fetch(`${base}${endpoint.path}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ...endpoint.body, website: '' }),
      });
      assert.equal(missingRes.status, 400);

      // Using dummy secret fails either with 400 (siteverify false) or 503 if offline
      const failedTokenRes = await fetch(`${base}${endpoint.path}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          ...endpoint.body,
          website: '',
          turnstileToken: 'XXXX.DUMMY.TOKEN.XXXX',
        }),
      });
      assert.ok(failedTokenRes.status === 400 || failedTokenRes.status === 503);
    }
  } finally {
    if (previousSecret === undefined) delete process.env.TURNSTILE_SECRET_KEY;
    else process.env.TURNSTILE_SECRET_KEY = previousSecret;
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});
