import { generateKeyPairSync } from 'node:crypto';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { sign } from 'jsonwebtoken';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/configure-app';
import type { Prisma } from '../src/generated/client';
import { PrismaService } from '../src/prisma.service';
import type { EmployeeSkillsDto } from '../src/skills/employee-skills.dto';

/** Against a real Postgres, which reads the skills of the profiles. */
describe('skills of employees (e2e)', () => {
  const keys = generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  });
  const run = `e2e-employee-skills-${process.pid}-${Date.now()}`;
  let accounts = 0;
  let app: NestExpressApplication;
  let prisma: PrismaService;

  const newAccount = async (
    organizationId?: string,
    role?: 'OWNER' | 'MANAGER',
  ) => {
    const userId = `${run}-${++accounts}`;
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
    const ask = (method: 'get' | 'put', path: string, body?: object) =>
      request(app.getHttpServer())
        [method](`/api/company/${path}`)
        .set('Authorization', `Bearer ${token}`)
        .send(body);
    return {
      userId,
      ask,
      send: (method: 'get' | 'put', employeeId: string, body?: object) =>
        ask(method, `employees/${employeeId}/skills`, body),
    };
  };

  const newCompany = async (...contents: Prisma.InputJsonObject[]) => {
    const { id: organizationId } = await prisma.organization.create({
      data: { name: run, limitsId: run },
    });
    const owner = await newAccount(organizationId, 'OWNER');
    const { id: employeeId } = await prisma.employee.create({
      data: { fullName: 'Anna', organizationId },
    });
    for (const content of contents) {
      await prisma.profileData.create({
        data: {
          title: 'Resume',
          content,
          createdById: owner.userId,
          organizationId,
          employeeId,
        },
      });
    }
    return {
      ...owner,
      organizationId,
      employeeId,
      /** Names with their levels, in their order. */
      list: async () =>
        (
          (await owner.send('get', employeeId).expect(200))
            .body as EmployeeSkillsDto
        ).skills.map(({ name, level }) => [name, level]),
      set: (name: string, level: unknown) =>
        owner.send('put', employeeId, { name, level }),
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
    const startsWith = run;
    await prisma.profileData.deleteMany({
      where: { createdById: { startsWith } },
    });
    await prisma.organization.deleteMany({ where: { name: run } });
    await prisma.user.deleteMany({ where: { id: { startsWith } } });
    await app.close();
  });

  it('lists what all profiles of the employee name, once for all spellings', async () => {
    const { list } = await newCompany(
      {
        skills: [{ name: 'Frontend', keywords: ['React'] }, { name: 'Docker' }],
      },
      { work: [{ name: 'Acme', keywords: ['ReactJS', 'Kafka'] }] },
    );

    expect(await list()).toEqual([
      ['Docker', null],
      ['Kafka', null],
      ['React', null],
    ]);
  });

  it('sets, changes and takes away a level by any spelling', async () => {
    const { list, set } = await newCompany({
      skills: [{ name: 'React' }],
    });

    await set('react.js', 4).expect(200);
    expect(await list()).toEqual([['React', 4]]);
    await set('React', 5).expect(200);
    expect(await list()).toEqual([['React', 5]]);
    await set('React', null).expect(200);
    expect(await list()).toEqual([['React', null]]);
  });

  it('keeps a level when no profile names the skill any more', async () => {
    const { list, set, employeeId } = await newCompany({
      skills: [{ name: 'Go' }],
    });
    await set('Go', 3).expect(200);

    await prisma.profileData.deleteMany({ where: { employeeId } });

    expect(await list()).toEqual([['Go', 3]]);
  });

  it.each([
    ['a level below the scale', { name: 'Go', level: 0 }],
    ['a level above the scale', { name: 'Go', level: 6 }],
    ['no level', { name: 'Go' }],
    ['a name of signs only', { name: '--', level: 3 }],
  ])('refuses %s', async (_, body) => {
    const { send, employeeId } = await newCompany();

    await send('put', employeeId, body).expect(400);
  });

  /** An employee with an account, and what both sides see of React. */
  const newProposer = async () => {
    const company = await newCompany({ skills: [{ name: 'React' }] });
    const { employeeId, organizationId, ask, send } = company;
    const employee = await newAccount(organizationId);
    await prisma.employee.update({
      where: { id: employeeId },
      data: { userId: employee.userId },
    });
    await prisma.profileData.updateMany({
      where: { employeeId },
      data: { visibility: 'SHARED_WITH_EMPLOYEE' },
    });
    const react = ({ skills }: EmployeeSkillsDto) =>
      skills.map(({ level, proposedLevel }) => ({ level, proposedLevel }));
    return {
      ...company,
      employee,
      propose: (level: number | null) =>
        employee.ask('put', 'my-skills', { name: 'React', level }).expect(200),
      decide: (level: number | undefined, proposedLevel: number) =>
        send('put', employeeId, { name: 'React', level, proposedLevel }),
      own: async () =>
        react(
          (await employee.ask('get', 'my-skills').expect(200))
            .body as EmployeeSkillsDto,
        ),
      waiting: async () =>
        (
          (await ask('get', 'skill-proposals').expect(200)).body as {
            employeeId: string;
            count: number;
          }[]
        ).map(({ employeeId: id, count }) => [id, count]),
    };
  };

  it('keeps a proposed level apart until a manager approves it', async () => {
    const { employeeId, propose, decide, own, waiting } = await newProposer();

    await propose(4);
    expect(await own()).toEqual([{ level: null, proposedLevel: 4 }]);
    expect(await waiting()).toEqual([[employeeId, 1]]);

    await decide(4, 4).expect(200);
    expect(await own()).toEqual([{ level: 4, proposedLevel: null }]);
    expect(await waiting()).toEqual([]);
  });

  it.each([
    ['a manager sets another level', 3, [{ level: 3, proposedLevel: null }]],
    ['a manager refuses it', undefined, [{ level: 2, proposedLevel: null }]],
  ])('drops the proposal when %s', async (_, level, expected) => {
    const { set, propose, decide, own } = await newProposer();
    await set('React', 2).expect(200);
    await propose(5);

    await decide(level, 5).expect(200);

    expect(await own()).toEqual(expected);
  });

  it('refuses a decision on a proposal that has changed or is decided', async () => {
    const { set, propose, decide, own } = await newProposer();
    await propose(3);
    await propose(5);

    await decide(3, 3).expect(409);
    expect(await own()).toEqual([{ level: null, proposedLevel: 5 }]);

    await decide(5, 5).expect(200);
    await decide(undefined, 5).expect(409);
    expect(await own()).toEqual([{ level: 5, proposedLevel: null }]);

    // A level set without a look at the proposal leaves it for a decision
    await propose(4);
    await set('React', 2).expect(200);
    expect(await own()).toEqual([{ level: 2, proposedLevel: 4 }]);
  });

  it('lets the employee take a proposal back', async () => {
    const { propose, own, waiting } = await newProposer();
    await propose(3);

    await propose(null);

    expect(await own()).toEqual([{ level: null, proposedLevel: null }]);
    expect(await waiting()).toEqual([]);
  });

  it('tells the employee nothing of skills in profiles they do not see', async () => {
    const { employeeId, employee, set, own } = await newProposer();
    await prisma.profileData.updateMany({
      where: { employeeId },
      data: { visibility: 'INTERNAL' },
    });
    await set('React', 3).expect(200);

    expect(await own()).toEqual([]);
    await employee
      .ask('put', 'my-skills', { name: 'React', level: 4 })
      .expect(400);
  });

  it('refuses a stopped account and who is no employee', async () => {
    const { ask, employee } = await newProposer();
    const individual = await newAccount();
    await prisma.user.update({
      where: { id: employee.userId },
      data: { deactivatedAt: new Date() },
    });

    for (const one of [{ ask }, employee, individual]) {
      await one.ask('get', 'my-skills').expect(403);
      await one.ask('put', 'my-skills', { name: 'Go', level: 3 }).expect(403);
    }
  });

  it('lets in only managers of the company', async () => {
    const company = await newProposer();
    const { employee, employeeId, organizationId } = company;
    const body = { name: 'React', level: 3 };
    const stranger = await newCompany();
    const manager = await newAccount(organizationId, 'MANAGER');

    await employee.send('get', employeeId).expect(403);
    await employee.send('put', employeeId, body).expect(403);
    await employee.ask('get', 'skill-proposals').expect(403);
    await stranger.send('get', employeeId).expect(404);
    await stranger.send('put', employeeId, body).expect(404);
    expect(await company.list()).toEqual([['React', null]]);
    await manager.send('put', employeeId, body).expect(200);
  });
});
