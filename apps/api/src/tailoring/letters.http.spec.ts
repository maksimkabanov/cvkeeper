import { generateKeyPairSync } from 'node:crypto';
import { INestApplication } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { sign } from 'jsonwebtoken';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../app.module';
import { configureApp } from '../configure-app';
import { PrismaService } from '../prisma.service';
import { VACANCY_MAX_LENGTH } from './dto/tailoring.dto';
import { LETTER_MAX_LENGTH } from './letter';
import { LetterQueue } from './letter-queue';
import { ResumeTailor } from './resume-tailor';

const URL = '/api/letters';
const BODY = { profileId: 'pd-1', vacancy: 'Backend developer', wishes: '' };

const keys = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
});

describe('letters HTTP API', () => {
  let app: INestApplication<App>;
  const tailor = { enabled: true };
  const queue = { add: jest.fn(), of: jest.fn(), change: jest.fn() };
  const previousKey = process.env.JWT_PUBLIC_KEY;
  const token = sign({ sub: 'user-a', email: 'a@b.co' }, keys.privateKey, {
    algorithm: 'RS256',
    expiresIn: '5m',
  });
  const send = (method: 'get' | 'post' | 'patch', path = '') =>
    request(app.getHttpServer())
      [method](URL + path)
      .set('Authorization', `Bearer ${token}`);

  beforeAll(async () => {
    process.env.JWT_PUBLIC_KEY = keys.publicKey;
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue({
        accountPlan: { findMany: () => Promise.resolve([]) },
        user: { findUnique: () => Promise.resolve(null) },
        usageCounter: { findUnique: () => Promise.resolve(null) },
      })
      .overrideProvider(ResumeTailor)
      .useValue(tailor)
      .overrideProvider(LetterQueue)
      .useValue(queue)
      .compile();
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

  beforeEach(() => {
    jest.resetAllMocks();
    tailor.enabled = true;
    queue.add.mockResolvedValue(true);
    queue.of.mockResolvedValue([]);
  });

  it('needs a signed-in user', async () => {
    const server = app.getHttpServer();
    await request(server).get(`${URL}?profileId=pd-1`).expect(401);
    await request(server).post(URL).send(BODY).expect(401);
    await request(server).get(`${URL}/last-vacancy`).expect(401);
    await request(server).patch(`${URL}/l-1`).send({ text: 'a' }).expect(401);
  });

  it.each([
    ['a blank vacancy', { vacancy: ' \n' }],
    ['a huge vacancy', { vacancy: 'a'.repeat(VACANCY_MAX_LENGTH + 1) }],
    ['no profile', { profileId: undefined }],
  ])('refuses %s', async (_name, change) => {
    await send('post')
      .send({ ...BODY, ...change })
      .expect(400);
    expect(queue.add).not.toHaveBeenCalled();
  });

  it.each(['', ' \n', 'a'.repeat(LETTER_MAX_LENGTH + 1)])(
    'refuses to keep a text that is blank or too long',
    async (text) => {
      await send('patch', '/l-1').send({ text }).expect(400);
      expect(queue.change).not.toHaveBeenCalled();
    },
  );

  it('takes nothing while it is switched off, and says so', async () => {
    await send('post').send(BODY).expect(202);
    queue.add.mockClear();
    tailor.enabled = false;

    await send('post').send(BODY).expect(503);
    expect(queue.add).not.toHaveBeenCalled();
    const { body } = await send('get', '?profileId=pd-1').expect(200);
    expect(body).toMatchObject({ enabled: false, items: [] });
  });
});
