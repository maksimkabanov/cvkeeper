import { generateKeyPairSync } from 'node:crypto';
import { ConflictException, INestApplication } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { sign } from 'jsonwebtoken';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../app.module';
import { configureApp } from '../configure-app';
import { FREE_PLAN } from '../entitlements/plans';
import { PrismaService } from '../prisma.service';
import { docxOf, p } from '../../test/docx-file';
import { ParseQueue } from './parse-queue';
import { ResumeExtractor } from './resume-extractor';
import { RESUME_FILE_MAX_BYTES } from './resume-import.service';

const URL = '/api/resume-import';
const PDF = Buffer.from('%PDF-1.7 test');
const DRAFT = { basics: { name: 'Jane Doe' } };
const JOB = {
  id: 'job-1',
  status: 'QUEUED',
  fileName: 'cv.pdf',
  secondsLeft: 40,
};

const keys = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
});

describe('resume import HTTP API', () => {
  let app: INestApplication<App>;
  const profileData = { count: jest.fn() };
  const prisma = {
    profileData,
    accountPlan: { findMany: () => Promise.resolve([]) },
    user: { findUnique: () => Promise.resolve(null) },
    usageCounter: { findUnique: () => Promise.resolve(null) },
  };
  const extractor = { enabled: true };
  const queue = {
    add: jest.fn(),
    current: jest.fn(),
    result: jest.fn(),
    dismiss: jest.fn(),
  };
  const previousKey = process.env.JWT_PUBLIC_KEY;
  const tokenOf = (claims: object) =>
    sign({ sub: 'user-a', email: 'a@b.co', ...claims }, keys.privateKey, {
      algorithm: 'RS256',
      expiresIn: '5m',
    });
  /** Of a user whose earlier account of the same email was deleted. */
  const token = tokenOf({ limitsId: 'first-a' });

  const get = (path = '') =>
    request(app.getHttpServer())
      .get(URL + path)
      .set('Authorization', `Bearer ${token}`);
  const dismiss = (id: string) =>
    request(app.getHttpServer())
      .delete(`${URL}/${id}`)
      .set('Authorization', `Bearer ${token}`);
  const upload = (file = PDF, name = 'cv.pdf') =>
    request(app.getHttpServer())
      .post(URL)
      .set('Authorization', `Bearer ${token}`)
      .attach('file', file, name);

  beforeAll(async () => {
    process.env.JWT_PUBLIC_KEY = keys.publicKey;
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue(prisma)
      .overrideProvider(ResumeExtractor)
      .useValue(extractor)
      .overrideProvider(ParseQueue)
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
    extractor.enabled = true;
    profileData.count.mockResolvedValue(0);
  });

  it('needs a signed-in user', async () => {
    const server = app.getHttpServer();
    await request(server).get(URL).expect(401);
    await request(server).post(URL).expect(401);
    await request(server).get(`${URL}/job-1`).expect(401);
    await request(server).delete(`${URL}/job-1`).expect(401);
  });

  it('queues a file and answers with its place', async () => {
    queue.current.mockResolvedValue(JOB);

    const { body } = await upload(PDF, 'Currículum.pdf').expect(202);

    expect(queue.add).toHaveBeenCalledWith(
      { userId: 'user-a', limitsId: 'first-a' },
      'Currículum.pdf',
      PDF,
    );
    expect(body).toEqual({
      enabled: true,
      maxFileBytes: RESUME_FILE_MAX_BYTES,
      ...FREE_PLAN.parses,
      remaining: FREE_PLAN.parses.limit,
      job: JOB,
    });
    const { body: status } = await get().expect(200);
    expect(status).toEqual(body);
  });

  it('queues a Word file too', async () => {
    const file = docxOf(p('Jane Doe'));

    await upload(file, 'cv.docx').expect(202);

    expect(queue.add).toHaveBeenCalledWith(expect.anything(), 'cv.docx', file);
  });

  it("counts the limits of a token issued before limitsId as the user's own", async () => {
    await request(app.getHttpServer())
      .post(URL)
      .set('Authorization', `Bearer ${tokenOf({})}`)
      .attach('file', PDF, 'cv.pdf')
      .expect(202);

    expect(queue.add).toHaveBeenCalledWith(
      { userId: 'user-a', limitsId: 'user-a' },
      'cv.pdf',
      PDF,
    );
  });

  it('names the limit that would refuse a file before it is sent', async () => {
    profileData.count.mockResolvedValue(FREE_PLAN.profiles);

    const { body } = await get().expect(200);

    expect(body).toMatchObject({
      remaining: FREE_PLAN.parses.limit,
      refusal: {
        code: 'LIMIT_REACHED',
        metric: 'profiles',
        limit: FREE_PLAN.profiles,
      },
    });
  });

  it('passes on a refusal of the queue', async () => {
    queue.add.mockRejectedValue(new ConflictException());

    await upload().expect(409);
  });

  it('gives the draft to its owner until it is dismissed', async () => {
    queue.result.mockResolvedValueOnce({ fileName: 'cv.pdf', result: DRAFT });
    queue.dismiss.mockResolvedValueOnce(true).mockResolvedValueOnce(false);

    const { body } = await get('/job-1').expect(200);
    expect(body).toEqual({ fileName: 'cv.pdf', content: DRAFT });
    expect(queue.result).toHaveBeenCalledWith('user-a', 'job-1');

    await dismiss('job-1').expect(204);
    expect(queue.dismiss).toHaveBeenCalledWith('user-a', 'job-1');
    await get('/job-1').expect(404);
    await dismiss('job-1').expect(404);
  });

  it('refuses a wrong file without queueing it', async () => {
    const { body } = await upload(Buffer.from('PK\u0003\u0004 zip')).expect(
      422,
    );
    expect(body).toMatchObject({ statusCode: 422, code: 'WRONG_FORMAT' });
    const old = Buffer.from('d0cf11e0a1b11ae1', 'hex');
    const { body: refused } = await upload(old, 'cv.doc').expect(422);
    expect(refused).toMatchObject({ code: 'OLD_WORD' });
    await upload(Buffer.alloc(RESUME_FILE_MAX_BYTES + 1)).expect(413);
    await request(app.getHttpServer())
      .post(URL)
      .set('Authorization', `Bearer ${token}`)
      .expect(400);

    expect(queue.add).not.toHaveBeenCalled();
  });

  it('is off without a model', async () => {
    extractor.enabled = false;

    await upload().expect(503);
    const { body } = await get().expect(200);
    expect(body).toMatchObject({ enabled: false });
    expect(queue.add).not.toHaveBeenCalled();
  });
});
