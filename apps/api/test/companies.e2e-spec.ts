import { generateKeyPairSync } from 'node:crypto';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { sign } from 'jsonwebtoken';
import request from 'supertest';
import { lockCompany } from '../src/access/membership';
import { AppModule } from '../src/app.module';
import type { CompanyStatusDto } from '../src/companies/companies.dto';
import {
  companyMembershipsOf,
  type EmployeeAccount,
  invitedEmployee,
  openEmployeeAccount,
  stopEmployeeAccount,
} from '../src/companies/company-accounts';
import type {
  EmployeeDto,
  EmployeeListDto,
} from '../src/companies/employees.dto';
import { configureApp } from '../src/configure-app';
import { Entitlements } from '../src/entitlements/entitlements.service';
import { COMPANY_PLANS } from '../src/entitlements/plans';
import type { PlanDto } from '../src/entitlements/plan.dto';
import { employeeCounter } from '../src/entitlements/usage-counters';
import type { PlanCode, Prisma } from '../src/generated/client';
import { PrismaService } from '../src/prisma.service';
import { RendererClient } from '../src/prints/renderer-client';
import { UsersService } from '../src/users/users.service';
import { deleteUserData } from './delete-user-data';
import { setPlans } from './set-plans';
import { untilWaiting } from './waiting-for-locks';

const COMPANY = '/api/company';
const EMPLOYEES = '/api/company/employees';
const PROFILES = '/api/profile-data';
const NEW_COMPANY = { name: ' Acme ', accepted: true };

type Method = 'get' | 'post' | 'put' | 'patch' | 'delete';

/** Against a real Postgres: who sees what depends on its rows. */
describe('companies (e2e)', () => {
  const keys = generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  });
  const run = `e2e-company-${process.pid}-${Date.now()}`;
  let people = 0;
  let app: NestExpressApplication;
  let users: UsersService;
  let prisma: PrismaService;

  const newPerson = async () => {
    const userId = `${run}-${++people}`;
    await prisma.user.create({ data: { id: userId } });
    const token = sign({ sub: userId, email: 'a@b.co' }, keys.privateKey, {
      algorithm: 'RS256',
      expiresIn: '5m',
    });
    const send = (method: Method, path: string, body?: object) =>
      request(app.getHttpServer())
        [method](path)
        .set('Authorization', `Bearer ${token}`)
        .send(body);
    return {
      userId,
      send,
      addProfile: (title = 'CV') =>
        send('post', PROFILES, { title, content: {} }),
      titles: async () => {
        const { body } = await send('get', PROFILES).expect(200);
        return (body as { items: { title: string }[] }).items.map(
          ({ title }) => title,
        );
      },
      company: async () =>
        (await send('get', COMPANY).expect(200)).body as CompanyStatusDto,
    };
  };

  /** With a plan, as the limits without one are too low for most tests. */
  const newOwner = async (plan: PlanCode = 'COMPANY_25') => {
    const owner = await newPerson();
    await setPlans(prisma, owner.userId, [{ plan, endsAt: null }]);
    const { body } = await owner.send('post', COMPANY, NEW_COMPANY).expect(201);
    return { ...owner, organizationId: (body as { id: string }).id };
  };

  /** Another account of the company, as an invitation will make one. */
  const newColleague = async (organizationId: string, manages: boolean) => {
    const person = await newPerson();
    const { userId } = person;
    await prisma.user.update({
      where: { id: userId },
      data: { organizationId },
    });
    if (manages) {
      await prisma.organizationManager.create({
        data: { userId, organizationId, role: 'MANAGER' },
      });
    }
    return person;
  };

  beforeAll(async () => {
    process.env.JWT_PUBLIC_KEY = keys.publicKey;
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(RendererClient)
      .useValue({ sharedPage: () => Promise.resolve('<html>') })
      .compile();
    app = configureApp(
      moduleRef.createNestApplication<NestExpressApplication>(),
    );
    await app.init();
    users = app.get(UsersService);
    prisma = app.get(PrismaService);
  });

  beforeEach(() => {
    process.env.COMPANIES_ENABLED = 'true';
  });

  afterAll(async () => {
    delete process.env.COMPANIES_ENABLED;
    const startsWith = run;
    await prisma.resumeLink.deleteMany({
      where: { createdById: { startsWith } },
    });
    await prisma.accountPlan.deleteMany({
      where: { limitsId: { startsWith } },
    });
    await prisma.usageCounter.deleteMany({
      where: { userId: { startsWith } },
    });
    await prisma.profileData.deleteMany({
      where: { createdById: { startsWith } },
    });
    await prisma.organization.deleteMany({
      where: { users: { some: { id: { startsWith } } } },
    });
    await prisma.organizationManager.deleteMany({
      where: { userId: { startsWith } },
    });
    await prisma.account.deleteMany({ where: { id: { startsWith } } });
    await prisma.companyInvitation.deleteMany({ where: { limitsId: run } });
    await prisma.user.deleteMany({ where: { id: { startsWith } } });
    await app.close();
  });

  it.each([undefined, '', 'false'])(
    'has no companies when COMPANIES_ENABLED is %p',
    async (value) => {
      if (value === undefined) delete process.env.COMPANIES_ENABLED;
      else process.env.COMPANIES_ENABLED = value;
      const person = await newPerson();

      expect(await person.company()).toEqual({ enabled: false });
      await person.send('post', COMPANY, NEW_COMPANY).expect(404);
      await person.send('patch', COMPANY, { name: 'Acme' }).expect(404);
    },
  );

  describe('the limit of different names', () => {
    const add = (person: Awaited<ReturnType<typeof newPerson>>, name: string) =>
      person.send('post', PROFILES, {
        title: 'CV',
        content: { basics: { name } },
      });

    it('holds for profiles added and renamed at the same moment', async () => {
      const person = await newPerson();
      // Room for all these profiles: the limit of names is the same in every plan
      await setPlans(prisma, person.userId, [{ plan: 'PLUS', endsAt: null }]);
      const ids: string[] = [];
      for (let i = 0; i < 9; i += 1) {
        const { body } = await add(person, ' Ann  Lee').expect(201);
        ids.push((body as { id: string }).id);
      }

      const answers = await Promise.all([
        add(person, 'Added'),
        ...ids.slice(1).map((id, index) =>
          person.send('patch', `${PROFILES}/${id}`, {
            content: { basics: { name: `Renamed ${index}` } },
          }),
        ),
      ]);

      const passed = answers.filter(({ status }) => status < 300);
      const refused = answers.filter(({ status }) => status === 403);
      expect(passed).toHaveLength(2);
      expect(refused).toHaveLength(7);
      for (const { body } of refused) {
        expect(body).toMatchObject({ metric: 'names', limit: 3 });
      }
      const rows = await prisma.profileData.findMany({
        where: { createdById: person.userId },
        select: { content: true },
      });
      const names = rows.map(
        ({ content }) => (content as { basics: { name: string } }).basics.name,
      );
      expect(new Set(names).size).toBe(3);
    });

    it('is not for a company', async () => {
      const owner = await newOwner();
      for (const name of ['A', 'B', 'C', 'D']) {
        await add(owner, name).expect(201);
      }
      const printed = await owner.send('post', '/api/prints/jobs', {
        templateId: 'classic',
        data: { basics: { name: 'E' } },
      });
      expect(printed.status).toBe(202);
      await prisma.job.deleteMany({ where: { createdById: owner.userId } });
    });
  });

  it('lets only who has a plan of a company make one when invited', async () => {
    process.env.COMPANIES_ENABLED = 'invited';
    const stranger = await newPerson();
    expect(await stranger.company()).toEqual({ enabled: false });
    await stranger.send('post', COMPANY, NEW_COMPANY).expect(404);

    const past = new Date('2026-01-01T00:00:00.000Z');
    const late = await newPerson();
    await setPlans(prisma, late.userId, [{ plan: 'COMPANY_25', endsAt: past }]);
    await setPlans(prisma, stranger.userId, [{ plan: 'AI', endsAt: null }]);
    for (const person of [late, stranger]) {
      expect(await person.company()).toEqual({ enabled: false });
      await person.send('post', COMPANY, NEW_COMPANY).expect(404);
    }

    const invited = await newPerson();
    await setPlans(prisma, invited.userId, [
      { plan: 'COMPANY_25', endsAt: null },
    ]);
    expect(await invited.company()).toEqual({ enabled: true });
    await invited.send('post', COMPANY, NEW_COMPANY).expect(201);
    // The company outlives its plan
    await setPlans(prisma, invited.userId, [
      { plan: 'COMPANY_25', endsAt: past },
    ]);
    expect(await invited.company()).toMatchObject({
      enabled: true,
      company: { name: 'Acme' },
    });
    await invited.send('get', EMPLOYEES).expect(200);
  });

  it('takes the account and its profiles into the new company', async () => {
    const person = await newPerson();
    await person.addProfile('First').expect(201);
    await person.addProfile('Second').expect(201);
    expect(await person.company()).toEqual({ enabled: true });

    const { body } = await person
      .send('post', COMPANY, NEW_COMPANY)
      .expect(201);

    const { id } = body as { id: string };
    const company = { id, name: 'Acme', role: 'OWNER' };
    expect(body).toEqual(company);
    expect(await person.company()).toEqual({ enabled: true, company });
    await person.addProfile('Third').expect(201);
    expect(await person.titles()).toEqual(['Third', 'Second', 'First']);
    expect(
      await prisma.profileData.count({ where: { organizationId: id } }),
    ).toBe(3);
  });

  it.each([
    ['the move was not accepted', { name: 'Acme' }],
    ['the name is blank', { ...NEW_COMPANY, name: '  ' }],
  ])('makes no company when %s', async (_case, body) => {
    const person = await newPerson();
    await person.send('post', COMPANY, body).expect(400);
    expect(await person.company()).toEqual({ enabled: true });
  });

  it('makes one company of many requests at once', async () => {
    const person = await newPerson();

    const answers = await Promise.all(
      Array.from({ length: 4 }, () =>
        person.send('post', COMPANY, NEW_COMPANY),
      ),
    );

    expect(answers.map(({ status }) => status).sort()).toEqual([
      201, 409, 409, 409,
    ]);
  });

  it('shows the profiles of a company to its managers only', async () => {
    const owner = await newOwner();
    const { organizationId } = owner;
    const manager = await newColleague(organizationId, true);
    const employee = await newColleague(organizationId, false);
    const others = [employee, await newOwner(), await newPerson()];
    const { body } = await owner.addProfile('Of the owner').expect(201);
    await manager.addProfile('Of the manager').expect(201);
    const path = `${PROFILES}/${(body as { id: string }).id}`;

    for (const person of [owner, manager]) {
      const titles = await person.titles();
      expect(titles.sort()).toEqual(['Of the manager', 'Of the owner']);
      await person.send('patch', path, { project: 'Ours' }).expect(200);
    }
    for (const person of others) {
      expect(await person.titles()).toEqual([]);
      await person.send('get', path).expect(404);
      await person.send('patch', path, { project: 'Mine' }).expect(404);
      await person.send('delete', path).expect(404);
    }
    await employee.addProfile().expect(403);
  });

  it('lets only the owner rename the company', async () => {
    const owner = await newOwner();
    const manager = await newColleague(owner.organizationId, true);
    const stranger = await newPerson();

    await manager.send('patch', COMPANY, { name: 'Theirs' }).expect(403);
    await stranger.send('patch', COMPANY, { name: 'Theirs' }).expect(403);
    await owner.send('patch', COMPANY, { name: 'Better' }).expect(204);

    expect((await manager.company()).company).toEqual({
      id: owner.organizationId,
      name: 'Better',
      role: 'MANAGER',
    });
  });

  it('gives all people of a company one limit of profiles', async () => {
    const owner = await newOwner();
    const { organizationId, userId } = owner;
    const manager = await newColleague(organizationId, true);
    const limit = COMPANY_PLANS.COMPANY_25.profiles;
    await prisma.profileData.createMany({
      data: Array.from({ length: limit - 1 }, () => ({
        title: 'CV',
        content: {},
        createdById: userId,
        organizationId,
      })),
    });

    const answers = await Promise.all([
      owner.addProfile(),
      manager.addProfile(),
    ]);

    expect(answers.map(({ status }) => status).sort()).toEqual([201, 403]);
  });

  describe('copies for a client', () => {
    const LOOK = { templateId: 'classic', settings: { language: 'es' } };
    const copy = (
      { send }: Awaited<ReturnType<typeof newPerson>>,
      profileIds: string[],
    ) =>
      send('post', `${PROFILES}/duplicate`, { profileIds, project: 'Globex' });

    it('are like their sources, but not shared, main or for another client', async () => {
      const owner = await newOwner();
      const { organizationId, userId } = owner;
      const employee = await prisma.employee.create({
        data: { organizationId, fullName: 'Ada' },
      });
      const look = { templateId: 'compact', settings: { language: 'en' } };
      await prisma.organization.update({
        where: { id: organizationId },
        data: { look: LOOK },
      });
      const source = {
        title: 'Hers',
        project: 'Initech',
        content: { basics: { name: 'Ada' } },
        look,
        employeeId: employee.id,
        visibility: 'SHARED_WITH_EMPLOYEE' as const,
        employeeAccess: 'EDIT' as const,
        isMain: true,
        createdById: userId,
        organizationId,
      };
      const add = (data: object) =>
        prisma.profileData.create({ data: { ...source, ...data } });
      const hers = await add({});
      const plain = await add({ title: 'No look', look: undefined });
      const other = await newOwner();
      const { body } = await other.addProfile('Of another').expect(201);
      const foreign = (body as { id: string }).id;

      const manager = await newColleague(organizationId, true);
      const reader = await newColleague(organizationId, false);
      await copy(reader, [hers.id]).expect(403);
      await copy(await newPerson(), [hers.id]).expect(403);
      await copy(owner, [foreign]).expect(404);
      await copy(manager, [hers.id, plain.id, hers.id, foreign]).expect(201, {
        profiles: 2,
      });

      const copies = await prisma.profileData.findMany({
        where: { organizationId, project: 'Globex' },
        orderBy: { title: 'asc' },
      });
      const expected = {
        ...source,
        project: 'Globex',
        visibility: 'INTERNAL',
        employeeAccess: 'READ',
        isMain: false,
        createdById: manager.userId,
      };
      expect(copies).toEqual([
        expect.objectContaining(expected),
        // As a new profile, it starts with the look of the company
        expect.objectContaining({ ...expected, title: 'No look', look: LOOK }),
      ]);
      await expect(
        prisma.profileData.findUnique({ where: { id: hers.id } }),
      ).resolves.toEqual(hers);
    });

    it('are all made, or none without room for all', async () => {
      const owner = await newOwner();
      const { organizationId, userId } = owner;
      const limit = COMPANY_PLANS.COMPANY_25.profiles;
      const rows = await prisma.profileData.createManyAndReturn({
        data: Array.from({ length: limit - 2 }, () => ({
          title: 'CV',
          content: {},
          createdById: userId,
          organizationId,
        })),
        select: { id: true },
      });
      const ids = rows.map(({ id }) => id);
      const count = () =>
        prisma.profileData.count({ where: { organizationId } });

      const { body } = await copy(owner, ids.slice(0, 3)).expect(403);
      expect(body).toMatchObject({ metric: 'profiles', limit });
      expect(await count()).toBe(limit - 2);
      // Two managers at once do not pass the limit together
      const answers = await Promise.all([
        copy(owner, ids.slice(0, 2)),
        copy(await newColleague(organizationId, true), ids.slice(0, 2)),
      ]);
      expect(answers.map(({ status }) => status).sort()).toEqual([201, 403]);
      expect(await count()).toBe(limit);
    });
  });

  it('goes on with the uses its owner has counted', async () => {
    const person = await newPerson();
    const { userId } = person;
    const used = { metric: 'prints', periodStart: new Date(), days: 30 };
    await prisma.usageCounter.create({ data: { ...used, userId, value: 7 } });
    await person.send('post', COMPANY, NEW_COMPANY).expect(201);
    const { organization } = await prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: { organization: true },
    });
    const manager = await newColleague(organization!.id, true);
    const { limit } = COMPANY_PLANS.FREE.prints;
    const prints = async () => {
      const { body } = await manager.send('get', '/api/plan').expect(200);
      expect(body).toMatchObject({ company: true, plan: 'FREE' });
      return (body as { limits: { prints: { remaining: number } } }).limits
        .prints.remaining;
    };

    expect(await prints()).toBe(limit - 7);
    // What its employees took of it is counted apart
    const { id: employeeId } = await prisma.employee.create({
      data: { organizationId: organization!.id, fullName: 'Ada' },
    });
    const share = employeeCounter(employeeId);
    const others = [share, `${share}-of-another`];
    await prisma.usageCounter.createMany({
      data: others.map((id) => ({ ...used, userId: id, value: 1 })),
    });
    await app.get(Entitlements).reset(manager.userId);
    expect(await prints()).toBe(limit);
    expect(
      await prisma.usageCounter.findMany({ where: { userId: { in: others } } }),
    ).toMatchObject([{ userId: others[1] }]);
  });

  it('has the plan of the company, not the one its owner had alone', async () => {
    const owner = await newPerson();
    const { userId } = owner;
    const ai = { plan: 'AI' as const, endsAt: null };
    await setPlans(prisma, userId, [ai]);
    await owner.send('post', COMPANY, NEW_COMPANY).expect(201);
    const { organizationId } = await prisma.user.findUniqueOrThrow({
      where: { id: userId },
    });
    const manager = await newColleague(organizationId!, true);
    // An employee may have had a plan too, under an id of their own
    await setPlans(prisma, manager.userId, [ai]);
    const shown = async () => {
      const { body } = await manager.send('get', '/api/plan').expect(200);
      return body as PlanDto;
    };

    const { FREE, COMPANY_100 } = COMPANY_PLANS;
    expect(await shown()).toMatchObject({
      company: true,
      plan: 'FREE',
      limits: {
        employees: { limit: FREE.employees, used: 0 },
        aiActions: FREE.aiActions,
      },
    });

    const endsAt = new Date(Date.now() + 60_000);
    await setPlans(prisma, userId, [ai, { plan: 'COMPANY_100', endsAt }]);
    expect(await shown()).toMatchObject({
      plan: 'COMPANY_100',
      endsAt: endsAt.toISOString(),
      limits: {
        employees: { limit: COMPANY_100.employees },
        aiActions: COMPANY_100.aiActions,
      },
    });
  });

  it('keeps everything after the end of the plan, but adds nothing', async () => {
    const owner = await newOwner('COMPANY_100');
    const { organizationId, userId } = owner;
    const { employees } = COMPANY_PLANS.FREE;
    await prisma.employee.createMany({
      data: Array.from({ length: employees + 2 }, (_, index) => ({
        organizationId,
        fullName: `Person ${index}`,
      })),
    });
    const endsAt = new Date(Date.now() - 1);
    await setPlans(prisma, userId, [{ plan: 'COMPANY_100', endsAt }]);

    const { body } = await owner.send('get', EMPLOYEES).expect(200);
    const { items, limit } = body as EmployeeListDto;
    expect([items.length, limit]).toEqual([employees + 2, employees]);
    await owner.send('post', EMPLOYEES, { fullName: 'Ada' }).expect(403);
    await owner
      .send('patch', `${EMPLOYEES}/${items[0].id}`, { fullName: 'Ada' })
      .expect(200);
  });

  it('knows who belongs to a company, and whose it is', async () => {
    const owner = await newOwner();
    const colleague = await newColleague(owner.organizationId, true);
    const other = await newOwner();
    const person = await newPerson();

    const found = await companyMembershipsOf(
      prisma,
      [owner, colleague, other, person].map(({ userId }) => userId),
    );

    const ownerId = owner.userId;
    expect(Object.fromEntries(found)).toEqual({
      [ownerId]: { company: 'Acme', owner: true, ownerId },
      [colleague.userId]: { company: 'Acme', owner: false, ownerId },
      [other.userId]: { company: 'Acme', owner: true, ownerId: other.userId },
    });
  });

  it('answers more requests at once than it has connections', async () => {
    const owner = await newOwner();
    const { body } = await owner.addProfile().expect(201);
    const share = () =>
      owner.send('post', '/api/resume-links', {
        profileDataId: (body as { id: string }).id,
        templateId: 'classic',
      });

    const answers = await Promise.all(Array.from({ length: 12 }, share));

    expect(answers.map(({ status }) => status)).toEqual(Array(12).fill(201));
  });

  describe('employees', () => {
    type Person = Awaited<ReturnType<typeof newPerson>>;
    const add = async (person: Person, fullName: string) => {
      const { body } = await person
        .send('post', EMPLOYEES, { fullName })
        .expect(201);
      return (body as EmployeeDto).id;
    };
    const listOf = async (person: Person) =>
      (await person.send('get', EMPLOYEES).expect(200)).body as EmployeeListDto;

    it('are kept by the managers of the company', async () => {
      const owner = await newOwner();
      const manager = await newColleague(owner.organizationId, true);
      const id = await add(owner, ' Zoe ');
      await add(manager, 'ada 10');
      await add(manager, 'Ada 9');

      const { items, limit } = await listOf(manager);
      expect(items.map(({ fullName }) => fullName)).toEqual([
        'Ada 9',
        'ada 10',
        'Zoe',
      ]);
      expect(limit).toBe(COMPANY_PLANS.COMPANY_25.employees);

      const path = `${EMPLOYEES}/${id}`;
      const changed = { fullName: 'Zoe Doe', email: 'zoe@example.com' };
      const { body } = await manager.send('patch', path, changed).expect(200);
      expect(body).toMatchObject({ id, profiles: 0, ...changed });
      expect((await manager.send('get', path).expect(200)).body).toEqual(body);
      await owner.send('patch', path, { email: null }).expect(200);
      expect((await listOf(owner)).items.at(-1)).toMatchObject({
        fullName: 'Zoe Doe',
        email: null,
      });
    });

    describe('in pages', () => {
      const page = async (owner: Person, query: Record<string, string>) => {
        const path = `${EMPLOYEES}?${new URLSearchParams(query).toString()}`;
        const { body } = await owner.send('get', path).expect(200);
        const { items, nextCursor, total } = body as EmployeeListDto;
        return {
          total,
          names: items.map(({ fullName }) => fullName),
          nextCursor,
        };
      };

      it('give everybody once, namesakes too, in the order of names', async () => {
        const owner = await newOwner();
        const all = ['Ada 9', 'ada 10', 'Ann', 'Ann', 'Ann', 'Émile', 'Zoe'];
        for (const name of [...all].reverse()) await add(owner, name);

        const seen: string[] = [];
        let cursor: string | null = null;
        do {
          const next: Awaited<ReturnType<typeof page>> = await page(owner, {
            limit: '2',
            ...(cursor && { cursor }),
          });
          expect(next.names.length).toBeLessThanOrEqual(2);
          seen.push(...next.names);
          cursor = next.nextCursor;
        } while (cursor);
        expect(seen).toEqual(all);
        expect((await page(owner, { q: 'Zoe', limit: '1' })).total).toBe(7);
      });

      it('are all found at once by the search and the status, by managers only', async () => {
        const owner = await newOwner();
        for (const name of ['Zoe', 'Ann', 'Bob']) await add(owner, name);
        const other = await newOwner();
        await add(other, 'Ann of others');
        const all = async (query: string) => {
          const { body } = await owner
            .send('get', `${EMPLOYEES}/all?${query}`)
            .expect(200);
          return (body as EmployeeListDto).items.map(
            ({ fullName }) => fullName,
          );
        };

        expect(await all('')).toEqual(['Ann', 'Bob', 'Zoe']);
        expect(await all('q=o&status=none')).toEqual(['Bob', 'Zoe']);
        expect(await all('status=active')).toEqual([]);
        await (await newPerson()).send('get', `${EMPLOYEES}/all`).expect(403);
      });

      it.each([
        ['accents and case', 'jose', ['José Pérez']],
        ['words in any order', 'perez jos', ['José Pérez']],
        ['composed letters', 'йОж', ['Сергей Йожиков']],
        ['the email', 'zoe@acme', ['Zoe']],
        ['signs of a pattern', '%', []],
        ['nothing', ' ', ['José Pérez', 'Zoe', 'Сергей Йожиков']],
      ])('are searched by %s', async (_case, q, names) => {
        const owner = await newOwner();
        await add(owner, 'José Pérez');
        await add(owner, 'Сергей Йожиков');
        await owner
          .send('post', EMPLOYEES, { fullName: 'Zoe', email: 'zoe@acme.co' })
          .expect(201);
        expect((await page(owner, { q, limit: '10' })).names).toEqual(names);
      });

      it.each(['x', Buffer.from('["a"]').toString('base64url')])(
        'refuse the cursor %s',
        async (cursor) => {
          const owner = await newOwner();
          await owner.send('get', `${EMPLOYEES}?cursor=${cursor}`).expect(400);
        },
      );
    });

    describe('and their accounts', () => {
      /** One employee for each state of an account. */
      const withAccounts = async () => {
        const owner = await newOwner();
        const { organizationId: companyId } = owner;
        const account = async (name: string, stopped: boolean) => {
          const employeeId = await add(owner, name);
          const { userId } = await newColleague(companyId, false);
          const deactivatedAt = stopped ? new Date() : null;
          await prisma.user.update({
            where: { id: userId },
            data: { deactivatedAt },
          });
          await prisma.employee.update({
            where: { id: employeeId },
            data: { userId },
          });
          await prisma.account.create({
            data: {
              id: userId,
              name,
              email: `${userId}@acme.co`,
              companyId,
              employeeId,
              deactivatedAt,
            },
          });
          return { employeeId, email: `${userId}@acme.co` };
        };
        const invite = (employeeId: string, email: string, rest = {}) =>
          prisma.companyInvitation.create({
            data: {
              codeHash: `${run}-${++people}`,
              companyId,
              companyName: 'Acme',
              employeeId,
              name: 'x',
              email,
              limitsId: run,
              emailHash: 'x',
              expiresAt: new Date(Date.now() + 60_000),
              ...rest,
            },
          });
        const active = await account('Active', false);
        const back = await account('Back', true);
        await invite(back.employeeId, back.email);
        await invite(await add(owner, 'Invited'), 'invited@acme.co');
        const nobody = await add(owner, 'Nobody');
        await invite(nobody, 'old@acme.co', { expiresAt: new Date(0) });
        await invite(nobody, 'old@acme.co', { revokedAt: new Date() });
        const stopped = await account('Stopped', true);
        return { owner, active, back, stopped };
      };
      const shown = async (person: Person, query = '') => {
        const { body } = await person
          .send('get', `${EMPLOYEES}${query}`)
          .expect(200);
        return body as EmployeeListDto;
      };
      const byStatus = ({ statuses }: EmployeeListDto) =>
        Object.fromEntries(
          statuses.map(({ status, count }) => [status, count]),
        );

      it('are told to the owner', async () => {
        const { owner, active, back, stopped } = await withAccounts();
        const list = await shown(owner);
        expect(
          list.items.map((one) => [
            one.fullName,
            one.status,
            one.accountEmail,
            one.fixedEmail,
            one.invitedUntil !== null,
          ]),
        ).toEqual([
          ['Active', 'active', active.email, null, false],
          ['Back', 'invited', back.email, back.email, true],
          ['Invited', 'invited', 'invited@acme.co', null, true],
          ['Nobody', 'none', null, null, false],
          ['Stopped', 'stopped', stopped.email, stopped.email, false],
        ]);
        expect(byStatus(list)).toEqual({
          active: 1,
          invited: 2,
          none: 1,
          stopped: 1,
        });

        const invited = await shown(owner, '?status=invited&limit=1');
        expect([invited.total, byStatus(invited).invited]).toEqual([5, 2]);
        const rest = await shown(
          owner,
          `?status=invited&limit=1&cursor=${invited.nextCursor}`,
        );
        expect(rest.items.map(({ fullName }) => fullName)).toEqual(['Invited']);
        await owner.send('get', `${EMPLOYEES}?status=other`).expect(400);

        const { body } = await owner
          .send('post', `${EMPLOYEES}/alike`, {
            people: [{ email: 'INVITED@acme.co' }],
            ids: [],
          })
          .expect(200);
        expect((body as EmployeeListDto).items).toMatchObject([
          { fullName: 'Invited' },
        ]);
      });

      it('are told to another manager only as far as somebody has one', async () => {
        const { owner, stopped } = await withAccounts();
        const manager = await newColleague(owner.organizationId, true);
        const list = await shown(manager);
        expect(byStatus(list)).toEqual({ active: 3, noAccount: 2 });
        const one = await manager
          .send('get', `${EMPLOYEES}/${stopped.employeeId}`)
          .expect(200);
        const alike = await manager
          .send('post', `${EMPLOYEES}/alike`, {
            people: [{ email: 'invited@acme.co' }],
            ids: [stopped.employeeId],
          })
          .expect(200);
        expect((alike.body as EmployeeListDto).items).toHaveLength(1);
        for (const employee of [...list.items, one.body as EmployeeDto]) {
          expect(employee).toMatchObject({
            accountEmail: null,
            fixedEmail: null,
            invitedUntil: null,
          });
        }
        expect((await shown(manager, '?status=stopped')).items).toEqual([]);
      });
    });

    describe('compared with a list', () => {
      const compare = (person: Person, people: object[], ids: string[] = []) =>
        person.send('post', `${EMPLOYEES}/alike`, { people, ids });

      it('are found by the email, by the name in any alphabet and by the id', async () => {
        const owner = await newOwner();
        await add(owner, 'Юрий Соловьёв');
        await owner
          .send('post', EMPLOYEES, { fullName: 'Ada', email: 'ada@acme.co' })
          .expect(201);
        const zoe = await add(owner, 'Zoe Doe');
        await add(owner, 'Bob Stone');
        const strange = await add(await newOwner(), 'Bob Stone');

        const { body } = await compare(
          owner,
          [{ name: 'Yuri Solovyev' }, { email: 'ADA@acme.co' }, {}],
          [zoe, strange],
        ).expect(200);
        const { items, total } = body as EmployeeListDto;
        expect(items.map(({ fullName }) => fullName)).toEqual([
          'Ada',
          'Zoe Doe',
          'Юрий Соловьёв',
        ]);
        expect(total).toBe(4);
      });

      it('are told to managers of the company only', async () => {
        const owner = await newOwner();
        const colleague = await newColleague(owner.organizationId, false);
        for (const person of [colleague, await newPerson()]) {
          await compare(person, [{ name: 'Ada' }]).expect(403);
        }
      });
    });

    it.each([
      ['no name', {}],
      ['a blank name', { fullName: ' ' }],
      ['a wrong email', { fullName: 'Ada', email: 'ada' }],
    ])('are not added with %s', async (_case, body) => {
      const owner = await newOwner();
      await owner.send('post', EMPLOYEES, body).expect(400);
    });

    it('keep their name when a change gives null', async () => {
      const owner = await newOwner();
      const path = `${EMPLOYEES}/${await add(owner, 'Ada')}`;
      await owner.send('patch', path, { fullName: null }).expect(400);
    });

    it('are out of reach for everybody else', async () => {
      const owner = await newOwner();
      const path = `${EMPLOYEES}/${await add(owner, 'Ada')}`;
      const colleague = await newColleague(owner.organizationId, false);
      const mine = { fullName: 'Mine' };

      for (const person of [colleague, await newPerson()]) {
        await person.send('get', EMPLOYEES).expect(403);
        await person.send('get', path).expect(403);
        await person.send('post', EMPLOYEES, mine).expect(403);
        await person.send('patch', path, mine).expect(403);
        await person.send('delete', path).expect(403);
      }
      const other = await newOwner();
      await other.send('get', path).expect(404);
      expect((await listOf(other)).items).toEqual([]);
      await other.send('patch', path, mine).expect(404);
      await other.send('delete', path).expect(404);

      process.env.COMPANIES_ENABLED = 'false';
      await owner.send('get', EMPLOYEES).expect(404);
    });

    it('are no more than the company may have', async () => {
      const owner = await newOwner();
      const { organizationId } = owner;
      const { employees } = COMPANY_PLANS.COMPANY_25;
      await prisma.employee.createMany({
        data: Array.from({ length: employees - 1 }, (_, index) => ({
          organizationId,
          fullName: `Person ${index}`,
        })),
      });

      const answers = await Promise.all(
        ['A', 'B', 'C'].map((fullName) =>
          owner.send('post', EMPLOYEES, { fullName }),
        ),
      );

      const refused = answers.filter(({ status }) => status === 403);
      expect(refused).toHaveLength(2);
      expect(refused[0].body).toMatchObject({
        code: 'LIMIT_REACHED',
        metric: 'employees',
        limit: employees,
      });
    });

    describe('added as a list', () => {
      const LIST = `${EMPLOYEES}/batch`;
      const namesOf = async (owner: Awaited<ReturnType<typeof newOwner>>) => {
        const { body } = await owner.send('get', EMPLOYEES).expect(200);
        return (body as EmployeeListDto).items.map(({ fullName }) => fullName);
      };

      it('leave out known emails, also when the list is sent again', async () => {
        const owner = await newOwner();
        await owner
          .send('post', EMPLOYEES, { fullName: 'Ada', email: 'Ada@acme.co' })
          .expect(201);
        const employees = [
          { fullName: 'Ada Lovelace', email: 'ada@acme.co' },
          { fullName: ' Bob ', email: 'bob@acme.co' },
          { fullName: 'Bob again', email: 'BOB@acme.co' },
        ];

        const first = await owner.send('post', LIST, { employees }).expect(200);
        const again = await owner.send('post', LIST, { employees }).expect(200);

        expect(first.body).toEqual({ added: 1 });
        expect(again.body).toEqual({ added: 0 });
        expect(await namesOf(owner)).toEqual(['Ada', 'Bob']);
      });

      it('add nobody when they do not all fit into the plan', async () => {
        const owner = await newOwner();
        const { employees: limit } = COMPANY_PLANS.COMPANY_25;
        const people = (count: number) => ({
          employees: Array.from({ length: count }, (_, i) => ({
            fullName: `Person ${i}`,
          })),
        });

        const refused = await owner
          .send('post', LIST, people(limit + 1))
          .expect(403);
        expect(refused.body).toMatchObject({ metric: 'employees', limit });
        expect(await namesOf(owner)).toEqual([]);

        // Two managers at once, with room for one list
        const answers = await Promise.all([
          owner.send('post', LIST, people(limit)),
          owner.send('post', LIST, people(limit)),
        ]);
        expect(answers.map(({ status }) => status).sort()).toEqual([200, 403]);
        expect(await namesOf(owner)).toHaveLength(limit);
      });

      it.each([
        ['nobody', []],
        ['a person without a name', [{ fullName: ' ' }]],
        ['a wrong email', [{ fullName: 'Ada' }, { fullName: 'B', email: 'b' }]],
      ])('refuse %s', async (_what, employees) => {
        const owner = await newOwner();
        await owner.send('post', LIST, { employees }).expect(400);
        expect(await namesOf(owner)).toEqual([]);
      });

      it('are not for who manages no company', async () => {
        const { organizationId } = await newOwner();
        const reader = await newColleague(organizationId, false);
        const list = { employees: [{ fullName: 'Ada' }] };
        await reader.send('post', LIST, list).expect(403);
        await (await newPerson()).send('post', LIST, list).expect(403);
      });
    });

    describe('made from profiles without one', () => {
      const FROM = `${EMPLOYEES}/from-profiles`;
      const newProfile = async (
        owner: Person,
        basics: object = {},
        data: object = {},
      ) => {
        const { body } = await owner
          .send('post', PROFILES, { title: 'CV', content: { basics }, ...data })
          .expect(201);
        return (body as { id: string }).id;
      };
      const profileOf = (id: string) =>
        prisma.profileData.findUniqueOrThrow({
          where: { id },
          select: { employeeId: true, visibility: true, updatedAt: true },
        });
      const countOf = (organizationId: string) =>
        prisma.employee.count({ where: { organizationId } });

      it('are suggested by the names of the resumes that have none', async () => {
        const owner = await newOwner();
        const known = await add(owner, 'Bob');
        const ofBob = await newProfile(
          owner,
          { name: 'Bob' },
          { employeeId: known },
        );
        await newProfile(owner, { name: 'Not asked about' });
        const id = await newProfile(owner, { name: 'Ada', email: 'a@b.co' });
        const stranger = await newOwner();

        const profileIds = [ofBob, id];

        const { body } = await owner
          .send('post', `${EMPLOYEES}/missing`, { profileIds })
          .expect(200);
        const others = await stranger
          .send('post', `${EMPLOYEES}/missing`, { profileIds })
          .expect(200);

        expect(body).toEqual([
          { id, title: 'CV', name: 'Ada', email: 'a@b.co' },
        ]);
        expect(others.body).toEqual([]);
      });

      it('get all profiles of a person, which stay hidden from them', async () => {
        const owner = await newOwner();
        const known = await add(owner, 'Bob');
        const [first, second, third] = [
          await newProfile(owner),
          await newProfile(owner),
          await newProfile(owner),
        ];

        const { updatedAt: before } = await profileOf(third);

        const { body } = await owner
          .send('post', FROM, {
            people: [
              { profileIds: [first, second], newEmployee: { fullName: 'Ada' } },
              { profileIds: [third], employeeId: known },
            ],
          })
          .expect(200);

        expect(body).toMatchObject({ added: 1 });
        expect((body as { profiles: object[] }).profiles).toContainEqual({
          id: third,
          employeeId: known,
          before: before.toISOString(),
        });
        const ada = await profileOf(first);
        expect(ada.employeeId).not.toBeNull();
        expect(ada.visibility).toBe('INTERNAL');
        expect(ada.updatedAt.toISOString()).toBe(
          (body as { updatedAt: string }).updatedAt,
        );
        expect(await profileOf(second)).toEqual(ada);
        expect((await profileOf(third)).employeeId).toBe(known);
      });

      it('leave a profile to whom another manager has given it', async () => {
        const owner = await newOwner();
        const known = await add(owner, 'Bob');
        const taken = await newProfile(owner, {}, { employeeId: known });
        const people = [
          { profileIds: [taken], newEmployee: { fullName: 'Ada' } },
        ];

        await owner.send('post', FROM, { people }).expect(404);

        expect((await profileOf(taken)).employeeId).toBe(known);
        expect(await countOf(owner.organizationId)).toBe(1);
      });

      it('are not added twice with one email', async () => {
        const owner = await newOwner();
        const { body } = await owner
          .send('post', EMPLOYEES, { fullName: 'Ada', email: 'Ada@acme.co' })
          .expect(201);
        const id = await newProfile(owner);
        const newEmployee = { fullName: 'Ada L', email: 'ada@acme.co' };

        await owner
          .send('post', FROM, { people: [{ profileIds: [id], newEmployee }] })
          .expect(200);

        expect((await profileOf(id)).employeeId).toBe((body as EmployeeDto).id);
        expect(await countOf(owner.organizationId)).toBe(1);
      });

      it('are all refused when they do not fit into the plan', async () => {
        const owner = await newOwner();
        const { employees: limit } = COMPANY_PLANS.COMPANY_25;
        await prisma.employee.createMany({
          data: Array.from({ length: limit - 1 }, (_, i) => ({
            fullName: `Person ${i}`,
            organizationId: owner.organizationId,
          })),
        });
        const ids = [await newProfile(owner), await newProfile(owner)];
        const people = ids.map((id) => ({
          profileIds: [id],
          newEmployee: { fullName: id },
        }));

        const { body } = await owner.send('post', FROM, { people }).expect(403);

        expect(body).toMatchObject({ metric: 'employees', limit });
        expect((await profileOf(ids[0])).employeeId).toBeNull();
        expect(await countOf(owner.organizationId)).toBe(limit - 1);
      });

      it('are not for the profiles and employees of another company', async () => {
        const [owner, stranger] = [await newOwner(), await newOwner()];
        const colleague = await newColleague(owner.organizationId, false);
        const foreign = await newProfile(stranger);
        const own = await newProfile(owner);
        const employeeId = await add(stranger, 'Eve');
        const newEmployee = { fullName: 'Ada' };
        const send = (person: Person, one: object) =>
          person.send('post', FROM, { people: [one] });

        await send(owner, { profileIds: [foreign], newEmployee }).expect(404);
        await send(owner, { profileIds: [own], employeeId }).expect(400);
        await send(owner, { profileIds: [own] }).expect(400);
        await send(colleague, { profileIds: [own], newEmployee }).expect(403);

        expect((await profileOf(foreign)).employeeId).toBeNull();
        expect((await profileOf(own)).employeeId).toBeNull();
      });
    });

    it('have profiles, which are found by them and go with them', async () => {
      const owner = await newOwner();
      const ada = await add(owner, 'Ada Lovelace');
      const zoe = await add(owner, 'Zoe');
      const created = await owner
        .send('post', PROFILES, { title: 'A', content: {}, employeeId: ada })
        .expect(201);
      const path = `${PROFILES}/${(created.body as { id: string }).id}`;
      await owner.send('post', `${path}/duplicate`).expect(201);
      await owner.addProfile('Nobody').expect(201);
      const shown = async (query: object) => {
        const search = new URLSearchParams(query as Record<string, string>);
        const { body } = await owner
          .send('get', `${PROFILES}?${search.toString()}`)
          .expect(200);
        return (
          body as { items: { title: string; employee: object | null }[] }
        ).items.map(({ title, employee }) => [title, employee]);
      };
      const adaShown = { id: ada, fullName: 'Ada Lovelace' };
      const ofAda = [
        ['A (copy)', adaShown],
        ['A', adaShown],
      ];
      expect(await shown({})).toEqual([['Nobody', null], ...ofAda]);
      expect(await shown({ employeeId: ada })).toEqual(ofAda);
      expect(await shown({ q: 'lovel' })).toEqual(ofAda);

      const { body: given } = await owner
        .send('patch', path, { employeeId: zoe })
        .expect(200);
      expect(given).toMatchObject({ employee: { id: zoe, fullName: 'Zoe' } });
      const byEmployee = { group: 'employee', sort: 'title_asc' };
      const grouped = await shown(byEmployee);
      expect(grouped.map(([title]) => title)).toEqual([
        'A (copy)',
        'A',
        'Nobody',
      ]);
      const pages: unknown[] = [];
      let cursor: string | undefined;
      do {
        const search = new URLSearchParams({
          ...byEmployee,
          limit: '1',
          ...(cursor && { cursor }),
        });
        const { body } = await owner
          .send('get', `${PROFILES}?${search.toString()}`)
          .expect(200);
        const page = body as {
          items: { title: string }[];
          nextCursor: string | null;
        };
        pages.push(...page.items.map(({ title }) => title));
        cursor = page.nextCursor ?? undefined;
      } while (cursor && pages.length < 10);
      expect(pages).toEqual(grouped.map(([title]) => title));
      expect(await shown({ employeeId: zoe })).toHaveLength(1);
      await owner.send('patch', path, { employeeId: null }).expect(200);
      expect(await shown({ employeeId: zoe })).toEqual([]);
      expect((await listOf(owner)).items).toMatchObject([
        { id: ada, profiles: 1 },
        { id: zoe, profiles: 0 },
      ]);

      await owner.send('delete', `${EMPLOYEES}/${ada}`).expect(204);
      expect((await owner.titles()).sort()).toEqual(['A', 'Nobody']);
    });

    describe('while the owner deletes the account', () => {
      /**
       * Starts the requests one after another behind a lock, each once the one
       * before it waits, then lets them all go on.
       */
      const behind = async <T extends unknown[]>(
        lock: (tx: Prisma.TransactionClient) => Promise<unknown>,
        ...starts: { [K in keyof T]: () => PromiseLike<T[K]> }
      ) => {
        const started: Promise<unknown>[] = [];
        await prisma.$transaction(
          async (tx) => {
            await lock(tx);
            for (const start of starts) {
              started.push(Promise.resolve(start()));
              await untilWaiting(prisma, started.length);
            }
          },
          { timeout: 10_000 },
        );
        return (await Promise.all(started)) as T;
      };

      const newTeam = async () => {
        const owner = await newOwner();
        const manager = await newColleague(owner.organizationId, true);
        const employeeId = await add(owner, 'Ada');
        const { body } = await owner
          .send('post', PROFILES, { title: 'CV', content: {}, employeeId })
          .expect(201);
        const profileId = (body as { id: string }).id;
        return { owner, manager, employeeId, profileId };
      };

      it('are not added any more', async () => {
        const { owner, manager } = await newTeam();
        const [, { status }] = await behind<[void, request.Response]>(
          (tx) => lockCompany(tx, owner.organizationId),
          () => deleteUserData(app, owner.userId),
          () => manager.send('post', EMPLOYEES, { fullName: 'Zoe' }),
        );
        // The account of the manager goes with the company
        expect(status).toBe(401);
      });

      it('are not chosen for a profile any more', async () => {
        const { owner, manager, employeeId, profileId } = await newTeam();
        const [, { status }] = await behind<[void, request.Response]>(
          (tx) =>
            tx.$queryRaw`SELECT id FROM "ProfileData" WHERE id = ${profileId} FOR UPDATE`,
          () => deleteUserData(app, owner.userId),
          () =>
            manager.send('patch', `${PROFILES}/${profileId}`, { employeeId }),
        );
        expect(status).toBe(400);
      });

      it('may be deleted with a link of the owner', async () => {
        const { owner, manager, employeeId, profileId } = await newTeam();
        await prisma.resumeLink.create({
          data: {
            profileDataId: profileId,
            createdById: owner.userId,
            code: `${run}-link`,
            access: 'ANYONE',
            templateId: 'classic',
          },
        });
        const [{ status }] = await behind<[request.Response, void]>(
          (tx) => lockCompany(tx, owner.organizationId),
          () => manager.send('delete', `${EMPLOYEES}/${employeeId}`),
          () => deleteUserData(app, owner.userId),
        );
        expect(status).toBe(204);
      });
    });

    it('belong only to profiles of their company', async () => {
      const owner = await newOwner();
      const employeeId = await add(owner, 'Ada');

      for (const person of [await newOwner(), await newPerson()]) {
        const data = { title: 'CV', content: {} };
        const { body } = await person.send('post', PROFILES, data).expect(201);
        const path = `${PROFILES}/${(body as { id: string }).id}`;
        await person.send('patch', path, { employeeId }).expect(400);
        await person
          .send('post', PROFILES, { ...data, employeeId })
          .expect(400);
      }
    });
  });

  describe('links to its profiles', () => {
    const LINKS = '/api/resume-links';
    type Link = { id: string; mine: boolean; opens: boolean };
    const newLink = async () => {
      const owner = await newOwner();
      const manager = await newColleague(owner.organizationId, true);
      const profile = await owner.addProfile().expect(201);
      const profileDataId = (profile.body as { id: string }).id;
      const { body } = await manager
        .send('post', LINKS, { profileDataId, templateId: 'classic' })
        .expect(201);
      return { owner, manager, id: (body as Link).id };
    };
    type Person = Awaited<ReturnType<typeof newPerson>>;
    const linksOf = async (person: Person) =>
      ((await person.send('get', LINKS).expect(200)).body as { items: Link[] })
        .items;

    it('are seen, changed and closed by every manager', async () => {
      const { owner, manager, id } = await newLink();
      expect(await linksOf(manager)).toMatchObject([
        { id, mine: true, opens: true },
      ]);
      expect(await linksOf(owner)).toMatchObject([
        { id, mine: false, opens: true },
      ]);

      const path = `${LINKS}/${id}`;
      const anonymous = { anonymous: true };
      await owner.send('patch', path, anonymous).expect(200);
      await users.setSharingBlocked(manager.userId, true);
      expect(await linksOf(owner)).toMatchObject([
        { ...anonymous, opens: false },
      ]);
      // Else they would go on sharing by a link of somebody else
      await users.setSharingBlocked(owner.userId, true);
      const { body } = await owner
        .send('patch', path, { hidden: [] })
        .expect(403);
      expect(body).toMatchObject({ code: 'SHARING_BLOCKED' });
      await owner.send('delete', path).expect(204);
      expect(await linksOf(manager)).toEqual([]);
    });

    it('are named after the company, whichever manager names them', async () => {
      const { owner, manager, id } = await newLink();
      const handleOf = async (person: Person) =>
        (
          (await person.send('get', LINKS).expect(200)).body as {
            handleName: string | null;
          }
        ).handleName;
      const handle = await handleOf(owner);
      expect(handle).toMatch(
        new RegExp(`^${NEW_COMPANY.name.trim().toLowerCase()}(-\\d+)?$`),
      );
      expect(await handleOf(manager)).toBe(handle);
      const { body } = await owner
        .send('patch', `${LINKS}/${id}`, { name: 'Ivan Petrov' })
        .expect(200);
      expect(body).toMatchObject({ handleName: handle, name: 'ivan-petrov' });

      const employee = await newColleague(owner.organizationId, false);
      expect(await handleOf(employee)).toBeNull();
    });

    it('keep an address from before the company while the name is the same', async () => {
      const person = await newPerson();
      const profile = await person.addProfile().expect(201);
      const profileDataId = (profile.body as { id: string }).id;
      const link = await person
        .send('post', LINKS, { profileDataId, templateId: 'classic' })
        .expect(201);
      const name = async (typed: string) =>
        (
          await person
            .send('patch', `${LINKS}/${(link.body as Link).id}`, {
              name: typed,
            })
            .expect(200)
        ).body as { handleName: string };
      const { handleName } = await name('cv');
      await setPlans(prisma, person.userId, [
        { plan: 'COMPANY_25', endsAt: null },
      ]);
      await person.send('post', COMPANY, NEW_COMPANY).expect(201);

      expect((await name('CV')).handleName).toBe(handleName);
      expect((await name('other')).handleName).not.toBe(handleName);
    });

    it('name the employee whose resume they show', async () => {
      const { owner, id } = await newLink();
      expect(await linksOf(owner)).toMatchObject([{ id, employeeName: null }]);
      const employee = await owner
        .send('post', EMPLOYEES, { fullName: 'Ada Lovelace' })
        .expect(201);
      const profile = await owner
        .send('post', PROFILES, {
          title: 'Hers',
          content: {},
          employeeId: (employee.body as { id: string }).id,
        })
        .expect(201);

      const { body } = await owner
        .send('post', LINKS, {
          profileDataId: (profile.body as { id: string }).id,
          templateId: 'classic',
        })
        .expect(201);

      expect(body).toMatchObject({
        profileDataTitle: 'Hers',
        employeeName: 'Ada Lovelace',
      });
    });

    it('hide what each of two managers hides at once', async () => {
      const { owner, manager, id } = await newLink();
      const path = `${LINKS}/${id}`;
      await owner.send('patch', path, { hidden: ['phone'] }).expect(200);

      await Promise.all([
        owner.send('patch', path, { hide: ['email'] }).expect(200),
        manager.send('patch', path, { hide: ['photo'] }).expect(200),
        manager.send('patch', path, { show: ['phone'] }).expect(200),
      ]);

      const [{ hidden }] = (await linksOf(owner)) as unknown as {
        hidden: string[];
      }[];
      expect(hidden.sort()).toEqual(['email', 'photo']);
    });

    it('are found by words of the title and the name, page by page', async () => {
      const owner = await newOwner();
      const add = async (title: string, fullName?: string) => {
        const employeeId =
          fullName &&
          (
            (await owner.send('post', EMPLOYEES, { fullName }).expect(201))
              .body as { id: string }
          ).id;
        const { body } = await owner
          .send('post', PROFILES, { title, content: {}, employeeId })
          .expect(201);
        const profileDataId = (body as { id: string }).id;
        await owner
          .send('post', LINKS, { profileDataId, templateId: 'classic' })
          .expect(201);
        return profileDataId;
      };
      const adas = await add('Backend 100%', 'Ada Lovelace');
      const alans = await add('Backend', 'Alan Turing');
      const nobodys = await add('Frontend');
      const ask = async (query: Record<string, string>) =>
        (
          await owner
            .send('get', `${LINKS}?${new URLSearchParams(query).toString()}`)
            .expect(200)
        ).body as {
          items: { profileDataId: string }[];
          nextCursor: string | null;
        };
      const found = async (query: Record<string, string>) =>
        (await ask(query)).items.map(({ profileDataId }) => profileDataId);

      expect(await found({})).toEqual([nobodys, alans, adas]);
      expect(await found({ q: ' love  BACK ' })).toEqual([adas]);
      expect(await found({ q: 'backend' })).toEqual([alans, adas]);
      expect(await found({ q: '%' })).toEqual([adas]);
      expect(await found({ q: 'ada front' })).toEqual([]);
      expect(await found({ profileDataId: alans })).toEqual([alans]);
      expect(await found({ profileDataId: alans, q: 'ada' })).toEqual([]);

      const first = await ask({ q: 'backend', limit: '1' });
      expect(first.items).toMatchObject([{ profileDataId: alans }]);
      const cursor = first.nextCursor ?? '';
      expect(await found({ q: 'backend', limit: '1', cursor })).toEqual([adas]);
    });

    it('tell what readers would see of a change', async () => {
      const { owner, manager } = await newLink();
      const add = async (...follows: boolean[]) => {
        const { body } = await owner.addProfile().expect(201);
        const profileDataId = (body as { id: string }).id;
        for (const followsProfile of follows) {
          await manager
            .send('post', LINKS, {
              profileDataId,
              templateId: 'classic',
              followsProfile,
            })
            .expect(201);
        }
        return profileDataId;
      };
      const none = await add();
      const own = await add(false);
      const both = await add(false, true);
      const ask = async (person: Person) => {
        const profileIds = [none, own, both];
        const { body } = await person
          .send('post', `${LINKS}/of-profiles`, { profileIds })
          .expect(200);
        const { profiles } = body as {
          profiles: { profileDataId: string; opens: boolean }[];
        };
        return new Map(profiles.map((one) => [one.profileDataId, one]));
      };
      const answer = (profileDataId: string, opens: boolean, look: boolean) =>
        [profileDataId, { profileDataId, opens, showsLook: look }] as const;

      expect(await ask(owner)).toEqual(
        new Map([answer(own, true, false), answer(both, true, true)]),
      );
      await users.setSharingBlocked(manager.userId, true);
      expect(await ask(owner)).toEqual(
        new Map([answer(own, false, false), answer(both, false, false)]),
      );
      expect(await ask(await newOwner())).toEqual(new Map());
    });

    it('mark their profiles in the list of managers, not of the employee', async () => {
      const { owner, manager } = await newLink();
      const ada = await newColleague(owner.organizationId, false);
      const { id: employeeId } = await prisma.employee.create({
        data: {
          fullName: 'Ada Lovelace',
          organizationId: owner.organizationId,
          userId: ada.userId,
        },
      });
      const { body } = await owner
        .send('post', PROFILES, { title: 'Hers', content: {}, employeeId })
        .expect(201);
      const profileDataId = (body as { id: string }).id;
      await prisma.profileData.update({
        where: { id: profileDataId },
        data: { visibility: 'SHARED_WITH_EMPLOYEE' },
      });
      const mark = async (person: Person) => {
        const answer = await person.send('get', PROFILES).expect(200);
        const { items } = answer.body as {
          items: { id: string; isShared: boolean }[];
        };
        return items.find(({ id }) => id === profileDataId)?.isShared;
      };

      expect(await mark(owner)).toBe(false);
      await manager
        .send('post', LINKS, { profileDataId, templateId: 'classic' })
        .expect(201);
      expect(await mark(owner)).toBe(true);
      expect(await mark(ada)).toBe(false);
    });

    it('are out of reach for everybody else, also who made them', async () => {
      const { owner, manager, id } = await newLink();
      const { userId } = manager;
      await prisma.organizationManager.delete({ where: { userId } });
      const colleague = await newColleague(owner.organizationId, false);

      const strangers = [manager, colleague, await newOwner()];
      for (const person of [...strangers, await newPerson()]) {
        expect(await linksOf(person)).toEqual([]);
        const path = `${LINKS}/${id}`;
        await person.send('patch', path, { hidden: [] }).expect(404);
        await person.send('patch', path, { anonymous: true }).expect(404);
        await person.send('delete', path).expect(404);
      }
      expect(await linksOf(owner)).toHaveLength(1);
    });
  });

  describe('accounts of employees', () => {
    /** What `src/auth` does in a transaction with the account itself. */
    const open = (account: EmployeeAccount) =>
      prisma.$transaction((tx) => openEmployeeAccount(tx, account));
    const stop = (account: EmployeeAccount) =>
      prisma.$transaction((tx) => stopEmployeeAccount(tx, account));
    /** A person with a token, whom the api has not heard of yet. */
    const newAccount = async () => {
      const person = await newPerson();
      await prisma.user.delete({ where: { id: person.userId } });
      return person;
    };
    const newEmployee = async (organizationId: string) =>
      (
        await prisma.employee.create({
          data: { organizationId, fullName: 'A' },
        })
      ).id;
    const newTeam = async () => {
      const owner = await newOwner();
      const { organizationId } = owner;
      const employeeId = await newEmployee(organizationId);
      const ada = await newAccount();
      const claims = { userId: ada.userId, organizationId, employeeId };
      expect(await open(claims)).toBe(true);
      return { owner, organizationId, employeeId, ada, claims };
    };

    it('belong to the company from the start', async () => {
      const { ada, organizationId, claims } = await newTeam();
      expect(await open(claims)).toBe(true);

      expect((await ada.company()).company).toEqual({
        id: organizationId,
        name: 'Acme',
      });
      await ada.addProfile().expect(403);
      await ada.send('post', COMPANY, NEW_COMPANY).expect(409);
    });

    it('are for one employee of the company who has none', async () => {
      const { organizationId, employeeId } = await newTeam();
      const { userId } = await newAccount();
      const mine = { userId, organizationId, employeeId };

      expect(await open(mine)).toBe(false);
      const elsewhere = await newEmployee((await newOwner()).organizationId);
      expect(await open({ ...mine, employeeId: elsewhere })).toBe(false);
      expect(await prisma.user.count({ where: { id: userId } })).toBe(0);
    });

    it('see and change nothing once stopped, until opened again', async () => {
      const { ada, organizationId, claims } = await newTeam();
      const { userId } = ada;
      await prisma.organizationManager.create({
        data: { userId, organizationId, role: 'MANAGER' },
      });
      await ada.addProfile('Kept').expect(201);

      await stop(claims);
      await stop(claims);
      expect(await ada.titles()).toEqual([]);
      await ada.addProfile().expect(401);

      expect(await open(claims)).toBe(true);
      // The permission does not come back by itself
      expect(await ada.titles()).toEqual([]);
      await ada.addProfile().expect(403);
    });

    it('are named only to the owner who invites', async () => {
      const { owner, ada, employeeId } = await newTeam();
      const ask = (userId: string) =>
        invitedEmployee(prisma, userId, employeeId);

      expect(await ask(owner.userId)).toEqual({
        organizationId: owner.organizationId,
        companyName: 'Acme',
        fullName: 'A',
      });
      await owner.send('put', `${EMPLOYEES}/${employeeId}/manager`).expect(204);
      expect(await ask(ada.userId)).toBeUndefined();
      expect(await ask((await newOwner()).userId)).toBeUndefined();
    });

    it('read only what is shared with them', async () => {
      const { owner, ada, employeeId, organizationId, claims } =
        await newTeam();
      const add = async (title: string, data: object) =>
        (
          (
            await owner
              .send('post', PROFILES, { title, content: {}, ...data })
              .expect(201)
          ).body as { id: string }
        ).id;
      const shared = { visibility: 'SHARED_WITH_EMPLOYEE' };
      const others = await newEmployee(organizationId);
      const hers = await add('Hers', { employeeId, ...shared });
      const hidden = [
        await add('Internal', { employeeId }),
        await add('Of a colleague', { employeeId: others, ...shared }),
        await add('Of nobody', shared),
      ];

      expect(await ada.titles()).toEqual(['Hers']);
      const path = `${PROFILES}/${hers}`;
      await ada.send('get', path).expect(200);
      for (const id of hidden) {
        await ada.send('get', `${PROFILES}/${id}`).expect(404);
        await ada.send('patch', `${PROFILES}/${id}`, {}).expect(404);
      }
      await ada.send('patch', path, { title: 'Mine' }).expect(403);
      await ada
        .send('patch', path, { employeeId, visibility: 'INTERNAL' })
        .expect(400);
      await ada.send('delete', path).expect(403);
      await ada.send('post', `${path}/duplicate`, {}).expect(403);
      await ada
        .send('post', '/api/resume-links', {
          profileDataId: hers,
          templateId: 'classic',
        })
        .expect(400);

      await stop(claims);
      expect(await ada.titles()).toEqual([]);
      await ada.send('get', path).expect(404);
    });

    it('get many profiles at once, each only their own', async () => {
      const { owner, ada, employeeId, organizationId } = await newTeam();
      const add = async (title: string, employee?: string) =>
        (
          (
            await owner
              .send('post', PROFILES, {
                title,
                content: {},
                employeeId: employee,
              })
              .expect(201)
          ).body as { id: string }
        ).id;
      const colleague = await newEmployee(organizationId);
      const passedOn = await add("Chosen as a colleague's", employeeId);
      const profiles = [
        { id: await add('Hers', employeeId), employeeId },
        { id: await add('Of a colleague', colleague), employeeId: colleague },
        { id: await add('Of nobody'), employeeId },
        // Given to Ada after the manager had chosen it
        { id: passedOn, employeeId: colleague },
      ];
      const share = (person: typeof ada, visibility: string) =>
        person.send('post', `${PROFILES}/sharing`, {
          profiles,
          visibility,
          employeeAccess: 'READ',
        });
      const told = async () => {
        const { body } = await ada.send('get', '/api/notifications');
        return (body as { items: { type: string }[] }).items.length;
      };

      await share(ada, 'SHARED_WITH_EMPLOYEE').expect(403);
      await share(await newOwner(), 'SHARED_WITH_EMPLOYEE').expect(404);
      await share(owner, 'SHARED_WITH_EMPLOYEE').expect(200, { profiles: 2 });
      expect(await ada.titles()).toEqual(['Hers']);
      expect(await told()).toBe(1);
      await expect(
        prisma.profileData.count({
          where: {
            id: { in: [profiles[2].id, passedOn] },
            visibility: 'INTERNAL',
          },
        }),
      ).resolves.toBe(2);

      await share(owner, 'INTERNAL').expect(200, { profiles: 2 });
      expect(await ada.titles()).toEqual([]);
    });

    it('do not learn which profiles are main ones', async () => {
      const { owner, ada, employeeId } = await newTeam();
      const { body } = await owner
        .send('post', PROFILES, {
          title: 'Hers',
          content: {},
          employeeId,
          visibility: 'SHARED_WITH_EMPLOYEE',
        })
        .expect(201);
      const { id, updatedAt } = body as { id: string; updatedAt: string };
      const mark = (person: typeof ada, isMain = true) =>
        person.send('put', `${PROFILES}/${id}/main`, { isMain });
      const seen = async (person: typeof ada) => {
        const one = await person.send('get', `${PROFILES}/${id}`).expect(200);
        const all = await person.send('get', PROFILES).expect(200);
        type Seen = { isMain: boolean; updatedAt: string };
        const [listed] = (all.body as { items: Seen[] }).items;
        const { isMain, updatedAt } = one.body as Seen;
        return [isMain, listed.isMain, updatedAt];
      };

      await mark(ada).expect(403);
      await mark(await newPerson()).expect(403);
      await mark(await newOwner()).expect(404);
      await mark(owner).expect(204);
      // An open editor may still save over the version it has
      expect(await seen(owner)).toEqual([true, true, updatedAt]);
      expect(await seen(ada)).toEqual([false, false, updatedAt]);
      const copy = await owner
        .send('post', `${PROFILES}/${id}/duplicate`, {})
        .expect(201);
      expect(copy.body).toMatchObject({ isMain: false });
      await mark(owner, false).expect(204);
      expect(await seen(owner)).toEqual([false, false, updatedAt]);
    });

    it('are offered only profiles they may tailor when they choose one', async () => {
      const { owner, ada, employeeId, organizationId, claims } =
        await newTeam();
      const add = (title: string, data: object) =>
        prisma.profileData.create({
          data: {
            title,
            content: {},
            createdById: owner.userId,
            organizationId,
            employeeId,
            ...data,
          },
        });
      const shared = { visibility: 'SHARED_WITH_EMPLOYEE' as const };
      const editable = { ...shared, employeeAccess: 'EDIT' as const };
      await add('To change', editable);
      await add('To read', shared);
      await add('Internal', { employeeAccess: 'EDIT' });
      await add('Of a colleague', {
        ...editable,
        employeeId: await newEmployee(organizationId),
      });
      const offered = async (person: typeof ada) => {
        const path = `${PROFILES}?tailorable=true&sort=title_asc`;
        const { body } = await person.send('get', path).expect(200);
        return (body as { items: { title: string }[] }).items.map(
          ({ title }) => title,
        );
      };

      expect(await offered(ada)).toEqual(['To change']);
      expect(await offered(owner)).toEqual([
        'Internal',
        'Of a colleague',
        'To change',
        'To read',
      ]);
      await stop(claims);
      expect(await offered(ada)).toEqual([]);
    });

    it('are not told of clients when they choose all of their profiles', async () => {
      const { owner, ada, employeeId, organizationId } = await newTeam();
      const add = async (data: object) =>
        (
          await prisma.profileData.create({
            data: {
              title: 'CV',
              content: {},
              createdById: owner.userId,
              organizationId,
              employeeId,
              visibility: 'SHARED_WITH_EMPLOYEE',
              project: 'Bank',
              ...data,
            },
          })
        ).id;
      const hers = await add({ isMain: true });
      const hidden = await add({ visibility: 'INTERNAL' });
      const ids = async (person: typeof ada, query = '') => {
        const path = `${PROFILES}/ids?group=project${query}`;
        const { body } = await person.send('get', path).expect(200);
        return (body as { items: object[] }).items;
      };

      const item = { id: hers, employeeId };
      expect(await ids(ada)).toEqual([item]);
      expect(await ids(ada, '&groupKey=')).toEqual([item]);
      expect(await ids(ada, '&groupKey=%20')).toEqual([]);
      expect(await ids(ada, '&groupKey=bank')).toEqual([]);
      expect(await ids(ada, '&q=bank')).toEqual([]);
      expect(await ids(owner, `&employeeId=${employeeId}`)).toEqual([
        item,
        { id: hidden, employeeId },
      ]);
      expect(await ids(await newOwner())).toEqual([]);
    });

    it('get titles that are free among the profiles of one employee', async () => {
      const { owner, employeeId, organizationId } = await newTeam();
      const other = await newEmployee(organizationId);
      await owner
        .send('post', PROFILES, { title: 'CV', content: {}, employeeId })
        .expect(201);
      const free = async (query: string) =>
        (
          await owner
            .send('get', `${PROFILES}/free-title?title=CV${query}`)
            .expect(200)
        ).body as unknown;

      expect(await free(`&employeeId=${employeeId}`)).toEqual({
        title: 'CV 2',
      });
      expect(await free(`&employeeId=${other}`)).toEqual({ title: 'CV' });
      expect(await free('')).toEqual({ title: 'CV' });
    });

    it('do not get what was shared with a colleague', async () => {
      const { owner, ada, employeeId, organizationId } = await newTeam();
      const { body } = await owner
        .send('post', PROFILES, {
          title: 'CV',
          content: {},
          employeeId: await newEmployee(organizationId),
          visibility: 'SHARED_WITH_EMPLOYEE',
        })
        .expect(201);
      const path = `${PROFILES}/${(body as { id: string }).id}`;

      await owner.send('patch', path, { employeeId }).expect(200);
      expect(await ada.titles()).toEqual([]);
      const visibility = 'SHARED_WITH_EMPLOYEE';
      // Else it could be shared with whom another manager has just chosen
      await owner.send('patch', path, { visibility }).expect(400);
      await owner.send('patch', path, { employeeId, visibility }).expect(200);
      // The same employee again changes nothing
      await owner.send('patch', path, { employeeId }).expect(200);
      expect(await ada.titles()).toEqual(['CV']);
      await owner.send('post', `${path}/duplicate`, {}).expect(201);
      expect(await ada.titles()).toEqual(['CV']);
      await owner
        .send('patch', path, { employeeId, visibility: 'ALL' })
        .expect(400);
    });

    it('manage the company while its owner lets them', async () => {
      const { owner, ada, employeeId, claims } = await newTeam();
      const path = `${EMPLOYEES}/${employeeId}/manager`;
      const shown = async () => {
        const { body } = await owner.send('get', EMPLOYEES).expect(200);
        return (body as { items: object[] }).items;
      };
      await owner.addProfile().expect(201);
      expect(await shown()).toMatchObject([
        { hasAccount: true, manages: false },
      ]);
      await ada.send('put', path).expect(403);

      await owner.send('put', path).expect(204);
      await owner.send('put', path).expect(204);
      expect(await shown()).toMatchObject([{ manages: true }]);
      expect(await ada.titles()).toEqual(['CV']);
      // A manager chooses no managers, not even themselves
      await ada.send('put', path).expect(403);
      await ada.send('delete', path).expect(403);

      const { body: profile } = await ada.addProfile('Internal').expect(201);
      const profileDataId = (profile as { id: string }).id;
      const { id } = await prisma.job.create({
        data: {
          type: 'TAILOR',
          status: 'DONE',
          createdById: ada.userId,
          fileName: '',
          profileDataId,
          usePeriodStart: new Date(),
          result: { changes: [], profileUpdatedAt: '' },
        },
      });
      const tailoring = `/api/tailorings/${id}`;
      await ada.send('get', tailoring).expect(200);
      const importing = async () =>
        (await ada.send('get', '/api/resume-import').expect(200))
          .body as object;

      await owner.send('delete', path).expect(204);
      await owner.send('delete', path).expect(204);
      expect(await ada.titles()).toEqual([]);
      await ada.send('get', tailoring).expect(404);
      expect(await importing()).toMatchObject({ enabled: false });

      await stop(claims);
      const { body } = await owner.send('put', path).expect(409);
      expect(body).toMatchObject({ code: 'NO_ACCOUNT' });
    });

    it('make a manager only of an employee of the company', async () => {
      const { owner, organizationId, employeeId } = await newTeam();
      const other = await newOwner();
      const path = (id: string) => `${EMPLOYEES}/${id}/manager`;
      await other.send('put', path(employeeId)).expect(404);
      await other.send('delete', path(employeeId)).expect(404);
      const free = await newEmployee(organizationId);
      await owner.send('put', path(free)).expect(409);
      await owner.send('delete', path(free)).expect(204);
    });

    it('manage the company up to the limit of its plan', async () => {
      const { owner, organizationId, employeeId } = await newTeam();
      const { managers } = COMPANY_PLANS.COMPANY_25;
      for (let i = 1; i < managers; i++)
        await newColleague(organizationId, true);
      const extra = await newPerson();
      const extraEmployee = await prisma.employee.create({
        data: { organizationId, fullName: 'Extra', userId: extra.userId },
      });
      await prisma.user.update({
        where: { id: extra.userId },
        data: { organizationId },
      });

      const paths = [employeeId, extraEmployee.id].map(
        (id) => `${EMPLOYEES}/${id}/manager`,
      );

      const answers = await Promise.all(
        paths.map((path) => owner.send('put', path)),
      );

      expect(answers.map(({ status }) => status).sort()).toEqual([204, 403]);
      const refused = answers.findIndex(({ status }) => status === 403);
      expect(answers[refused].body).toMatchObject({
        code: 'LIMIT_REACHED',
        metric: 'managers',
        limit: managers,
      });
      // Who manages the company already takes no second place
      await owner.send('put', paths[1 - refused]).expect(204);
    });

    it('go with their employee, whom nobody deletes alone', async () => {
      const { owner, ada, employeeId } = await newTeam();
      await owner
        .send('post', PROFILES, { title: 'Hers', content: {}, employeeId })
        .expect(201);
      await owner.addProfile('Other').expect(201);

      const { body } = await owner
        .send('delete', `${EMPLOYEES}/${employeeId}`)
        .expect(409);
      expect(body).toMatchObject({ code: 'EMPLOYEE_HAS_ACCOUNT' });

      await deleteUserData(app, ada.userId);
      expect(await owner.titles()).toEqual(['Other']);
      expect(await prisma.employee.count({ where: { id: employeeId } })).toBe(
        0,
      );
    });

    it('do not become those of individuals when the owner goes', async () => {
      const { owner, ada, organizationId } = await newTeam();
      const { userId } = ada;
      await prisma.organizationManager.create({
        data: { userId, organizationId, role: 'MANAGER' },
      });

      // Each locks a user and the company: no order may stop the other
      const adding = Promise.all(
        Array.from({ length: 6 }, () => ada.addProfile()),
      );
      await deleteUserData(app, owner.userId);
      for (const { status } of await adding) {
        expect([201, 401]).toContain(status);
      }

      await ada.addProfile().expect(401);
      expect(await ada.titles()).toEqual([]);
    });
  });

  it('keeps the profiles of a deleted manager, not those of the owner', async () => {
    const owner = await newOwner();
    const { organizationId } = owner;
    const manager = await newColleague(organizationId, true);
    await manager.addProfile('Kept').expect(201);

    await deleteUserData(app, manager.userId);
    expect(await owner.titles()).toEqual(['Kept']);

    await deleteUserData(app, owner.userId);
    await deleteUserData(app, owner.userId);
    expect(
      await prisma.organization.count({ where: { id: organizationId } }),
    ).toBe(0);
    expect(await prisma.profileData.count({ where: { organizationId } })).toBe(
      0,
    );
  });
});
