import { generateKeyPairSync } from 'node:crypto';
import { INestApplication } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { sign } from 'jsonwebtoken';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/configure-app';
import { SERVICE_LIMITS_ID } from '../src/entitlements/usage-counters';
import { PrismaService } from '../src/prisma.service';
import { LetterWorker } from '../src/tailoring/letter-worker';
import { ResumeTailor, TailoringError } from '../src/tailoring/resume-tailor';
import { TailorQueue } from '../src/tailoring/tailor-queue';
import { TailorWorker } from '../src/tailoring/tailor-worker';
import type {
  KeptVacancyDto,
  VacancyPageDto,
} from '../src/vacancies/vacancies.dto';
import { deleteUserData } from './delete-user-data';

const TAILORING = {
  vacancy: {
    title: 'Backend developer',
    company: 'Acme',
    language: 'en',
    requirements: [],
  },
  edits: [],
  notes: [],
};
const LETTER = { title: 'Backend', company: '', text: 'Hello', toCheck: [] };

const keys = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
});

/** Against a real Postgres, with a model that answers at once. */
describe('vacancies (e2e)', () => {
  const tailor = { enabled: true, write: jest.fn(), tailor: jest.fn() };
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let users = 0;

  const newPerson = async (organizationId?: string) => {
    const userId = `e2e-vacancy-${process.pid}-${Date.now()}-${++users}`;
    await prisma.user.create({ data: { id: userId, organizationId } });
    const newProfile = (title: string) =>
      prisma.profileData.create({
        data: { title, content: {}, createdById: userId },
      });
    const profile = await newProfile('CV');
    const token = sign({ sub: userId, email: 'a@b.co' }, keys.privateKey, {
      algorithm: 'RS256',
      expiresIn: '5m',
    });
    const send = (
      method: 'get' | 'post' | 'put' | 'delete',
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
      newProfile,
      send,
      askEdits: (vacancy: string) =>
        send('post', 'tailorings', {
          profileId: profile.id,
          updatedAt: profile.updatedAt.toISOString(),
          vacancy,
          wishes: '',
          language: 'en',
        }).expect(202),
      askLetter: (vacancy: string) =>
        send('post', 'letters', {
          profileId: profile.id,
          vacancy,
          wishes: '',
        }).expect(202),
      page: async (query = '') =>
        (await send('get', `vacancies${query}`).expect(200))
          .body as VacancyPageDto,
    };
  };
  const readEdits = () => app.get(TailorWorker).runNext();
  const writeLetter = () => app.get(LetterWorker).runNext();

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
  });

  beforeEach(async () => {
    tailor.write.mockReset().mockResolvedValue(LETTER);
    tailor.tailor.mockReset().mockResolvedValue(TAILORING);
    await prisma.job.deleteMany();
    await prisma.usageCounter.deleteMany({
      where: { userId: SERVICE_LIMITS_ID },
    });
  });

  afterAll(() => app.close());

  it('keeps a vacancy once, with the edits and the letter made for it', async () => {
    const person = await newPerson();
    await person.askEdits('Backend developer\n at Acme');
    expect((await person.page()).items).toEqual([]);
    await readEdits();
    await person.askLetter(' Backend  developer at Acme\n');
    await writeLetter();

    const { items, nextCursor } = await person.page();
    expect(nextCursor).toBeNull();
    const named = { profileId: person.profile.id, profileTitle: 'CV' };
    expect(items).toMatchObject([
      {
        title: 'Backend',
        company: 'Acme',
        profiles: [],
        tailorings: [named],
        letters: [named],
      },
    ]);
    const { body } = await person
      .send('get', `vacancies/${items[0].id}`)
      .expect(200);
    expect((body as KeptVacancyDto).text).toBe('Backend developer\n at Acme');
  });

  it('keeps nothing of a text that is no vacancy', async () => {
    tailor.tailor.mockRejectedValue(new TailoringError('NOT_A_VACANCY'));
    const person = await newPerson();
    await person.askEdits('A poem');
    await readEdits();

    expect((await person.page()).items).toEqual([]);
  });

  it('names the profile the edits went into, after they are forgotten too', async () => {
    const person = await newPerson();
    await person.askEdits('A job');
    await readEdits();
    const { id: jobId } = await prisma.job.findFirstOrThrow();
    const { body } = await person
      .send('get', `tailorings/${jobId}`)
      .expect(200);
    const { vacancyId } = body as { vacancyId: string };
    const copy = await person.newProfile('CV for Acme');
    const save = () =>
      person.send('put', `vacancies/${vacancyId}/profiles/${copy.id}`);
    await save().expect(204);
    await save().expect(204);
    await person.send('delete', `tailorings/${jobId}`).expect(204);

    expect((await person.page()).items).toMatchObject([
      { profiles: [{ id: copy.id, title: 'CV for Acme' }], tailorings: [] },
    ]);
    await prisma.profileData.delete({ where: { id: copy.id } });
    expect((await person.page()).items).toMatchObject([{ profiles: [] }]);
  });

  it('shows and gives nothing to anybody else', async () => {
    const person = await newPerson();
    await person.askEdits('A job');
    await readEdits();
    const [{ id }] = (await person.page()).items;
    const stranger = await newPerson();

    expect((await stranger.page()).items).toEqual([]);
    await stranger.send('get', `vacancies/${id}`).expect(404);
    await stranger.send('delete', `vacancies/${id}`).expect(404);
    await stranger
      .send('put', `vacancies/${id}/profiles/${stranger.profile.id}`)
      .expect(404);
    await person
      .send('put', `vacancies/${id}/profiles/${stranger.profile.id}`)
      .expect(404);
  });

  it('deletes a vacancy, but neither its letter nor its edits', async () => {
    const person = await newPerson();
    await person.askEdits('A job');
    await readEdits();
    await person.askLetter('A job');
    await writeLetter();
    const [{ id }] = (await person.page()).items;
    await person.send('delete', `vacancies/${id}`).expect(204);
    await person.send('delete', `vacancies/${id}`).expect(404);

    expect((await person.page()).items).toEqual([]);
    expect(await prisma.job.count()).toBe(2);
    const last = await person.send('get', 'letters/last-vacancy').expect(200);
    expect(last.body).toEqual({ text: '' });
  });

  it('pages them by their last use', async () => {
    const person = await newPerson();
    for (const [index, text] of ['first', 'second', 'third'].entries()) {
      await prisma.vacancy.create({
        data: {
          userId: person.userId,
          hash: text,
          text,
          title: text,
          company: '',
          usedAt: new Date(index * 1000),
        },
      });
    }
    const first = await person.page('?limit=2');
    expect(first.items.map(({ title }) => title)).toEqual(['third', 'second']);
    const next = await person.page(`?limit=2&cursor=${first.nextCursor}`);
    expect(next.items.map(({ title }) => title)).toEqual(['first']);
    expect(next.nextCursor).toBeNull();
  });

  it('finds them by every word of the title and the company, page by page', async () => {
    const { userId, page } = await newPerson();
    const usedAt = new Date();
    await prisma.vacancy.createMany({
      data: [
        ['Go developer', 'Acme'],
        ['Senior Go developer', 'ACME Bank'],
        ['Go developer', 'Other'],
        ['100% remote', ''],
      ].map(([title, company], index) => {
        const hash = String(index);
        return { userId, hash, text: '', title, company, usedAt };
      }),
    });
    const first = await page('?q=acme%20go&limit=1');
    const next = await page(`?q=acme%20go&limit=1&cursor=${first.nextCursor}`);
    expect(next.nextCursor).toBeNull();
    const found = [...first.items, ...next.items];
    expect(found.map(({ company }) => company).sort()).toEqual([
      'ACME Bank',
      'Acme',
    ]);
    // Signs of a pattern are only themselves
    expect((await page('?q=%25')).items).toMatchObject([
      { title: '100% remote' },
    ]);
  });

  it('names a few of the profiles and tells that there are more', async () => {
    const { userId, newProfile, page } = await newPerson();
    const { id: vacancyId } = await prisma.vacancy.create({
      data: {
        userId,
        hash: 'x',
        text: '',
        title: 'x',
        company: '',
        usedAt: new Date(),
      },
    });
    const add = async () => {
      const { id: profileDataId } = await newProfile('CV');
      await prisma.vacancyProfile.create({
        data: { vacancyId, profileDataId },
      });
    };
    for (let count = 0; count < 20; count++) await add();
    expect((await page()).items[0].more).toBe(false);
    await add();
    const [vacancy] = (await page()).items;
    expect(vacancy.more).toBe(true);
    expect(vacancy.profiles).toHaveLength(20);
  });

  it('keeps one vacancy when edits for many profiles end at once', async () => {
    const person = await newPerson();
    const queue = app.get(TailorQueue);
    const ids = ['a', 'b', 'c'];
    const input = { vacancy: 'A job', profileUpdatedAt: '' };
    for (const id of ids) {
      await prisma.job.create({
        data: {
          id: `${person.userId}-${id}`,
          type: 'TAILOR',
          status: 'RUNNING',
          attempts: 1,
          fileName: '',
          input,
          usePeriodStart: new Date(),
          createdById: person.userId,
          profileDataId: person.profile.id,
        },
      });
    }
    const ended = await Promise.all(
      ids.map((id) =>
        queue.succeed(
          { id: `${person.userId}-${id}`, attempts: 1, input: input as never },
          TAILORING,
        ),
      ),
    );

    expect(ended).toEqual([true, true, true]);
    expect((await person.page()).items).toHaveLength(1);
  });

  it('goes with the account, and nothing comes after it', async () => {
    const person = await newPerson();
    await person.askEdits('A job');
    await readEdits();
    await person.askEdits('Another job');
    const run = await app.get(TailorQueue).claim();
    await deleteUserData(app, person.userId);

    await app.get(TailorQueue).succeed(run!, TAILORING);
    expect(
      await prisma.vacancy.count({ where: { userId: person.userId } }),
    ).toBe(0);
  });
});
