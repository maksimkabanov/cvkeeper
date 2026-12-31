import { generateKeyPairSync } from 'node:crypto';
import { INestApplication } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { sign } from 'jsonwebtoken';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/configure-app';
import type { JobStatus, JobType } from '../src/generated/client';
import { PrismaService } from '../src/prisma.service';
import type { ProfileDataPageDto } from '../src/profile-data/dto/profile-data-summary.dto';
import type { WaitingResultsDto } from '../src/waiting-results/waiting-results.dto';

const URL = '/api/waiting-results';

const keys = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
});

/** Against a real Postgres. */
describe('the results that wait for a user (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let made = 0;
  const newId = () => `e2e-waiting-${process.pid}-${Date.now()}-${++made}`;

  const newPerson = async (organizationId?: string, manages = false) => {
    const userId = newId();
    await prisma.user.create({ data: { id: userId, organizationId } });
    if (organizationId && manages) {
      await prisma.organizationManager.create({
        data: { userId, organizationId, role: 'OWNER' },
      });
    }
    const token = sign({ sub: userId, email: 'a@b.co' }, keys.privateKey, {
      algorithm: 'RS256',
      expiresIn: '5m',
    });
    const send = (method: 'get' | 'post', path = '') =>
      request(app.getHttpServer())
        [method](URL + path)
        .set('Authorization', `Bearer ${token}`);
    const addJob = (
      type: JobType,
      status: JobStatus,
      of: { profileDataId?: string; organizationId?: string } = {},
    ) =>
      prisma.job.create({
        data: {
          type,
          status,
          fileName: '',
          createdById: userId,
          usePeriodStart: new Date(),
          ...of,
        },
      });
    return {
      userId,
      addJob,
      addProfile: (title: string) =>
        prisma.profileData.create({
          data: { title, content: {}, createdById: userId },
        }),
      /** The profiles whose cards say that edits are ready. */
      marked: async () => {
        const { body } = await request(app.getHttpServer())
          .get('/api/profile-data')
          .set('Authorization', `Bearer ${token}`)
          .expect(200);
        return (body as ProfileDataPageDto).items
          .filter(({ editsReady }) => editsReady)
          .map(({ title }) => title);
      },
      waiting: async () =>
        (await send('get').expect(200)).body as WaitingResultsDto,
      see: (...ids: string[]) =>
        send('post', '/seen').send({ ids }).expect(204),
    };
  };

  beforeAll(async () => {
    process.env.JWT_PUBLIC_KEY = keys.publicKey;
    process.env.COMPANIES_ENABLED = 'true';
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = configureApp(
      moduleRef.createNestApplication<NestExpressApplication>(),
    );
    await app.init();
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    delete process.env.COMPANIES_ENABLED;
    await prisma.job.deleteMany();
    await app.close();
  });

  it('names the edits of a profile until their end was seen', async () => {
    const person = await newPerson();
    const stranger = await newPerson();
    const [cv, other] = [
      await person.addProfile('CV'),
      await person.addProfile('Other'),
    ];
    const done = await person.addJob('TAILOR', 'DONE', {
      profileDataId: cv.id,
    });
    const running = await person.addJob('TAILOR', 'RUNNING', {
      profileDataId: other.id,
    });
    const both = [
      {
        id: running.id,
        status: 'RUNNING',
        profile: { id: other.id, title: 'Other', employee: null },
      },
      {
        id: done.id,
        status: 'DONE',
        profile: { id: cv.id, title: 'CV', employee: null },
      },
    ];
    expect(await person.waiting()).toEqual({ tailorings: both });
    expect(await stranger.waiting()).toEqual({ tailorings: [] });
    // The other one is still being worked on
    expect(await person.marked()).toEqual(['CV']);

    // Neither those of somebody else nor those that go on
    await stranger.see(done.id);
    await person.see(running.id);
    expect((await person.waiting()).tailorings).toEqual(both);

    await person.see(done.id, running.id);
    expect((await person.waiting()).tailorings).toEqual([both[0]]);
    expect(await person.marked()).toEqual([]);
    expect(await prisma.job.count({ where: { id: done.id } })).toBe(1);
  });

  it('marks edits only for who asked for them in a company', async () => {
    const { id: organizationId } = await prisma.organization.create({
      data: { name: 'Acme', limitsId: newId() },
    });
    const ada = await newPerson(organizationId, true);
    const bob = await newPerson(organizationId, true);
    const { id: profileDataId } = await prisma.profileData.create({
      data: {
        title: 'CV',
        content: {},
        createdById: ada.userId,
        organizationId,
      },
    });
    await ada.addJob('TAILOR', 'DONE', { profileDataId });

    expect(await ada.marked()).toEqual(['CV']);
    expect(await bob.marked()).toEqual([]);
  });

  it('names letters apart from edits until their end was seen', async () => {
    const person = await newPerson();
    const { id: profileDataId } = await person.addProfile('CV');
    const letter = await person.addJob('LETTER', 'DONE', { profileDataId });
    expect(await person.waiting()).toEqual({
      tailorings: [],
      letters: [
        {
          id: letter.id,
          status: 'DONE',
          profile: { id: profileDataId, title: 'CV', employee: null },
        },
      ],
    });

    await person.see(letter.id);

    expect(await person.waiting()).toEqual({ tailorings: [] });
  });

  it('names the file of a person, but no other job', async () => {
    const person = await newPerson();
    await person.addJob('PRINT', 'DONE');
    expect(await person.waiting()).toEqual({ tailorings: [] });
    const { id } = await person.addJob('PARSE', 'DONE');
    expect(await person.waiting()).toEqual({
      import: { id, status: 'DONE' },
      tailorings: [],
    });
  });

  it('counts the files of a company for its managers only', async () => {
    const { id: organizationId } = await prisma.organization.create({
      data: { id: newId(), name: 'Acme', limitsId: newId() },
    });
    const manager = await newPerson(organizationId, true);
    const colleague = await newPerson(organizationId, true);
    const employee = await newPerson(organizationId);
    for (const status of ['QUEUED', 'RUNNING', 'DONE', 'FAILED'] as const) {
      await manager.addJob('PARSE', status, { organizationId });
    }
    const counted = {
      tailorings: [],
      uploads: { reading: 2, ready: 1, failed: 1 },
    };
    expect(await manager.waiting()).toEqual(counted);
    expect(await colleague.waiting()).toEqual(counted);
    expect(await employee.waiting()).toEqual({ tailorings: [] });
  });
});
