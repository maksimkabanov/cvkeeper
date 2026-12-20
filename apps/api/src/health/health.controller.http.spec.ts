import { INestApplication } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { configureApp } from '../configure-app';
import { PrismaService } from '../prisma.service';
import { HealthController } from './health.controller';

describe('GET /api/health', () => {
  let app: INestApplication<App>;
  const prisma = { $queryRaw: jest.fn() };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [{ provide: PrismaService, useValue: prisma }],
    }).compile();
    moduleRef.useLogger(false);
    app = configureApp(
      moduleRef.createNestApplication<NestExpressApplication>(),
    );
    await app.init();
  });

  afterAll(() => app.close());

  beforeEach(() => prisma.$queryRaw.mockReset());

  it('answers 200 when the database answers, never to be cached', async () => {
    prisma.$queryRaw.mockResolvedValue([{ '?column?': 1 }]);

    const response = await request(app.getHttpServer())
      .get('/api/health')
      .expect(200);

    expect(response.body).toEqual({ status: 'ok' });
    expect(response.headers['cache-control']).toBe('no-store');
    expect(prisma.$queryRaw).toHaveBeenCalledTimes(1);
  });

  it('answers 503 when the database does not', async () => {
    prisma.$queryRaw.mockRejectedValue(new Error('connect ECONNREFUSED'));

    const response = await request(app.getHttpServer())
      .get('/api/health')
      .expect(503);

    expect(JSON.stringify(response.body)).not.toContain('ECONNREFUSED');
  });
});
