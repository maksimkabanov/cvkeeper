import { generateKeyPairSync } from 'node:crypto';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { sign } from 'jsonwebtoken';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/configure-app';
import type { Prisma } from '../src/generated/client';
import { PrismaService } from '../src/prisma.service';
import { OpenLinks } from '../src/resume-links/open-links';
import { newCode } from '../src/resume-links/link-parts';
import { type SkillListDto, SKILLS_MAX } from '../src/skills/skills.dto';
import { deleteUserData } from './delete-user-data';

const SKILLS = '/api/skills';
const GROUPS = '/api/skills/groups';

/** Against a real Postgres, which reads the skills of the profiles. */
describe('skills of a person (e2e)', () => {
  const keys = generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  });
  const run = `e2e-skills-${process.pid}-${Date.now()}`;
  let accounts = 0;
  let app: NestExpressApplication;
  let prisma: PrismaService;

  const newPerson = async (organizationId?: string) => {
    const userId = `${run}-${++accounts}`;
    await prisma.user.create({ data: { id: userId, organizationId } });
    const token = sign({ sub: userId, email: 'a@b.co' }, keys.privateKey, {
      algorithm: 'RS256',
      expiresIn: '5m',
    });
    const send = (
      method: 'get' | 'post' | 'patch' | 'delete',
      path = SKILLS,
      body?: object,
    ) =>
      request(app.getHttpServer())
        [method](path)
        .set('Authorization', `Bearer ${token}`)
        .send(body);
    const list = async () =>
      (await send('get').expect(200)).body as SkillListDto;
    return {
      userId,
      send,
      list,
      idOf: async (name: string) => {
        const { skills, groups } = await list();
        const found = [...skills, ...groups].find((one) => one.name === name);
        if (!found) throw new Error(`${name} is not in the list`);
        return found.id;
      },
      addProfile: (content: Prisma.InputJsonObject) =>
        prisma.profileData.create({
          data: { title: 'Resume', content, createdById: userId },
        }),
    };
  };

  /** The list as people read it. */
  const read = ({ skills, groups }: SkillListDto) => ({
    skills: skills.map(({ name }) => name),
    groups: Object.fromEntries(
      groups.map(({ name, skillIds }) => [
        name,
        skillIds.map((id) => skills.find((one) => one.id === id)?.name),
      ]),
    ),
  });

  const RESUME = {
    skills: [
      { name: 'Frontend', keywords: ['React', 'CSS'] },
      { name: 'Mobile', keywords: ['React', 'Expo'] },
      { name: 'Docker' },
    ],
    work: [{ name: 'Acme', keywords: ['ReactJS', 'Kafka'] }],
    projects: [{ name: 'Site', keywords: ['Vite'] }],
  };

  beforeAll(async () => {
    process.env.JWT_PUBLIC_KEY = keys.publicKey;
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
    const ours = { userId: { startsWith: run } };
    await prisma.skillGroup.deleteMany({ where: ours });
    await prisma.personSkill.deleteMany({ where: ours });
    await prisma.resumeLink.deleteMany({
      where: { createdById: { startsWith: run } },
    });
    await prisma.profileData.deleteMany({
      where: { createdById: { startsWith: run } },
    });
    await prisma.user.deleteMany({ where: { id: { startsWith: run } } });
    await prisma.organization.deleteMany({ where: { limitsId: run } });
    await app.close();
  });

  it('starts with what the profiles name, one skill in several groups', async () => {
    const person = await newPerson();
    await person.addProfile(RESUME);

    expect(read(await person.list())).toEqual({
      skills: ['React', 'CSS', 'Expo', 'Docker', 'Kafka', 'Vite'],
      groups: { Frontend: ['React', 'CSS'], Mobile: ['React', 'Expo'] },
    });
  });

  it('keeps levels and order when a later profile names new skills', async () => {
    const person = await newPerson();
    await person.addProfile(RESUME);
    const react = await person.idOf('React');
    await person.send('patch', `${SKILLS}/${react}`, { level: 5 }).expect(200);
    await person
      .send('patch', `${GROUPS}/${await person.idOf('Frontend')}`, {
        skillIds: [await person.idOf('CSS')],
      })
      .expect(200);

    await person.addProfile({
      skills: [{ name: 'Frontend', keywords: ['react.js', 'Vue'] }],
    });

    const list = await person.list();
    expect(read(list).groups).toEqual({
      Frontend: ['CSS', 'Vue'],
      Mobile: ['React', 'Expo'],
    });
    expect(list.skills.find(({ id }) => id === react)?.level).toBe(5);
    expect(list.skills.filter(({ key }) => key === 'react')).toHaveLength(1);
  });

  it('does not bring back a removed skill until the person adds it', async () => {
    const person = await newPerson();
    await person.addProfile(RESUME);
    await person
      .send('delete', `${SKILLS}/${await person.idOf('React')}`)
      .expect(200);
    expect(read(await person.list()).skills).not.toContain('React');

    await person.send('post', SKILLS, { names: ['ReactJS'] }).expect(201);
    const { skills } = await person.list();
    expect(skills.find(({ key }) => key === 'react')).toMatchObject({
      name: 'ReactJS',
      level: null,
    });
  });

  it('does not bring back the old name of a renamed skill', async () => {
    const person = await newPerson();
    await person.addProfile({ skills: [{ name: 'Dokcer' }] });
    await person
      .send('patch', `${SKILLS}/${await person.idOf('Dokcer')}`, {
        name: 'Docker',
      })
      .expect(200);

    expect(read(await person.list()).skills).toEqual(['Docker']);
  });

  it('knows a group by the name a resume gave it', async () => {
    const person = await newPerson();
    await person.addProfile(RESUME);
    await person
      .send('patch', `${GROUPS}/${await person.idOf('Frontend')}`, {
        name: 'UI',
      })
      .expect(200);
    await person
      .send('delete', `${GROUPS}/${await person.idOf('Mobile')}`)
      .expect(200);

    await person.addProfile({
      skills: [
        { name: 'Frontend', keywords: ['Vue'] },
        { name: 'Mobile', keywords: ['Swift'] },
        { name: 'Databases', keywords: ['Kafka', 'Redis'] },
      ],
    });

    const { skills, groups } = read(await person.list());
    expect(skills).toEqual(expect.arrayContaining(['Vue', 'Swift']));
    expect(groups).toEqual({
      UI: ['React', 'CSS', 'Vue'],
      Databases: ['Kafka', 'Redis'],
    });

    // One made anew by hand is a group like any other
    await person.send('post', GROUPS, { name: 'Mobile' }).expect(201);
  });

  it('gives the room of removed skills to new ones', async () => {
    const person = await newPerson();
    const { userId } = person;
    await prisma.personSkill.createMany({
      data: Array.from({ length: SKILLS_MAX }, (_, index) => ({
        userId,
        key: `skill${index}`,
        name: `Skill ${index}`,
        removedAt: index > 0 ? new Date() : null,
      })),
    });
    await person.addProfile({ skills: [{ name: 'Rust' }] });

    expect(read(await person.list()).skills).toEqual(['Skill 0', 'Rust']);
  });

  it('adds skills to a group, and deleting the group keeps them', async () => {
    const person = await newPerson();
    await person.send('post', GROUPS, { name: 'Backend' }).expect(201);
    const groupId = await person.idOf('Backend');
    await person
      .send('post', SKILLS, { names: ['Go', 'golang', 'Kafka'], groupId })
      .expect(201);
    expect(read(await person.list()).groups.Backend).toHaveLength(2);

    await person.send('delete', `${GROUPS}/${groupId}`).expect(200);
    const { skills, groups } = await person.list();
    expect(skills).toHaveLength(2);
    expect(groups).toEqual([]);
  });

  it('refuses a name that is taken', async () => {
    const person = await newPerson();
    await person.send('post', SKILLS, { names: ['Go', 'Vue'] }).expect(201);
    await person.send('post', GROUPS, { name: 'Backend' }).expect(201);

    await person
      .send('patch', `${SKILLS}/${await person.idOf('Vue')}`, {
        name: 'golang',
      })
      .expect(409);
    await person.send('post', GROUPS, { name: ' Backend ' }).expect(409);
  });

  it.each([
    ['a level above 5', { level: 6 }],
    ['a level between two', { level: 2.5 }],
    ['an empty name', { name: ' ' }],
    ['a name of signs', { name: '--' }],
    ['no name', { name: null }],
  ])('refuses %s', async (_, body) => {
    const person = await newPerson();
    await person.send('post', SKILLS, { names: ['Go'] }).expect(201);

    await person
      .send('patch', `${SKILLS}/${await person.idOf('Go')}`, body)
      .expect(400);
  });

  it('keeps the skills of others out of reach', async () => {
    const [owner, stranger] = [await newPerson(), await newPerson()];
    await owner.send('post', SKILLS, { names: ['Go'] }).expect(201);
    await owner.send('post', GROUPS, { name: 'Backend' }).expect(201);
    await stranger.send('post', GROUPS, { name: 'Mine' }).expect(201);
    const skill = await owner.idOf('Go');
    const group = await owner.idOf('Backend');
    const own = await stranger.idOf('Mine');

    expect((await stranger.list()).skills).toEqual([]);
    const tries = [
      stranger.send('patch', `${SKILLS}/${skill}`, { level: 1 }).expect(404),
      stranger.send('delete', `${SKILLS}/${skill}`).expect(404),
      stranger.send('patch', `${GROUPS}/${group}`, { name: 'X' }).expect(404),
      stranger.send('delete', `${GROUPS}/${group}`).expect(404),
      stranger
        .send('post', SKILLS, { names: ['Go'], groupId: group })
        .expect(404),
      stranger
        .send('patch', `${GROUPS}/${own}`, { skillIds: [skill] })
        .expect(400),
    ];
    await Promise.all(tries);
    expect(read(await owner.list())).toEqual({
      skills: ['Go'],
      groups: { Backend: [] },
    });
  });

  it('fills the list once for requests that come together', async () => {
    const person = await newPerson();
    await person.addProfile(RESUME);

    const lists = await Promise.all([1, 2, 3, 4].map(() => person.list()));

    for (const list of lists) expect(list).toEqual(lists[0]);
  });

  describe('in links', () => {
    const shared = async (settings: Prisma.InputJsonObject, look = false) => {
      const person = await newPerson();
      const { id: profileDataId } = await person.addProfile(RESUME);
      await prisma.profileData.update({
        where: { id: profileDataId },
        data: { look: look ? { templateId: 'classic', settings } : undefined },
      });
      const { code } = await prisma.resumeLink.create({
        data: {
          code: newCode(),
          profileDataId,
          createdById: person.userId,
          access: 'ANYONE',
          templateId: 'classic',
          followsProfile: look,
          settings: look ? {} : settings,
        },
      });
      const react = `${SKILLS}/${await person.idOf('React')}`;
      return {
        person,
        react,
        profileDataId,
        open: () => app.get(OpenLinks).open(code, undefined),
      };
    };

    it.each([
      ['its own look', false],
      ['the look of the profile', true],
    ])('shows a new level at once with %s', async (_, look) => {
      const { person, react, open } = await shared(
        { skillLevelStyle: 'dots' },
        look,
      );
      const before = await open();
      expect((await before.request()).skillLevels).toBeUndefined();

      await person.send('patch', react, { level: 5 }).expect(200);

      const after = await open();
      expect(after.page).not.toBe(before.page);
      expect((await after.request()).skillLevels).toEqual([
        { names: ['react', 'reactjs'], level: 5 },
      ]);

      await person.send('delete', react).expect(200);
      const last = await open();
      expect(last.page).not.toBe(after.page);
      expect((await last.request()).skillLevels).toBeUndefined();
    });

    it('leaves the link edited last the newest', async () => {
      const { person, react, profileDataId } = await shared({
        skillLevelStyle: 'words',
      });
      const { id } = await prisma.resumeLink.create({
        data: {
          code: newCode(),
          profileDataId,
          createdById: person.userId,
          access: 'ANYONE',
          templateId: 'classic',
          updatedAt: new Date(Date.now() + 1_000),
        },
      });

      await person.send('patch', react, { level: 5 }).expect(200);

      const newest = await prisma.resumeLink.findFirst({
        where: { profileDataId },
        orderBy: { updatedAt: 'desc' },
      });
      expect(newest?.id).toBe(id);
    });

    it('gives out no levels the resume does not show, and keeps its page', async () => {
      const { person, react, open } = await shared({ showSkillLevel: true });
      const before = await open();

      await person.send('patch', react, { level: 5 }).expect(200);

      const after = await open();
      expect(after.page).toBe(before.page);
      expect((await after.request()).skillLevels).toBeUndefined();
    });
  });

  it('has no list for an account of a company', async () => {
    const { id } = await prisma.organization.create({
      data: { name: run, limitsId: run },
    });
    const member = await newPerson(id);

    await member.send('get').expect(403);
    await member.send('post', SKILLS, { names: ['Go'] }).expect(403);
  });

  it('goes with the account', async () => {
    const person = await newPerson();
    await person.addProfile(RESUME);
    await person.list();

    await deleteUserData(app, person.userId);

    const where = { userId: person.userId };
    expect(await prisma.personSkill.count({ where })).toBe(0);
    expect(await prisma.skillGroup.count({ where })).toBe(0);
    // Its access token is still valid
    await person.send('post', SKILLS, { names: ['Go'] }).expect(401);
    expect((await person.list()).skills).toEqual([]);
  });
});
