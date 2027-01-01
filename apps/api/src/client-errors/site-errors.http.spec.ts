import { INestApplication } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { reportClientError } from '@repo/error-reporting';
import request from 'supertest';
import { App } from 'supertest/types';
import { RateLimitModule } from '../auth';
import { configureApp } from '../configure-app';
import { SiteErrorsController } from './site-errors.controller';

jest.mock('@repo/error-reporting', () => ({
  ...jest.requireActual<object>('@repo/error-reporting'),
  reportClientError: jest.fn(),
}));

const frame = {
  filename: '/_next/static/chunks/0~abc-_1.js',
  function: 'search',
  lineno: 1,
  colno: 2048,
};
const report = {
  type: 'TypeError',
  message: "Cannot read properties of undefined (reading 'title')",
  frames: [frame],
  operation: 'error',
  route: '/business/features',
  version: '531',
};

describe('POST /api/site-errors', () => {
  let app: INestApplication<App>;

  // Anew for each test, so that none uses up the limit of another
  beforeEach(async () => {
    jest.mocked(reportClientError).mockClear();
    const moduleRef = await Test.createTestingModule({
      imports: [RateLimitModule],
      controllers: [SiteErrorsController],
    }).compile();
    app = configureApp(
      moduleRef.createNestApplication<NestExpressApplication>(),
    );
    await app.init();
  });

  afterEach(() => app.close());

  const send = (change: object = {}) =>
    request(app.getHttpServer())
      .post('/api/site-errors')
      .send({ ...report, ...change });

  it('passes a report of a visitor without an account on', async () => {
    await send().expect(204);
    const { type, message, frames, ...context } = report;
    expect(reportClientError).toHaveBeenCalledWith(
      'web',
      { type, message, frames },
      context,
      { maxPerDay: expect.any(Number) as number },
    );
  });

  it.each(['/', '/r/:code', '/o/:code', '/:missing'])(
    'takes the page %s',
    (route) => send({ route }).expect(204),
  );

  it.each([
    ['the code of a resume', { route: '/r/2Syf4M7oT8FUSCoe-_x1Zw' }],
    ['the name of a link', { route: '/r/jane-doe' }],
    ['a whole named link', { route: '/r/jane-doe/backend' }],
    ['a query', { route: '/faq?q=alex' }],
    [
      'an inline script, which has the address of its page',
      { frames: [{ ...frame, filename: '/r/jane-doe/backend' }] },
    ],
    ['the name of another app', { app: 'workplace' }],
    ['a version that is no number', { version: 'alex' }],
  ])('refuses %s', async (_name, change) => {
    await send(change).expect(400);
    expect(reportClientError).not.toHaveBeenCalled();
  });

  it('limits how many one address can send', async () => {
    for (let i = 0; i < 10; i += 1) {
      await send().expect(204);
    }
    await send().expect(429);
  });
});
