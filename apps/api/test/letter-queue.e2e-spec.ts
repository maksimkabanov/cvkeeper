import { generateKeyPairSync } from 'node:crypto';
import { INestApplication, Logger } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { sign } from 'jsonwebtoken';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/configure-app';
import { SERVICE_LIMITS_ID } from '../src/entitlements/entitlements.service';
import { FREE_PLAN } from '../src/entitlements/plans';
import { UnpaidModelError } from '../src/language-model/unpaid';
import { PrismaService } from '../src/prisma.service';
import type { LetterDto, LettersDto } from '../src/tailoring/dto/letter.dto';
import { LETTER_KEPT_MS, LetterQueue } from '../src/tailoring/letter-queue';
import { LetterWorker } from '../src/tailoring/letter-worker';
import { ResumeTailor, TailoringError } from '../src/tailoring/resume-tailor';
import { TailorWorker } from '../src/tailoring/tailor-worker';
import { deleteUserData } from './delete-user-data';

const LIMIT = FREE_PLAN.aiActions.limit;
const CONTENT = { basics: { name: 'Jane Doe', email: 'jane@example.com' } };
const LETTER = {
  title: 'Engineer',
  company: 'Acme',
  text: 'Hello',
  toCheck: ['Kafka'],
};

const keys = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
});

/** Against a real Postgres, with a model that answers at once. */
describe('the queue of letters (e2e)', () => {
  const tailor = { enabled: true, write: jest.fn(), tailor: jest.fn() };
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let queue: LetterQueue;
  let worker: LetterWorker;
  let log: jest.SpyInstance;
  let users = 0;

  const newPerson = async (organizationId?: string) => {
    const userId = `e2e-letter-${process.pid}-${Date.now()}-${++users}`;
    await prisma.user.create({ data: { id: userId, organizationId } });
    const profile = await prisma.profileData.create({
      data: { title: 'CV', content: CONTENT, createdById: userId },
    });
    const token = sign({ sub: userId, email: 'a@b.co' }, keys.privateKey, {
      algorithm: 'RS256',
      expiresIn: '5m',
    });
    const send = (
      method: 'get' | 'post' | 'patch' | 'delete',
      path: string,
      body?: object,
    ) =>
      request(app.getHttpServer())
        [method](`/api/${path}`)
        .set('Authorization', `Bearer ${token}`)
        .send(body);
    return {
      userId,
      profile,
      send,
      ask: (vacancy = 'Backend developer', profileId = profile.id) =>
        send('post', 'letters', { profileId, vacancy, wishes: '' }),
      letters: async () =>
        (await send('get', `letters?profileId=${profile.id}`).expect(200))
          .body as LettersDto,
      lastVacancy: async () =>
        (
          (await send('get', 'letters/last-vacancy').expect(200)).body as {
            text: string;
          }
        ).text,
    };
  };

  beforeAll(async () => {
    process.env.JWT_PUBLIC_KEY = keys.publicKey;
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(ResumeTailor)
      .useValue(tailor)
      .compile();
    app = configureApp(
      moduleRef.createNestApplication<NestExpressApplication>(),
    );
    await app.init();
    prisma = app.get(PrismaService);
    queue = app.get(LetterQueue);
    worker = app.get(LetterWorker);
  });

  beforeEach(async () => {
    log = jest.spyOn(Logger.prototype, 'error').mockImplementation();
    tailor.write.mockReset().mockResolvedValue(LETTER);
    await prisma.job.deleteMany();
    await prisma.usageCounter.deleteMany({
      where: { userId: SERVICE_LIMITS_ID },
    });
  });

  afterEach(() => log.mockRestore());
  afterAll(() => app.close());

  it('keeps every letter for its owner, as the owner changes it', async () => {
    const person = await newPerson();
    const { body } = await person.ask().expect(202);
    expect(body).toMatchObject({
      remaining: LIMIT - 1,
      items: [{ status: 'QUEUED', secondsLeft: 10 }],
    });
    await person.ask().expect(409);
    await worker.runNext();
    await person.ask('Another job').expect(202);
    await worker.runNext();

    const { items } = await person.letters();
    expect(items).toHaveLength(2);
    const [{ id }] = items;
    expect(items[0]).toMatchObject({ title: 'Engineer', company: 'Acme' });
    const letter = await person.send('get', `letters/${id}`).expect(200);
    expect(letter.body).toEqual({ id, ...LETTER });
    const text = 'Dear Acme';
    await person.send('patch', `letters/${id}`, { text }).expect(200);
    const changed = await person.send('get', `letters/${id}`).expect(200);
    expect((changed.body as LetterDto).text).toBe(text);

    const stranger = await newPerson();
    await stranger.send('get', `letters/${id}`).expect(404);
    await stranger.send('patch', `letters/${id}`, { text }).expect(404);
    await stranger.send('delete', `letters/${id}`).expect(404);
    await stranger.ask('A job', person.profile.id).expect(404);

    await person.send('delete', `letters/${id}`).expect(204);
    expect((await person.letters()).items).toHaveLength(1);
  });

  it('remembers the last vacancy of a letter or of edits, for its user only', async () => {
    const person = await newPerson();
    expect(await person.lastVacancy()).toBe('');
    await person.ask('For a letter').expect(202);
    await worker.runNext();
    expect(await person.lastVacancy()).toBe('For a letter');

    tailor.tailor.mockResolvedValue({
      vacancy: { title: '', company: '', language: 'en', requirements: [] },
      edits: [],
      notes: [],
    });
    await person
      .send('post', 'tailorings', {
        profileId: person.profile.id,
        updatedAt: person.profile.updatedAt.toISOString(),
        vacancy: 'For edits',
        wishes: '',
        language: 'en',
      })
      .expect(202);
    await app.get(TailorWorker).runNext();

    expect(await person.lastVacancy()).toBe('For edits');
    // Saving the edits forgets them, and the letter comes after that
    const { id } = await prisma.job.findFirstOrThrow({
      where: { type: 'TAILOR' },
    });
    await person.send('delete', `tailorings/${id}`).expect(204);
    await person.send('get', `tailorings/${id}`).expect(404);
    expect(await person.lastVacancy()).toBe('For edits');
    expect(await (await newPerson()).lastVacancy()).toBe('');
  });

  it.each([
    ['NOT_A_VACANCY', () => new TailoringError('NOT_A_VACANCY')],
    ['FAILED', () => new UnpaidModelError()],
  ])('gives the use back after %s', async (problem, error) => {
    tailor.write.mockRejectedValue(error());
    const person = await newPerson();
    await person.ask().expect(202);
    await worker.runNext();

    expect(await person.letters()).toMatchObject({
      remaining: LIMIT,
      items: [{ status: 'FAILED', problem }],
    });
    expect(await person.lastVacancy()).toBe('');

    // Nobody is told about it again once another letter is asked for
    tailor.write.mockResolvedValue(LETTER);
    await person.ask().expect(202);
    await worker.runNext();
    expect((await person.letters()).items).toMatchObject([{ status: 'DONE' }]);
  });

  it('is not for employees of a company, whatever they may read', async () => {
    const { id: organizationId } = await prisma.organization.create({
      data: { name: 'Acme', limitsId: `e2e-${Date.now()}` },
    });
    const employee = await newPerson(organizationId);

    await employee.ask().expect(404);
    expect((await employee.letters()).enabled).toBe(false);
  });

  it('stores nothing once the account is deleted', async () => {
    const person = await newPerson();
    await person.ask().expect(202);
    const run = await queue.claim();
    await deleteUserData(app, person.userId);

    await expect(queue.succeed(run!, LETTER)).resolves.toBe(false);
    expect(await prisma.job.count()).toBe(0);
  });

  it('deletes a letter after its time', async () => {
    await (await newPerson()).ask().expect(202);
    await worker.runNext();
    await queue.cleanUp();
    expect(await prisma.job.count()).toBe(1);

    await prisma.job.updateMany({
      data: { finishedAt: new Date(Date.now() - LETTER_KEPT_MS - 1000) },
    });
    await queue.cleanUp();

    expect(await prisma.job.count()).toBe(0);
  });
});
