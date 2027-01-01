import { generateKeyPairSync } from 'node:crypto';
import { INestApplication } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { CommonAuthModule } from '@repo/common-auth';
import { reportClientError } from '@repo/error-reporting';
import { sign } from 'jsonwebtoken';
import request from 'supertest';
import { App } from 'supertest/types';
import { RateLimitModule } from '../auth';
import { configureApp } from '../configure-app';
import { ClientErrorsModule } from './client-errors.module';

jest.mock('@repo/error-reporting', () => ({
  ...jest.requireActual<object>('@repo/error-reporting'),
  reportClientError: jest.fn(),
}));

const keys = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
});

const token = sign(
  { sub: 'user-a', email: 'user-a@example.com' },
  keys.privateKey,
  { algorithm: 'RS256', expiresIn: '5m' },
);

const report = () => ({
  app: 'workplace',
  type: 'TypeError',
  message: "Cannot read properties of undefined (reading 'title')",
  frames: [
    {
      filename: '/workplace/assets/index-abc123.js',
      function: 'Editor/<',
      lineno: 1,
      colno: 2048,
    },
  ],
  operation: 'render',
  route: '/profiles/:id',
  version: '1.4.0',
});

describe('POST /api/client-errors', () => {
  let app: INestApplication<App>;
  const previousKey = process.env.JWT_PUBLIC_KEY;

  beforeAll(async () => {
    process.env.JWT_PUBLIC_KEY = keys.publicKey;
    const moduleRef = await Test.createTestingModule({
      imports: [CommonAuthModule, RateLimitModule, ClientErrorsModule],
    }).compile();
    app = configureApp(
      moduleRef.createNestApplication<NestExpressApplication>(),
    );
    await app.init();
  });

  afterAll(async () => {
    await app.close();
    if (previousKey === undefined) delete process.env.JWT_PUBLIC_KEY;
    else process.env.JWT_PUBLIC_KEY = previousKey;
  });

  beforeEach(() => jest.mocked(reportClientError).mockClear());

  const send = (body: object) =>
    request(app.getHttpServer())
      .post('/api/client-errors')
      .set('Authorization', `Bearer ${token}`)
      .send(body);

  it('passes a report on under the name of the app', async () => {
    await send(report()).expect(204);
    expect(reportClientError).toHaveBeenCalledWith(
      'workplace',
      {
        type: 'TypeError',
        message: "Cannot read properties of undefined (reading 'title')",
        frames: [
          {
            filename: '/workplace/assets/index-abc123.js',
            function: 'Editor/<',
            lineno: 1,
            colno: 2048,
          },
        ],
      },
      { operation: 'render', route: '/profiles/:id', version: '1.4.0' },
    );
  });

  it('takes reports of signed-in users only', async () => {
    await request(app.getHttpServer())
      .post('/api/client-errors')
      .send(report())
      .expect(401);
    expect(reportClientError).not.toHaveBeenCalled();
  });

  it.each([
    ['an unknown app', { app: 'web' }],
    ['a full address of a page', { route: '/profiles/1?name=alex' }],
    [
      'a file of another site',
      {
        frames: [
          {
            filename: 'https://evil.example/x.js',
            function: 'x',
            lineno: 1,
            colno: 1,
          },
        ],
      },
    ],
    [
      'too many calls',
      {
        frames: Array.from({ length: 51 }, () => report().frames[0]),
      },
    ],
    ['an unknown field', { email: 'alex@example.com' }],
  ])('refuses %s', async (_name, change) => {
    await send({ ...report(), ...change }).expect(400);
    expect(reportClientError).not.toHaveBeenCalled();
  });
});
