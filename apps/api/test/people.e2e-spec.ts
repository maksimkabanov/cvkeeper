import { generateKeyPairSync } from 'node:crypto';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { sign } from 'jsonwebtoken';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/configure-app';
import type { Prisma } from '../src/generated/client';
import type { ComparisonDto } from '../src/people/comparison.dto';
import type { PeopleFoundDto } from '../src/people/people.dto';
import { PrismaService } from '../src/prisma.service';

const SEARCH = '/api/company/people/search';
const COMPARE = '/api/company/people/compare';
const PHOTO = 'data:image/png;base64,iVBORw0KGgo=';
const STORED_PHOTO = '/api/photos/0b1f5c52-3c0e-4c39-9a4e-0d8b6a1f7a11';

/** Against a real Postgres, which finds the people. */
describe('search of people (e2e)', () => {
  const keys = generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  });
  const run = `e2e-people-${process.pid}-${Date.now()}`;
  let accounts = 0;
  let app: NestExpressApplication;
  let prisma: PrismaService;

  /** An account of the company, or of nobody. */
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
    const send = (method: 'post' | 'patch', path: string, body: object) =>
      request(app.getHttpServer())
        [method](path)
        .set('Authorization', `Bearer ${token}`)
        .send(body);
    return { userId, send };
  };

  const newCompany = async () => {
    const { id: organizationId } = await prisma.organization.create({
      data: { name: run, limitsId: run },
    });
    const owner = await newAccount(organizationId, 'OWNER');
    const search = async (asked: object) =>
      (await owner.send('post', SEARCH, asked).expect(200))
        .body as PeopleFoundDto;
    return {
      ...owner,
      organizationId,
      search,
      /** The names of those found, in their order. */
      names: async (asked: object) =>
        (await search(asked)).items.map(
          ({ employee, profiles }) => employee?.fullName ?? profiles[0].title,
        ),
      add: async (fullName: string, ...contents: Prisma.InputJsonObject[]) => {
        const { id: employeeId } = await prisma.employee.create({
          data: { fullName, organizationId },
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
        return employeeId;
      },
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

  const job = (keywords: string[], startDate?: string, endDate?: string) => ({
    name: 'Bank',
    position: 'Developer',
    keywords,
    ...(startDate && { startDate }),
    ...(endDate && { endDate }),
  });

  it('counts the years from the jobs and projects that name a skill', async () => {
    const company = await newCompany();
    await company.add('Long', {
      basics: { image: PHOTO, label: 'Backend developer' },
      work: [
        job(['Golang', 'Redis'], '2018-01', '2020-12'),
        job(['Java'], '2010-01', '2017-12'),
      ],
      projects: [
        {
          name: 'Payments',
          keywords: ['Go 1.22'],
          startDate: '2020-07',
          endDate: '2021-12',
        },
      ],
    });
    await company.add('Short', {
      work: [job(['Go'], '2020-01', '2020-12')],
    });
    await company.add('Undated', { work: [job(['Go'])] });
    await company.add('Listed', { skills: [{ name: 'Go' }] });
    await company.add('Other', { work: [job(['MongoDB'], '2018-01')] });

    const asked = { skills: [{ name: 'Go' }] };
    const { items, total } = await company.search(asked);
    expect(total).toBe(4);
    expect(items[0]).toMatchObject({
      employee: { fullName: 'Long' },
      profiles: [
        {
          label: 'Backend developer',
          skills: [
            {
              name: 'Go',
              months: 48,
              entries: [
                { section: 'work', name: 'Bank', startDate: '2018-01' },
                { section: 'projects', name: 'Payments', position: null },
              ],
            },
          ],
        },
      ],
    });
    expect(await company.names(asked)).toEqual([
      'Long',
      'Short',
      'Listed',
      'Undated',
    ]);
    expect(
      await company.names({ skills: [{ name: 'Go' }, { name: 'redis' }] }),
    ).toEqual(['Long']);
  });

  it('finds by a job title, a language and any text', async () => {
    const company = await newCompany();
    await company.add('Ada', {
      basics: { label: 'Senior Backend Developer', summary: 'Line\nПлатежи' },
      languages: [{ language: 'Inglés', fluency: 'C1' }],
      interests: [{ name: 'Say "hi"', keywords: ['Go'] }],
    });
    await company.add('Bob', {
      basics: { label: 'Designer', url: 'https://example.com/work' },
      work: [{ position: 'Backend lead' }, { position: 'Developer' }],
      languages: [
        { language: 'English', fluency: 'A2' },
        { language: 'German', fluency: 'Native' },
      ],
    });
    await company.add('Cy', { basics: { image: STORED_PHOTO } });

    const found: [object, string[]][] = [
      // All words of one title
      [{ title: 'developer backend' }, ['Ada']],
      [{ title: 'back' }, ['Ada', 'Bob']],
      [{ title: 'end' }, []],
      [{ language: { name: 'English' } }, ['Ada', 'Bob']],
      [{ language: { name: 'английский', level: 'B2' } }, ['Ada']],
      [{ language: { name: 'German', level: 'C2' } }, ['Bob']],
      [{ text: 'платеж' }, ['Ada']],
      [{ text: 'senior ПЛАТЕЖИ' }, ['Ada']],
      [{ text: '"hi"' }, ['Ada']],
      // A part of a word, and names of fields
      [{ text: 'ackend' }, []],
      [{ text: 'summary' }, []],
      [{ text: 'label' }, []],
      // Nor the address of a photo
      [{ text: 'photos' }, []],
      [{ text: '.*' }, []],
      [{ text: '%' }, []],
      // Interests are no skills
      [{ skills: [{ name: 'Go' }] }, []],
      [{ title: 'backend', language: { name: 'German' } }, ['Bob']],
    ];
    for (const [asked, names] of found) {
      expect([asked, (await company.names(asked)).sort()]).toEqual([
        asked,
        names,
      ]);
    }
  });

  it('shows a person once, with the profiles that fit', async () => {
    const company = await newCompany();
    await company.add(
      'Ada',
      { work: [job(['Go'], '2024-01', '2024-06')] },
      { work: [job(['Go'], '2020-01', '2024-06')] },
      { work: [job(['Java'], '2020-01', '2024-06')] },
    );
    const { items, total } = await company.search({ skills: [{ name: 'go' }] });
    expect(total).toBe(1);
    expect(items[0].profiles.map(({ skills }) => skills[0].months)).toEqual([
      54, 6,
    ]);
  });

  it('knows a profile as it was last changed, also one brought into the company', async () => {
    const person = await newAccount();
    const { body } = await person
      .send('post', '/api/profile-data', {
        title: 'Mine',
        content: { skills: [{ name: 'Rust' }] },
      })
      .expect(201);
    const { id, updatedAt } = body as { id: string; updatedAt: string };
    await person
      .send('post', '/api/company', { name: run, accepted: true })
      .expect(201);
    const search = async (name: string) =>
      (
        (await person.send('post', SEARCH, { skills: [{ name }] }).expect(200))
          .body as PeopleFoundDto
      ).items.map(({ employee, profiles }) => [employee, profiles[0].id]);
    expect(await search('Rust')).toEqual([[null, id]]);

    const { body: latest } = await person
      .send('patch', `/api/profile-data/${id}`, { title: 'Ours', updatedAt })
      .expect(200);
    await person
      .send('patch', `/api/profile-data/${id}`, {
        content: { skills: [{ name: 'Zig' }] },
        updatedAt: (latest as { updatedAt: string }).updatedAt,
      })
      .expect(200);
    expect(await search('Rust')).toEqual([]);
    expect(await search('Zig')).toEqual([[null, id]]);
  });

  it('is for managers only, and only about their company', async () => {
    const company = await newCompany();
    await company.add('Ada', { skills: [{ name: 'Go' }] });
    const asked = { skills: [{ name: 'Go' }] };

    expect(await (await newCompany()).names(asked)).toEqual([]);
    for (const stranger of [
      await newAccount(),
      await newAccount(company.organizationId),
    ]) {
      await stranger.send('post', SEARCH, asked).expect(403);
    }
    const manager = await newAccount(company.organizationId, 'MANAGER');
    const { body } = await manager.send('post', SEARCH, asked).expect(200);
    expect((body as PeopleFoundDto).total).toBe(1);

    process.env.COMPANIES_ENABLED = 'false';
    await company.send('post', SEARCH, asked).expect(404);
    process.env.COMPANIES_ENABLED = 'true';
  });

  it.each([
    ['nothing', {}],
    ['blank texts', { title: ' ', text: '', skills: [] }],
    ['a skill of signs only', { skills: [{ name: '--' }] }],
    ['a language without a name', { language: { level: 'B2' } }],
    ['an unknown level', { language: { name: 'English', level: 'D1' } }],
  ])('refuses %s', async (_, asked) => {
    const company = await newCompany();
    await company.send('post', SEARCH, asked).expect(400);
  });

  describe('by level', () => {
    const REACT = { skills: [{ name: 'React' }, { name: 'Go' }] };
    /** Adds an employee with these approved levels. */
    const addRated = async (
      company: Awaited<ReturnType<typeof newCompany>>,
      fullName: string,
      levels: Record<string, number>,
      proposedLevel?: number,
    ) => {
      await company.add(fullName, REACT);
      const { id: employeeId } = await prisma.employee.findFirstOrThrow({
        where: { fullName, organizationId: company.organizationId },
      });
      for (const [name, level] of Object.entries(levels)) {
        await prisma.employeeSkill.create({
          data: { employeeId, key: name.toLowerCase(), name, level },
        });
      }
      if (proposedLevel) {
        await prisma.employeeSkill.create({
          data: { employeeId, key: 'react', name: 'React', proposedLevel },
        });
      }
    };
    const namesOf = (people: PeopleFoundDto['items']) =>
      people.map(({ employee }) => employee?.fullName).sort();

    it('tells who has the level from who has none, and leaves out who has less', async () => {
      const company = await newCompany();
      await addRated(company, 'Expert', { React: 5 });
      await addRated(company, 'Advanced', { React: 4 });
      await addRated(company, 'Beginner', { React: 1 });
      await addRated(company, 'Unknown', {});
      await addRated(company, 'Proposes', {}, 5);

      const found = await company.search({
        skills: [{ name: 'react.js', level: 4 }],
      });

      expect(namesOf(found.items)).toEqual(['Advanced', 'Expert']);
      expect(found.total).toBe(2);
      expect(namesOf(found.withoutLevel)).toEqual(['Proposes', 'Unknown']);
      expect(found.withoutLevelTotal).toBe(2);
    });

    it('asks each skill for a level of its own', async () => {
      const company = await newCompany();
      await addRated(company, 'Both', { React: 4, Go: 2 });
      await addRated(company, 'Little Go', { React: 5, Go: 1 });
      await addRated(company, 'Little React', { React: 1 });

      const found = await company.search({
        skills: [
          { name: 'React', level: 4 },
          { name: 'Go', level: 2 },
        ],
      });

      expect(namesOf(found.items)).toEqual(['Both']);
      // Too low in one is no matter of a level that is not set
      expect(found.withoutLevel).toEqual([]);
    });

    it('shows levels without asking for one, and finds that of a version', async () => {
      const company = await newCompany();
      await company.add('Ada', { skills: [{ name: 'Java 17' }] });
      const { id: employeeId } = await prisma.employee.findFirstOrThrow({
        where: { organizationId: company.organizationId },
      });
      await prisma.employeeSkill.create({
        data: { employeeId, key: 'java17', name: 'Java 17', level: 3 },
      });

      const { items } = await company.search({ skills: [{ name: 'Java' }] });

      expect(items.map(({ levels }) => levels)).toEqual([
        [{ name: 'Java', level: 3 }],
      ]);
    });

    it.each([0, 6, 2.5])('refuses the level %s', async (level) => {
      const company = await newCompany();
      await company
        .send('post', SEARCH, { skills: [{ name: 'Go', level }] })
        .expect(400);
    });
  });

  describe('compared', () => {
    it('reads all profiles of each, with approved and proposed levels', async () => {
      const company = await newCompany();
      const ada = await company.add(
        'Ada',
        { work: [job(['Golang'], '2018-01', '2019-12')] },
        { projects: [job(['Go'], '2019-01', '2020-06')] },
      );
      const bob = await company.add('Bob', { skills: [{ name: 'Go' }] });
      const cy = await company.add('Cy');
      await prisma.employeeSkill.createMany({
        data: [
          { employeeId: ada, key: 'go', name: 'Go', level: 4 },
          { employeeId: bob, key: 'go', name: 'Go', proposedLevel: 5 },
        ],
      });

      const { body } = await company
        .send('post', COMPARE, {
          employeeIds: [cy, ada, bob, ada],
          skills: ['Go', 'golang'],
        })
        .expect(200);

      const nothing = {
        level: null,
        proposedLevel: null,
        named: false,
        months: 0,
        current: false,
        lastUsed: null,
      };
      expect(body).toEqual({
        skills: ['Go'],
        others: [],
        people: [
          { id: cy, fullName: 'Cy', skills: [nothing] },
          {
            id: ada,
            fullName: 'Ada',
            skills: [
              {
                ...nothing,
                level: 4,
                named: true,
                months: 30,
                lastUsed: '2020-06',
              },
            ],
          },
          {
            id: bob,
            fullName: 'Bob',
            skills: [{ ...nothing, proposedLevel: 5, named: true }],
          },
        ],
      });
    });

    it('is for managers only, and tells nothing of other companies', async () => {
      const company = await newCompany();
      const other = await newCompany();
      const ada = await company.add('Ada', { skills: [{ name: 'Go' }] });
      const asked = { employeeIds: [ada] };

      const { body } = await other.send('post', COMPARE, asked).expect(200);
      expect(body as ComparisonDto).toEqual({
        skills: [],
        others: [],
        people: [],
      });
      const employee = await newAccount(company.organizationId);
      await employee.send('post', COMPARE, asked).expect(403);
    });

    it.each([
      ['nobody', { employeeIds: [] }],
      ['too many people', { employeeIds: Array<string>(51).fill('a') }],
      ['too many skills', { employeeIds: ['a'], skills: Array(21).fill('Go') }],
      ['a skill of signs only', { employeeIds: ['a'], skills: ['--'] }],
    ])('refuses %s', async (_, asked) => {
      const company = await newCompany();
      await company.send('post', COMPARE, asked).expect(400);
    });
  });
});
