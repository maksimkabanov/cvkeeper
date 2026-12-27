import { generateKeyPairSync } from 'node:crypto';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { sign } from 'jsonwebtoken';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/configure-app';
import { COMPANY_PLANS } from '../src/entitlements/plans';
import { PrismaService } from '../src/prisma.service';
import { COMPANY_SERVICE_READS } from '../src/resume-import/parse-queue';
import { docxOf, p } from './docx-file';
import { ParseWorker } from '../src/resume-import/parse-worker';
import {
  ResumeExtractor,
  ResumeFileError,
} from '../src/resume-import/resume-extractor';
import type {
  ConfirmedUploadDto,
  UploadListDto,
} from '../src/resume-uploads/uploads.dto';
import { COMPANY_UPLOADS_MAX } from '../src/resume-uploads/uploads.service';
import { deleteUserData } from './delete-user-data';

const URL = '/api/company/uploads';
const PDF = Buffer.from('%PDF-1.7 test');
const resume = (name: string) => ({
  basics: { name, email: 'ada@home.example', label: 'Engineer' },
});
const json = (content: unknown) => Buffer.from(JSON.stringify(content));

/**
 * Against a real Postgres: the room, the locks and who sees what are its work.
 * Deletes every job of the database it runs on.
 */
describe('resume files of a company (e2e)', () => {
  const keys = generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  });
  const extractor = { enabled: true, read: jest.fn() };
  const run = `e2e-uploads-${process.pid}-${Date.now()}`;
  let count = 0;
  let app: NestExpressApplication;
  let prisma: PrismaService;

  const newPerson = async (organizationId?: string, role?: 'OWNER') => {
    const userId = `${run}-${++count}`;
    await prisma.user.create({ data: { id: userId, organizationId } });
    if (organizationId && role) {
      await prisma.organizationManager.create({
        data: { userId, organizationId, role },
      });
    }
    const token = sign({ sub: userId, email: 'a@b.co' }, keys.privateKey, {
      algorithm: 'RS256',
      expiresIn: '5m',
    });
    const send = (method: 'get' | 'post' | 'delete', path = '') =>
      request(app.getHttpServer())
        [method](`${URL}${path}`)
        .set('Authorization', `Bearer ${token}`);
    return {
      userId,
      send,
      upload: (file: Buffer, name = 'cv.pdf') =>
        send('post').attach('file', file, name),
      list: async () => (await send('get').expect(200)).body as UploadListDto,
      confirm: (id: string, body: object) =>
        send('post', `/${id}/profile`).send({
          title: 'CV',
          content: resume('Ada'),
          ...body,
        }),
    };
  };

  const newCompany = async () => {
    const id = `${run}-${++count}`;
    await prisma.organization.create({
      data: { id, name: run, limitsId: id },
    });
    return { id, manager: await newPerson(id, 'OWNER') };
  };
  /** A manager with one JSON file that waits for a decision. */
  const withUpload = async () => {
    const company = await newCompany();
    await company.manager.upload(json(resume('Ada')), 'ada.json').expect(202);
    const [upload] = (await company.manager.list()).items;
    return { ...company, upload };
  };
  const readAll = async () => {
    while (await app.get(ParseWorker).runNext());
  };

  beforeAll(async () => {
    process.env.JWT_PUBLIC_KEY = keys.publicKey;
    process.env.COMPANIES_ENABLED = 'true';
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(ResumeExtractor)
      .useValue(extractor)
      .compile();
    app = configureApp(moduleRef.createNestApplication());
    await app.init();
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    delete process.env.COMPANIES_ENABLED;
    await app.close();
  });

  beforeEach(async () => {
    extractor.enabled = true;
    extractor.read.mockReset().mockResolvedValue(resume('Jane'));
    await prisma.job.deleteMany();
    await prisma.usageCounter.deleteMany();
  });

  it('reads many files, and one that cannot be read stops no other', async () => {
    const { manager } = await newCompany();
    extractor.read
      .mockResolvedValueOnce(resume('Jane'))
      .mockRejectedValueOnce(new ResumeFileError('NOT_A_RESUME'));

    await manager.upload(PDF, 'Джейн.pdf').expect(202);
    await manager.upload(docxOf(p('Menu')), 'menu.docx').expect(202);
    await manager.upload(json(resume('Ada')), 'ada.json').expect(202);
    await manager.upload(Buffer.from('PK'), 'cv.zip').expect(422);
    await manager.upload(Buffer.from('{'), 'cv.json').expect(422);

    const before = await manager.list();
    expect(before.items.map(({ status }) => status)).toEqual([
      'QUEUED',
      'QUEUED',
      'DONE',
    ]);
    expect(before.secondsLeft).toBe(20);
    await readAll();

    const { items, secondsLeft, remaining } = await manager.list();
    expect(secondsLeft).toBeUndefined();
    expect(items).toMatchObject([
      {
        fileName: 'Джейн.pdf',
        status: 'DONE',
        name: 'Jane',
        email: 'ada@home.example',
        label: 'Engineer',
      },
      { fileName: 'menu.docx', status: 'FAILED', problem: 'NOT_A_RESUME' },
      { fileName: 'ada.json', status: 'DONE', name: 'Ada' },
    ]);
    // Neither JSON nor a file nobody could read is counted
    expect(remaining).toBe(COMPANY_PLANS.FREE.parses.limit - 1);
    expect(await prisma.job.count({ where: { file: { not: null } } })).toBe(0);
  });

  it('is for the managers of the company only, all of them', async () => {
    const { id, manager, upload } = await withUpload();
    const colleague = await newPerson(id, 'OWNER');
    const strangers = [
      await newPerson(id),
      await newPerson(),
      (await newCompany()).manager,
    ];

    expect((await colleague.list()).items).toHaveLength(1);
    for (const stranger of strangers) {
      const { status, body } = await stranger.send('get');
      expect(status === 403 || (body as UploadListDto).items.length === 0).toBe(
        true,
      );
      for (const answer of [
        await stranger.send('get', `/${upload.id}`),
        await stranger.send('delete', `/${upload.id}`),
        await stranger.confirm(upload.id, { newEmployee: { fullName: 'A' } }),
      ]) {
        expect([403, 404]).toContain(answer.status);
      }
    }
    await strangers[0].upload(PDF).expect(403);
    await strangers[1].upload(PDF).expect(403);

    const { body } = await manager.send('get', `/${upload.id}`).expect(200);
    expect(body).toEqual({ fileName: 'ada.json', content: resume('Ada') });
  });

  describe('a decision', () => {
    const profilesOf = (organizationId: string) =>
      prisma.profileData.findMany({ where: { organizationId } });

    it('makes one profile and one employee, whoever else decides at once', async () => {
      const { id, manager, upload } = await withUpload();
      const colleague = await newPerson(id, 'OWNER');
      const choice = {
        newEmployee: { fullName: 'Ada' },
        visibility: 'SHARED_WITH_EMPLOYEE',
      };

      const answers = await Promise.all(
        [manager, colleague].map((who) => who.confirm(upload.id, choice)),
      );

      expect(answers.map(({ status }) => status).sort()).toEqual([201, 404]);
      const made = answers.find(({ status }) => status === 201)!
        .body as ConfirmedUploadDto;
      expect(await profilesOf(id)).toMatchObject([
        {
          id: made.profileId,
          employeeId: made.employeeId,
          title: 'CV',
          content: resume('Ada'),
          visibility: 'SHARED_WITH_EMPLOYEE',
        },
      ]);
      expect(
        await prisma.employee.count({ where: { organizationId: id } }),
      ).toBe(1);
      expect((await manager.list()).items).toEqual([]);
    });

    it('keeps a new profile from the employee unless told otherwise', async () => {
      const { id, manager, upload } = await withUpload();
      const employee = await prisma.employee.create({
        data: { organizationId: id, fullName: 'Ada' },
      });

      await manager.confirm(upload.id, { employeeId: employee.id }).expect(201);

      expect(await profilesOf(id)).toMatchObject([
        { employeeId: employee.id, visibility: 'INTERNAL' },
      ]);
    });

    it('replaces a profile only as the manager has seen it', async () => {
      const { id, manager, upload } = await withUpload();
      const [ada, bob] = await Promise.all(
        ['Ada', 'Bob'].map((fullName) =>
          prisma.employee.create({ data: { organizationId: id, fullName } }),
        ),
      );
      const old = await prisma.profileData.create({
        data: {
          title: 'Main',
          content: resume('Old'),
          createdById: manager.userId,
          organizationId: id,
          employeeId: ada.id,
        },
      });
      const replaces = { id: old.id, updatedAt: old.updatedAt };
      const seen = { employeeId: ada.id, replaces };

      for (const wrong of [
        { ...seen, employeeId: bob.id },
        {
          ...seen,
          replaces: { ...replaces, updatedAt: '2026-01-01T00:00:00Z' },
        },
      ]) {
        const { body } = await manager.confirm(upload.id, wrong).expect(409);
        expect(body).toMatchObject({ code: 'VERSION_CHANGED' });
      }
      // The refusals took nothing
      expect((await manager.list()).items).toHaveLength(1);

      await manager.confirm(upload.id, seen).expect(201);
      expect(await profilesOf(id)).toMatchObject([
        { id: old.id, title: 'Main', content: resume('Ada') },
      ]);
    });

    it('leaves the file and adds nobody when a limit refuses the profile', async () => {
      const { id, manager, upload } = await withUpload();
      await prisma.profileData.createMany({
        data: Array.from({ length: COMPANY_PLANS.FREE.profiles }, () => ({
          title: 'CV',
          content: {},
          createdById: manager.userId,
          organizationId: id,
        })),
      });

      const { body } = await manager
        .confirm(upload.id, { newEmployee: { fullName: 'Ada' } })
        .expect(403);

      expect(body).toMatchObject({ metric: 'profiles' });
      expect((await manager.list()).items).toHaveLength(1);
      expect(
        await prisma.employee.count({ where: { organizationId: id } }),
      ).toBe(0);
    });

    it('takes no employee of another company', async () => {
      const { manager, upload } = await withUpload();
      const other = await newCompany();
      const stranger = await prisma.employee.create({
        data: { organizationId: other.id, fullName: 'Eve' },
      });

      await manager.confirm(upload.id, { employeeId: stranger.id }).expect(400);
      expect((await manager.list()).items).toHaveLength(1);
    });

    it.each([
      ['nobody', {}],
      ['two people', { employeeId: 'a', newEmployee: { fullName: 'A' } }],
      ['a new employee without a name', { newEmployee: { fullName: ' ' } }],
      ['a field nobody knows', { employeeId: 'a', content: { salary: 1 } }],
    ])('refuses %s', async (_name, body) => {
      const { manager, upload } = await withUpload();
      await manager.confirm(upload.id, body).expect(400);
    });
  });

  it('gives back the reading of a file left out before its turn', async () => {
    const { manager } = await newCompany();
    await manager.upload(PDF).expect(202);
    const [{ id }] = (await manager.list()).items;

    await manager.send('delete', `/${id}`).expect(204);
    await manager.send('delete', `/${id}`).expect(404);

    expect(await manager.list()).toMatchObject({
      items: [],
      remaining: COMPANY_PLANS.FREE.parses.limit,
    });
  });

  it('does not leave out a file while it is read', async () => {
    const { manager } = await newCompany();
    await manager.upload(PDF).expect(202);
    const [{ id }] = (await manager.list()).items;
    await prisma.job.update({ where: { id }, data: { status: 'RUNNING' } });

    const { body } = await manager.send('delete', `/${id}`).expect(409);
    expect(body).toMatchObject({ code: 'BEING_READ' });
  });

  describe('limits', () => {
    it('refuses a PDF over the plan, but no JSON', async () => {
      const { manager } = await newCompany();
      for (let i = 0; i < COMPANY_PLANS.FREE.parses.limit; i += 1) {
        await manager.upload(PDF).expect(202);
      }

      const { body } = await manager.upload(PDF).expect(403);
      expect(body).toMatchObject({ metric: 'parses' });
      await manager.upload(json({}), 'a.json').expect(202);
      expect((await manager.list()).refusal).toMatchObject({
        metric: 'parses',
      });
    });

    it('leaves a part of the readings of the day to people', async () => {
      const { manager } = await newCompany();
      await prisma.usageCounter.create({
        data: {
          userId: 'service',
          metric: 'parseAttempts',
          periodStart: new Date(),
          days: 1,
          value: COMPANY_SERVICE_READS.limit,
        },
      });

      const { body } = await manager.upload(PDF).expect(503);
      expect(body).toMatchObject({ code: 'SERVICE_LIMIT_REACHED' });
      const token = sign({ sub: `${run}-p` }, keys.privateKey, {
        algorithm: 'RS256',
      });
      await request(app.getHttpServer())
        .post('/api/resume-import')
        .set('Authorization', `Bearer ${token}`)
        .attach('file', PDF, 'cv.pdf')
        .expect(202);
    });

    it('keeps the files of a company to a number, whatever comes at once', async () => {
      const { id, manager } = await newCompany();
      await prisma.job.createMany({
        data: Array.from({ length: COMPANY_UPLOADS_MAX - 1 }, () => ({
          type: 'PARSE' as const,
          status: 'DONE' as const,
          fileName: 'a.json',
          createdById: manager.userId,
          organizationId: id,
          usePeriodStart: new Date(),
          finishedAt: new Date(),
        })),
      });

      const answers = await Promise.all(
        [1, 2, 3].map(() => manager.upload(json({}), 'a.json')),
      );

      expect(answers.map(({ status }) => status).sort()).toEqual([
        202, 409, 409,
      ]);
    });

    it('refuses large JSON', async () => {
      const { manager } = await newCompany();
      const large = json({ basics: { summary: 'a'.repeat(1024 * 1024) } });
      await manager.upload(large, 'a.json').expect(413);
    });
  });

  it('is there for the company after who sent it has gone, and goes with it', async () => {
    const { id, manager, upload } = await withUpload();
    const colleague = await newPerson(id);
    await prisma.organizationManager.create({
      data: { userId: colleague.userId, organizationId: id, role: 'MANAGER' },
    });
    await colleague.upload(json(resume('Bob')), 'bob.json').expect(202);

    await deleteUserData(app, colleague.userId);
    expect((await manager.list()).items).toMatchObject([
      { id: upload.id },
      { name: 'Bob' },
    ]);

    await deleteUserData(app, manager.userId);
    expect(await prisma.job.count()).toBe(0);
  });

  it('does not exist while companies are off', async () => {
    const { manager } = await newCompany();
    process.env.COMPANIES_ENABLED = 'false';
    try {
      await manager.send('get').expect(404);
      await manager.upload(PDF).expect(404);
    } finally {
      process.env.COMPANIES_ENABLED = 'true';
    }
  });
});
