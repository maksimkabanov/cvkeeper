import { generateKeyPairSync } from 'node:crypto';
import { INestApplication, Logger } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { sign } from 'jsonwebtoken';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/configure-app';
import type {
  EmployeeListDto,
  EmployeeTailoringDto,
} from '../src/companies/employees.dto';
import { Entitlements } from '../src/entitlements/entitlements.service';
import { SERVICE_LIMITS_ID } from '../src/entitlements/usage-counters';
import { COMPANY_PLANS, FREE_PLAN } from '../src/entitlements/plans';
import { UnpaidModelError } from '../src/language-model/unpaid';
import { PrismaService } from '../src/prisma.service';
import type {
  TailoringsDto,
  TailoringStatusDto,
} from '../src/tailoring/dto/tailoring.dto';
import { ResumeTailor, TailoringError } from '../src/tailoring/resume-tailor';
import {
  COMPANY_SERVICE_TAILORINGS,
  RESULT_KEPT_MS,
  SERVICE_TAILORINGS,
  TailorQueue,
} from '../src/tailoring/tailor-queue';
import { TailorWorker } from '../src/tailoring/tailor-worker';
import type { PlanCode } from '../src/generated/client';
import { deleteUserData } from './delete-user-data';
import { setPlans } from './set-plans';

const URL = '/api/tailorings';
const COMPANY_URL = '/api/company/tailorings';
const PAST = new Date(Date.now() - 60_000);
const LIMIT = FREE_PLAN.aiActions.limit;
const CONTENT = {
  basics: { name: 'Jane Doe', email: 'jane@example.com', label: 'Developer' },
};
const TAILORING = {
  vacancy: { title: 'Engineer', company: '', language: 'en', requirements: [] },
  edits: [],
  notes: ['A NUL \0 the database refuses'],
};

const keys = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
});

/** Against a real Postgres. Deletes every job of the database it runs on. */
describe('the queue of vacancies (e2e)', () => {
  const tailor = { enabled: true, tailor: jest.fn() };
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let queue: TailorQueue;
  let worker: TailorWorker;
  let users = 0;
  let log: jest.SpyInstance;

  /** A new user with a saved profile. */
  const newPerson = async () => {
    const userId = `e2e-tailor-${process.pid}-${Date.now()}-${++users}`;
    await prisma.user.create({ data: { id: userId } });
    const addProfile = () =>
      prisma.profileData.create({
        data: { title: 'CV', content: CONTENT, createdById: userId },
      });
    const profile = await addProfile();
    const token = sign({ sub: userId, email: 'a@b.co' }, keys.privateKey, {
      algorithm: 'RS256',
      expiresIn: '5m',
    });
    const send = (method: 'get' | 'post' | 'delete', path = '') =>
      request(app.getHttpServer())
        [method](URL + path)
        .set('Authorization', `Bearer ${token}`);
    return {
      userId,
      token,
      profile,
      addProfile,
      ask: ({ id, updatedAt } = profile) =>
        send('post').send({
          profileId: id,
          updatedAt: updatedAt.toISOString(),
          vacancy: 'Backend developer',
          wishes: '',
          language: 'en',
        }),
      status: async (profileId = profile.id) =>
        (await send('get', `?profileId=${profileId}`).expect(200))
          .body as TailoringStatusDto,
      edits: (id: string) => send('get', `/${id}`),
      dismiss: (id: string) => send('delete', `/${id}`),
    };
  };

  beforeAll(async () => {
    process.env.JWT_PUBLIC_KEY = keys.publicKey;
    process.env.COMPANIES_ENABLED = 'true';
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(ResumeTailor)
      .useValue(tailor)
      .compile();
    app = configureApp(
      moduleRef.createNestApplication<NestExpressApplication>(),
    );
    await app.init();
    prisma = app.get(PrismaService);
    queue = app.get(TailorQueue);
    worker = app.get(TailorWorker);
  });

  beforeEach(async () => {
    log = jest.spyOn(Logger.prototype, 'error').mockImplementation();
    tailor.tailor.mockReset().mockResolvedValue(TAILORING);
    await prisma.job.deleteMany();
    await prisma.usageCounter.deleteMany({
      where: { userId: SERVICE_LIMITS_ID },
    });
  });

  afterEach(() => log.mockRestore());

  afterAll(async () => {
    delete process.env.COMPANIES_ENABLED;
    await app.close();
  });

  it('keeps the edits for the owner of the profile, but not the texts', async () => {
    const person = await newPerson();
    const { body } = await person.ask().expect(202);
    expect(body).toMatchObject({
      remaining: LIMIT - 1,
      job: { status: 'QUEUED', secondsLeft: 10 },
    });
    const queued = await prisma.job.findFirstOrThrow();
    expect(queued.input).toMatchObject({ vacancy: 'Backend developer' });
    expect(JSON.stringify(queued.input)).not.toContain('Jane');

    await worker.runNext();

    const { job } = await person.status();
    expect(job).toEqual({ id: queued.id, status: 'DONE' });
    expect((await prisma.job.findFirstOrThrow()).input).toBeNull();
    const { body: edits } = await person.edits(queued.id).expect(200);
    expect(edits).toEqual({
      ...TAILORING,
      vacancyId: expect.any(String) as string,
      notes: ['A NUL  the database refuses'],
      profileUpdatedAt: person.profile.updatedAt.toISOString(),
    });
    const stranger = await newPerson();
    await stranger.edits(queued.id).expect(404);
    await stranger.dismiss(queued.id).expect(404);
    await stranger.ask(person.profile).expect(404);
    expect((await stranger.status(person.profile.id)).job).toBeUndefined();

    await person.dismiss(queued.id).expect(204);
    expect((await person.status()).job).toBeUndefined();
  });

  it('refuses a profile saved since, without counting it', async () => {
    const person = await newPerson();
    const { body } = await person
      .ask({ ...person.profile, updatedAt: PAST })
      .expect(409);

    expect(body).toMatchObject({ code: 'PROFILE_CHANGED' });
    expect((await person.status()).remaining).toBe(LIMIT);
  });

  it('answers 404 when the profile is deleted at the same moment', async () => {
    const person = await newPerson();
    const remove = () =>
      prisma.profileData.delete({ where: { id: person.profile.id } });
    // After the profile was found, before the job refers to it
    const spend = jest
      .spyOn(app.get(Entitlements), 'spend')
      .mockImplementationOnce(async (_tx, { limitsId }, metric) => {
        await remove();
        return { limitsId, metric, periodStart: new Date() };
      });

    await person.ask().expect(404);

    spend.mockRestore();
    expect((await person.status()).remaining).toBe(LIMIT);
  });

  it('takes one vacancy of a user at a time, also of two sent at once', async () => {
    const person = await newPerson();
    const other = await person.addProfile();

    const answers = await Promise.all([person.ask(), person.ask(other)]);

    expect(answers.map(({ status }) => status).sort()).toEqual([202, 409]);
    expect(answers.find(({ status }) => status === 409)!.body).toMatchObject({
      code: 'TAILORING_RUNNING',
    });
    expect((await person.status()).remaining).toBe(LIMIT - 1);
  });

  it('replaces the edits of the same profile only', async () => {
    const person = await newPerson();
    const other = await person.addProfile();
    for (const profile of [person.profile, other, other]) {
      await person.ask(profile).expect(202);
      await worker.runNext();
    }

    expect(await prisma.job.count()).toBe(2);
    expect((await person.status()).job).toMatchObject({ status: 'DONE' });
    const { body } = await person.ask().expect(403);
    expect(body).toMatchObject({ metric: 'aiActions', limit: LIMIT });
    // The refused one must not cost the edits that are there
    expect(await prisma.job.count()).toBe(2);
  });

  it('gives back what is no vacancy, but only so many times a day', async () => {
    tailor.tailor.mockRejectedValue(new TailoringError('NOT_A_VACANCY'));
    const person = await newPerson();
    for (let i = 0; i < FREE_PLAN.aiAttempts.limit; i += 1) {
      await person.ask().expect(202);
      await worker.runNext();
      expect(await person.status()).toMatchObject({
        remaining: LIMIT,
        job: { status: 'FAILED', problem: 'NOT_A_VACANCY' },
      });
    }

    const { body } = await person.ask().expect(403);
    expect(body).toMatchObject({ metric: 'aiAttempts' });
    expect((await person.status()).refusal).toMatchObject({
      metric: 'aiAttempts',
    });
  });

  it('takes nothing from anybody while the model is not paid for', async () => {
    tailor.tailor.mockRejectedValue(new UnpaidModelError());
    const person = await newPerson();
    for (let i = 0; i <= FREE_PLAN.aiAttempts.limit; i += 1) {
      await person.ask().expect(202);
      await worker.runNext();
    }

    const status = await person.status();
    expect(status).toMatchObject({
      remaining: LIMIT,
      job: { status: 'FAILED', problem: 'FAILED' },
    });
    expect(status.refusal).toBeUndefined();
    const service = await prisma.usageCounter.findFirstOrThrow({
      where: { userId: SERVICE_LIMITS_ID, metric: 'aiAttempts' },
    });
    expect(service.value).toBe(0);
  });

  it('stops at the cap of the whole service, without counting it', async () => {
    await prisma.usageCounter.create({
      data: {
        userId: SERVICE_LIMITS_ID,
        metric: 'aiAttempts',
        periodStart: new Date(),
        value: SERVICE_TAILORINGS.limit,
      },
    });
    const person = await newPerson();

    const { body } = await person.ask().expect(503);

    expect(body).toMatchObject({ code: 'SERVICE_LIMIT_REACHED' });
    expect((await person.status()).remaining).toBe(LIMIT);
  });

  it('hands the vacancy of a dead worker to another one', async () => {
    const person = await newPerson();
    await person.ask().expect(202);
    const dead = await queue.claim();
    await expect(queue.claim()).resolves.toBeUndefined();
    await prisma.job.updateMany({ data: { lockedUntil: PAST } });

    const next = await queue.claim();

    expect(next).toMatchObject({ id: dead!.id, attempts: 2 });
    await expect(queue.succeed(dead!, TAILORING)).resolves.toBe(false);
    await expect(queue.succeed(next!, TAILORING)).resolves.toBe(true);
  });

  it.each<
    [string, (person: { userId: string; id: string }) => Promise<unknown>]
  >([
    ['the profile', ({ id }) => prisma.profileData.delete({ where: { id } })],
    ['the account', ({ userId }) => deleteUserData(app, userId)],
  ])('stores nothing once %s is deleted', async (_name, remove) => {
    const { ask, userId, profile } = await newPerson();
    await ask().expect(202);
    const run = await queue.claim();

    await remove({ userId, id: profile.id });

    await expect(queue.succeed(run!, TAILORING)).resolves.toBe(false);
    expect(await prisma.job.count()).toBe(0);
  });

  describe('for employees of a company', () => {
    const PER_EMPLOYEE = 2;
    const EMPLOYEES = '/api/company/employees';
    const SETTING = `${EMPLOYEES}/tailoring`;

    const newTeam = async (plan?: PlanCode, perEmployee = PER_EMPLOYEE) => {
      const owner = await newPerson();
      const { userId } = owner;
      const as =
        ({ token }: { token: string }) =>
        (method: 'get' | 'put', path: string, body?: object) =>
          request(app.getHttpServer())
            [method](path)
            .set('Authorization', `Bearer ${token}`)
            .send(body);
      const { id: organizationId } = await prisma.organization.create({
        data: { name: 'Acme', limitsId: userId },
      });
      await prisma.user.update({
        where: { id: userId },
        data: { organizationId },
      });
      await prisma.organizationManager.create({
        data: { userId, organizationId, role: 'OWNER' },
      });
      const profile = await prisma.profileData.update({
        where: { id: owner.profile.id },
        data: { organizationId },
      });
      const setPlan = (...plans: PlanCode[]) =>
        setPlans(
          prisma,
          userId,
          plans.map((plan) => ({ plan, endsAt: null })),
        );
      if (plan) await setPlan(plan);
      const set = (perEmployee: number) =>
        as(owner)('put', SETTING, { perEmployee });
      if (perEmployee) await set(perEmployee).expect(200);

      const newEmployee = async (employeeAccess: 'READ' | 'EDIT' = 'EDIT') => {
        const person = await newPerson();
        await prisma.user.update({
          where: { id: person.userId },
          data: { organizationId },
        });
        const { id: employeeId } = await prisma.employee.create({
          data: { organizationId, fullName: 'Ada', userId: person.userId },
        });
        const profile = await prisma.profileData.create({
          data: {
            title: 'CV',
            content: CONTENT,
            createdById: userId,
            organizationId,
            employeeId,
            visibility: 'SHARED_WITH_EMPLOYEE',
            employeeAccess,
          },
        });
        const ask = () => person.ask(profile);
        const status = () => person.status(profile.id);
        return {
          ...person,
          employeeId,
          profile,
          ask,
          askFor: person.ask,
          status,
        };
      };
      const use = async () => {
        const { body } = await as(owner)('get', SETTING).expect(200);
        return body as EmployeeTailoringDto;
      };
      return {
        owner: { ...owner, profile, ask: () => owner.ask(profile) },
        as,
        set,
        setPlan,
        newEmployee,
        use,
      };
    };

    it('is paid by the company, up to what the owner allows each', async () => {
      const { owner, as, newEmployee, use } = await newTeam('COMPANY_25');
      const [ada, bob] = [await newEmployee(), await newEmployee()];
      const { limit } = COMPANY_PLANS.COMPANY_25.aiActions;
      expect(await ada.status()).toMatchObject({
        enabled: true,
        limit: PER_EMPLOYEE,
        remaining: PER_EMPLOYEE,
      });

      for (let i = 0; i < PER_EMPLOYEE; i += 1) {
        await ada.ask().expect(202);
        await worker.runNext();
      }

      const { body } = await ada.ask().expect(403);
      expect(body).toMatchObject({ metric: 'aiActions', limit: PER_EMPLOYEE });
      expect((await owner.status()).remaining).toBe(limit - PER_EMPLOYEE);
      expect((await bob.status()).remaining).toBe(PER_EMPLOYEE);
      expect(await use()).toEqual({
        available: true,
        perEmployee: PER_EMPLOYEE,
        together: { limit: limit / 2, days: 30, used: PER_EMPLOYEE },
      });
      const tailored = async () => {
        const { body } = await as(owner)('get', EMPLOYEES).expect(200);
        const { items } = body as EmployeeListDto;
        return new Map(items.map((one) => [one.id, one.tailored]));
      };
      expect(await tailored()).toEqual(
        new Map([
          [ada.employeeId, PER_EMPLOYEE],
          [bob.employeeId, 0],
        ]),
      );
      // Their period is over
      await prisma.usageCounter.updateMany({
        where: { userId: `employee:${ada.employeeId}` },
        data: { periodStart: new Date(Date.now() - 31 * 24 * 60 * 60 * 1000) },
      });
      expect((await tailored()).get(ada.employeeId)).toBe(0);
      // The managers see how often, and not for what
      const { job } = await ada.status();
      await ada.edits(job!.id).expect(200);
      await owner.edits(job!.id).expect(404);
    });

    it('leaves half of the AI actions to the managers', async () => {
      const { owner, newEmployee } = await newTeam('COMPANY_25');
      const ada = await newEmployee();
      const { limit } = COMPANY_PLANS.COMPANY_25.aiActions;
      const day = 24 * 60 * 60 * 1000;
      const setUses = (companyStart: number, used: number) =>
        Promise.all(
          [owner.userId, `employees:${owner.userId}`].map((userId) => {
            const uses = {
              periodStart: new Date(companyStart),
              days: 30,
              value: used,
            };
            const key = { userId, metric: 'aiActions' };
            return prisma.usageCounter.upsert({
              where: { userId_metric: key },
              create: { ...key, ...uses },
              update: uses,
            });
          }),
        );
      const start = Date.now() - 10 * day;
      await setUses(start, limit / 2);

      const { body } = await ada.ask().expect(403);
      expect(body).toMatchObject({
        metric: 'aiActions',
        ofCompany: true,
        availableAt: new Date(start + 30 * day).toISOString(),
      });
      expect(await ada.status()).toMatchObject({
        remaining: 0,
        refusal: body as object,
      });
      // The refused one cost nobody anything
      expect((await owner.status()).remaining).toBe(limit / 2);
      await owner.ask().expect(202);

      // Employees get a new half only with the new period of the company
      await setUses(Date.now() - 31 * day, limit / 2);
      await ada.ask().expect(202);
      const starts = await prisma.usageCounter.findMany({
        where: {
          userId: { in: [owner.userId, `employees:${owner.userId}`] },
          metric: 'aiActions',
        },
        select: { value: true, periodStart: true },
      });
      expect(starts[0]).toMatchObject({ value: 1 });
      expect(starts[1]).toEqual(starts[0]);
    });

    it.each([
      ['no vacancy', () => new TailoringError('NOT_A_VACANCY'), 1],
      ['not paid for', () => new UnpaidModelError(), 0],
    ])('gives everything back for what is %s', async (_name, error, tries) => {
      tailor.tailor.mockRejectedValue(error());
      const { owner, newEmployee, use } = await newTeam('COMPANY_25');
      const ada = await newEmployee();
      await ada.ask().expect(202);
      await worker.runNext();

      expect((await ada.status()).remaining).toBe(PER_EMPLOYEE);
      expect(await use()).toMatchObject({ together: { used: 0 } });
      const counters = await prisma.usageCounter.findMany({
        where: {
          userId: {
            in: [
              owner.userId,
              `employees:${owner.userId}`,
              `employee:${ada.employeeId}`,
            ],
          },
        },
        select: { metric: true, value: true },
      });
      const of = (metric: string) =>
        counters.filter((row) => row.metric === metric).map((row) => row.value);
      expect(of('aiActions')).toEqual([0, 0, 0]);
      expect(of('aiAttempts')).toEqual([tries, tries, tries]);
    });

    it('sleeps without a plan, and goes on with one', async () => {
      const { newEmployee, use, setPlan } = await newTeam();
      const ada = await newEmployee();
      expect(await use()).toMatchObject({
        available: false,
        perEmployee: PER_EMPLOYEE,
      });
      expect((await ada.status()).enabled).toBe(false);
      await ada.ask().expect(403);

      await setPlan('COMPANY_25');

      expect((await ada.status()).enabled).toBe(true);
      await ada.ask().expect(202);
    });

    it('is off until the owner offers it, and nobody else may', async () => {
      const { as, newEmployee, set, owner } = await newTeam('COMPANY_25', 0);
      const ada = await newEmployee();
      expect((await ada.status()).enabled).toBe(false);
      await ada.ask().expect(403);
      await as(ada)('put', SETTING, { perEmployee: 5 }).expect(403);
      await as(ada)('get', SETTING).expect(403);

      const manager = await newPerson();
      const { organizationId } = await prisma.user.findUniqueOrThrow({
        where: { id: owner.userId },
      });
      await prisma.user.update({
        where: { id: manager.userId },
        data: { organizationId },
      });
      await prisma.organizationManager.create({
        data: {
          userId: manager.userId,
          organizationId: organizationId!,
          role: 'MANAGER',
        },
      });
      await as(manager)('get', SETTING).expect(200);
      await as(manager)('put', SETTING, { perEmployee: 5 }).expect(403);
      await set(1000).expect(400);
      expect((await ada.status()).enabled).toBe(false);
    });

    it('is for the profiles an employee may propose changes of', async () => {
      const { owner, newEmployee } = await newTeam('COMPANY_25');
      const reader = await newEmployee('READ');
      const ada = await newEmployee();

      await reader.ask().expect(404);
      await reader.askFor(ada.profile).expect(404);
      await reader.askFor(owner.profile).expect(404);

      await ada.ask().expect(202);
      await worker.runNext();
      const { job } = await ada.status();
      await prisma.profileData.update({
        where: { id: ada.profile.id },
        data: { visibility: 'INTERNAL' },
      });
      await ada.edits(job!.id).expect(404);
    });
  });

  describe('for many profiles of a company', () => {
    const FREE = COMPANY_PLANS.FREE;

    const newManager = async () => {
      const person = await newPerson();
      const as = (method: 'get' | 'post', path: string, body?: object) =>
        request(app.getHttpServer())
          [method](path)
          .set('Authorization', `Bearer ${person.token}`)
          .send(body);
      const { body } = await as('post', '/api/company', {
        name: 'Acme',
        accepted: true,
      }).expect(201);
      const organizationId = (body as { id: string }).id;
      const addProfiles = (count: number) =>
        Promise.all(
          Array.from({ length: count }, async (_, index) => {
            const { id } = await prisma.profileData.create({
              data: {
                title: `CV ${index}`,
                content: CONTENT,
                createdById: person.userId,
                organizationId,
              },
            });
            return id;
          }),
        );
      return {
        ...person,
        organizationId,
        addProfiles,
        askMany: (profileIds: string[]) =>
          as('post', COMPANY_URL, {
            profileIds,
            vacancy: 'Backend developer',
            wishes: '',
            language: 'en',
          }),
        recent: async () =>
          (await as('get', COMPANY_URL).expect(200)).body as TailoringsDto,
      };
    };

    it('uses one action for each and shows the edits of all', async () => {
      const manager = await newManager();
      const ids = await manager.addProfiles(3);
      const { body } = await manager.askMany(ids).expect(202);
      expect(body).toMatchObject({
        remaining: FREE.aiActions.limit - 3,
        attempts: FREE.aiAttempts.limit - 3,
      });
      await manager.askMany(ids.slice(0, 1)).expect(409);
      for (const id of ids) {
        expect((await manager.status(id)).job).toMatchObject({
          status: 'QUEUED',
        });
      }

      while (await worker.runNext());

      const { items } = await manager.recent();
      expect(items.map(({ profile }) => profile.id).sort()).toEqual(ids.sort());
      for (const { id, ...item } of items) {
        expect(item.profile.name).toBe('Jane Doe');
        expect(item).toMatchObject({
          status: 'DONE',
          vacancy: 'Engineer',
          edits: 0,
        });
        await manager.edits(id).expect(200);
      }
    });

    it('takes none when one is refused', async () => {
      const manager = await newManager();
      const ids = await manager.addProfiles(FREE.aiActions.limit + 1);
      const { profile } = await newPerson();

      const { body } = await manager.askMany(ids).expect(403);
      expect(body).toMatchObject({ metric: 'aiActions' });
      await manager.askMany([ids[0], profile.id]).expect(404);
      await prisma.usageCounter.create({
        data: {
          userId: SERVICE_LIMITS_ID,
          metric: 'aiAttempts',
          periodStart: new Date(),
          value: COMPANY_SERVICE_TAILORINGS.limit - 1,
        },
      });
      await manager.askMany(ids.slice(0, 2)).expect(503);

      expect(await prisma.job.count()).toBe(0);
      expect((await manager.recent()).remaining).toBe(FREE.aiActions.limit);
    });

    it('is for managers of a company only', async () => {
      const { organizationId, addProfiles } = await newManager();
      const [id] = await addProfiles(1);
      const colleague = await newPerson();
      await prisma.user.update({
        where: { id: colleague.userId },
        data: { organizationId },
      });
      for (const person of [colleague, await newPerson()]) {
        const auth = `Bearer ${person.token}`;
        const server = app.getHttpServer();
        await request(server)
          .get(COMPANY_URL)
          .set('Authorization', auth)
          .expect(403);
        await request(server)
          .post(COMPANY_URL)
          .set('Authorization', auth)
          .send({
            profileIds: [id],
            vacancy: 'Backend developer',
            wishes: '',
            language: 'en',
          })
          .expect(403);
      }
    });

    it('lets a person who came later go before the rest of them', async () => {
      const manager = await newManager();
      // The answers of the other tests took no time
      queue.tookMs(50_000);
      const { body: many } = await manager
        .askMany(await manager.addProfiles(5))
        .expect(202);
      const [last, ...others] = (many as TailoringsDto).items;
      const first = others[others.length - 1];
      const person = await newPerson();
      const { body } = await person.ask().expect(202);
      // One of the five comes first, not all of them
      const { job } = body as TailoringStatusDto;
      expect(job?.secondsLeft).toBe(first.secondsLeft);
      expect(job?.secondsLeft).toBeLessThan(last.secondsLeft!);

      await queue.claim();
      const second = await queue.claim();

      const { createdById } = await prisma.job.findUniqueOrThrow({
        where: { id: second!.id },
      });
      expect(createdById).toBe(person.userId);
    });
  });

  it('deletes edits nobody came for', async () => {
    await (await newPerson()).ask().expect(202);
    await worker.runNext();
    await queue.cleanUp();
    expect(await prisma.job.count()).toBe(1);

    await prisma.job.updateMany({
      data: { finishedAt: new Date(Date.now() - RESULT_KEPT_MS - 1000) },
    });
    await queue.cleanUp();

    expect(await prisma.job.count()).toBe(0);
  });
});
