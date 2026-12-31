import { generateKeyPairSync } from 'node:crypto';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { sign } from 'jsonwebtoken';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/configure-app';
import { COMPANY_PLANS } from '../src/entitlements/plans';
import type { NotificationListDto } from '../src/notifications/notifications.dto';
import { PrismaService } from '../src/prisma.service';
import {
  type DraftDecidedDto,
  type DraftDto,
  type DraftListDto,
  DRAFTS_MAX,
} from '../src/profile-drafts/profile-drafts.dto';
import { deleteUserData } from './delete-user-data';

const DRAFTS = '/api/profile-drafts';
const PROFILES = '/api/profile-data';
const NEW = {
  title: 'For payments',
  project: 'Payments',
  content: { basics: { name: 'Ada' } },
};

type Method = 'get' | 'post' | 'put' | 'patch' | 'delete';

/** Against a real Postgres: locks, keys and who sees what are its work. */
describe('profiles employees offer (e2e)', () => {
  const keys = generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  });
  const run = `e2e-draft-${process.pid}-${Date.now()}`;
  let count = 0;
  let app: NestExpressApplication;
  let prisma: PrismaService;

  const newPerson = async (
    organizationId?: string,
    role?: 'OWNER' | 'MANAGER',
  ) => {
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
    const send = (method: Method, path: string, body?: object) =>
      request(app.getHttpServer())
        [method](path)
        .set('Authorization', `Bearer ${token}`)
        .send(body);
    return {
      userId,
      send,
      told: async () => {
        const { body } = await send('get', '/api/notifications').expect(200);
        return (body as NotificationListDto).items.map(
          ({ type, profile }) => `${type} ${profile.title}`,
        );
      },
      drafts: async () => {
        const { body } = await send('get', DRAFTS).expect(200);
        return (body as DraftListDto).items.map(({ title }) => title);
      },
    };
  };
  type Person = Awaited<ReturnType<typeof newPerson>>;

  /** A company with two managers, Ada and Bob, and a draft of Ada. */
  const newTeam = async () => {
    const { id: organizationId } = await prisma.organization.create({
      data: { name: run, limitsId: `${run}-${++count}` },
    });
    const owner = await newPerson(organizationId, 'OWNER');
    const manager = await newPerson(organizationId, 'MANAGER');
    const newEmployee = async (fullName: string) => {
      const person = await newPerson(organizationId);
      const { id: employeeId } = await prisma.employee.create({
        data: { organizationId, fullName, userId: person.userId },
      });
      return { ...person, employeeId };
    };
    const ada = await newEmployee('Ada');
    const bob = await newEmployee('Bob');
    const { body } = await ada.send('post', DRAFTS, NEW).expect(201);
    const { id } = body as DraftDto;
    const path = `${DRAFTS}/${id}`;
    const version = async () => ({
      updatedAt: (
        await prisma.profileDraft.findUniqueOrThrow({ where: { id } })
      ).updatedAt,
    });
    return {
      organizationId,
      owner,
      manager,
      ada,
      bob,
      id,
      path,
      version,
      offer: async () =>
        ada.send('post', `${path}/send`, await version()).expect(200),
      decide: async (person: Person, decision: string, more: object = {}) =>
        person.send('post', `${path}/decision`, {
          decision,
          ...(await version()),
          ...more,
        }),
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

  it('are listed page by page, only those the manager decides on', async () => {
    const { organizationId, owner, ada, bob } = await newTeam();
    // Sent in one moment; the one of `newTeam` is not sent
    const updatedAt = new Date();
    await prisma.profileDraft.createMany({
      data: ['a', 'b', 'c'].map((title) => ({
        title,
        content: {},
        status: 'PENDING' as const,
        sentAt: updatedAt,
        updatedAt,
        organizationId,
        employeeId: title === 'b' ? bob.employeeId : ada.employeeId,
      })),
    });
    const page = async (query: string) =>
      (await owner.send('get', `${DRAFTS}?limit=2${query}`).expect(200))
        .body as DraftListDto;
    const first = await page('');
    const last = await page(`&cursor=${first.nextCursor}`);
    expect(last.nextCursor).toBeNull();
    expect([first.total, last.total]).toEqual([3, 3]);
    const titles = [first, last].map(({ items }) =>
      items.map(({ title }) => title),
    );
    expect(titles.map(({ length }) => length)).toEqual([2, 1]);
    expect(titles.flat().sort()).toEqual(['a', 'b', 'c']);
  });

  it('are nobody else’s until they are sent', async () => {
    const { ada, bob, owner, path, offer, organizationId } = await newTeam();
    const seen = () =>
      Promise.all([ada, bob, owner].map((person) => person.drafts()));

    expect(await seen()).toEqual([[NEW.title], [], []]);
    await owner.send('get', path).expect(404);

    await offer();
    expect(await seen()).toEqual([[NEW.title], [], [NEW.title]]);
    const { body } = await owner.send('get', path).expect(200);
    expect(body).toMatchObject({ ...NEW, employee: { fullName: 'Ada' } });
    // It is none of the company's profiles before somebody accepts it
    expect(await prisma.profileData.count({ where: { organizationId } })).toBe(
      0,
    );
  });

  it('become profiles of the company their employee sees', async () => {
    const { ada, owner, manager, decide, offer, organizationId } =
      await newTeam();
    await offer();
    expect(await owner.told()).toEqual(['DRAFT_SENT For payments']);

    const { body } = await decide(manager, 'ACCEPTED');
    const { profileId } = body as DraftDecidedDto;

    expect(
      await prisma.profileData.findMany({ where: { organizationId } }),
    ).toMatchObject([
      {
        ...NEW,
        id: profileId,
        employeeId: ada.employeeId,
        visibility: 'SHARED_WITH_EMPLOYEE',
        employeeAccess: 'EDIT',
      },
    ]);
    expect(await ada.drafts()).toEqual([]);
    expect(await owner.told()).toEqual([]);
    expect(await ada.told()).toEqual(['DRAFT_ACCEPTED For payments']);
    await ada.send('get', `${PROFILES}/${profileId}`).expect(200);
  });

  it('come back with a comment when refused, and may be sent again', async () => {
    const { ada, owner, path, version, decide, offer } = await newTeam();
    await offer();
    const comment = 'Please add the dates';
    expect((await decide(owner, 'REJECTED', { comment })).status).toBe(200);

    const { body } = await ada.send('get', path).expect(200);
    expect(body).toMatchObject({ ...NEW, status: 'REJECTED', comment });
    expect(await owner.drafts()).toEqual([]);
    expect(await ada.told()).toEqual(['DRAFT_REJECTED For payments']);

    const title = 'With dates';
    await ada.send('patch', path, { title, ...(await version()) }).expect(200);
    expect(await owner.drafts()).toEqual([]);
    const { body: sent } = await offer();
    expect(sent).toMatchObject({ status: 'PENDING', comment: '' });
    expect(await owner.drafts()).toEqual([title]);
    expect(await ada.told()).toEqual([]);
  });

  it('may be taken back until somebody decides', async () => {
    const { ada, owner, path, version, offer } = await newTeam();
    const withdraw = async () =>
      ada.send('post', `${path}/withdraw`, await version());
    expect((await withdraw()).status).toBe(409);
    await offer();

    expect((await withdraw()).status).toBe(200);

    expect(await owner.drafts()).toEqual([]);
    expect(await owner.told()).toEqual([]);
    expect(await ada.drafts()).toEqual([NEW.title]);
  });

  it('are not sent again by who has not seen the refusal', async () => {
    const { ada, owner, path, version, decide, offer } = await newTeam();
    await offer();
    const seen = await version();
    const comment = 'Please add the dates';
    await decide(owner, 'REJECTED', { comment });

    await ada.send('post', `${path}/send`, seen).expect(409);

    const { body } = await ada.send('get', path).expect(200);
    expect(body).toMatchObject({ status: 'REJECTED', comment });
  });

  it('are told once, however often they are sent', async () => {
    const { owner, offer } = await newTeam();
    await offer();
    const { sentAt } = await prisma.profileDraft.findFirstOrThrow({
      where: { status: 'PENDING', employee: { userId: { startsWith: run } } },
      orderBy: { sentAt: 'desc' },
    });
    await prisma.notification.updateMany({
      where: { userId: owner.userId },
      data: { readAt: new Date() },
    });

    await offer();

    expect(
      await prisma.notification.findMany({ where: { userId: owner.userId } }),
    ).toMatchObject([{ readAt: expect.any(Date) as Date }]);
    expect(await prisma.profileDraft.count({ where: { sentAt } })).toBe(1);
  });

  it('stay with who becomes a manager', async () => {
    const { ada, bob, path, organizationId } = await newTeam();
    await prisma.organizationManager.create({
      data: { userId: ada.userId, organizationId, role: 'MANAGER' },
    });

    expect(await ada.drafts()).toEqual([NEW.title]);
    expect(await bob.drafts()).toEqual([]);
    await ada.send('delete', path).expect(204);
  });

  it('stay as they are while a manager reviews them', async () => {
    const { ada, owner, path, version, offer, decide } = await newTeam();
    const review = `${path}/review`;
    await owner.send('put', review, await version()).expect(409);
    await offer();
    const seen = await version();
    await ada.send('put', review, seen).expect(403);
    await owner.send('put', review, seen).expect(200);

    const { body } = await ada.send('get', path).expect(200);
    expect((body as DraftDto).reviewedUntil).toEqual(expect.any(String));
    for (const answer of [
      await ada.send('patch', path, { title: 'Later', ...seen }),
      await ada.send('post', `${path}/withdraw`, seen),
      await ada.send('delete', path),
    ]) {
      expect(answer.status).toBe(409);
      expect(answer.body).toMatchObject({ code: 'UNDER_REVIEW' });
    }

    await owner.send('delete', review).expect(204);
    // Nor does one that ran out by itself come back with the answer
    await prisma.profileDraft.updateMany({
      where: { id: path.split('/').at(-1) },
      data: { reviewedUntil: new Date(Date.now() - 1) },
    });
    const { body: saved } = await ada
      .send('patch', path, { title: 'Later', ...seen })
      .expect(200);
    expect((saved as DraftDto).reviewedUntil).toBeNull();

    await owner.send('put', review, await version()).expect(200);
    expect((await decide(owner, 'REJECTED')).status).toBe(200);
    await ada
      .send('patch', path, { title: 'Last', ...(await version()) })
      .expect(200);
  });

  it('name the shared profile they started from, and no other', async () => {
    const { ada, bob, organizationId, owner } = await newTeam();
    const newProfile = (employeeId: string) =>
      prisma.profileData.create({
        data: {
          title: 'CV',
          content: {},
          createdById: owner.userId,
          organizationId,
          employeeId,
          visibility: 'SHARED_WITH_EMPLOYEE',
        },
      });
    const own = await newProfile(ada.employeeId);
    const other = await newProfile(bob.employeeId);

    await ada.send('post', DRAFTS, { ...NEW, basedOnId: other.id }).expect(404);
    const { body } = await ada
      .send('post', DRAFTS, { ...NEW, basedOnId: own.id })
      .expect(201);
    const { id, basedOnId } = body as DraftDto;
    expect(basedOnId).toBe(own.id);

    await prisma.profileData.delete({ where: { id: own.id } });
    expect((await ada.send('get', `${DRAFTS}/${id}`)).body).toMatchObject({
      basedOnId: null,
    });
  });

  it('are decided once by two managers at the same moment', async () => {
    const { owner, manager, decide, offer, organizationId } = await newTeam();
    await offer();

    const answers = await Promise.all([
      decide(owner, 'ACCEPTED'),
      decide(manager, 'ACCEPTED'),
    ]);

    expect(answers.map(({ status }) => status).sort()).toEqual([200, 409]);
    expect(await prisma.profileData.count({ where: { organizationId } })).toBe(
      1,
    );
  });

  it('are not accepted in a version nobody has seen', async () => {
    const { ada, owner, path, version, decide, offer } = await newTeam();
    await offer();
    const seen = await version();
    await ada.send('patch', path, { title: 'Other', ...seen }).expect(200);

    const { status, body } = await decide(owner, 'ACCEPTED', seen);

    expect(status).toBe(409);
    expect(body).toMatchObject({ code: 'VERSION_CHANGED' });
    await ada.send('patch', path, { title: 'Late', ...seen }).expect(409);
  });

  it('wait when the company has no room for a profile', async () => {
    const { owner, decide, offer, organizationId } = await newTeam();
    await offer();
    await prisma.profileData.createMany({
      data: Array.from({ length: COMPANY_PLANS.FREE.profiles }, () => ({
        title: 'CV',
        content: {},
        createdById: owner.userId,
        organizationId,
      })),
    });

    const { status, body } = await decide(owner, 'ACCEPTED');

    expect(status).toBe(403);
    expect(body).toMatchObject({ metric: 'profiles' });
    expect(await owner.drafts()).toEqual([NEW.title]);
  });

  it('are a few of an employee at a time', async () => {
    const { ada } = await newTeam();
    const answers = await Promise.all(
      Array.from({ length: DRAFTS_MAX }, () => ada.send('post', DRAFTS, NEW)),
    );
    expect(answers.map(({ status }) => status).sort()).toEqual([201, 201, 409]);
    expect(await ada.drafts()).toHaveLength(DRAFTS_MAX);
  });

  it('are out of reach for everybody else', async () => {
    const { bob, owner, path, version, offer, decide, ada } = await newTeam();
    const another = await newTeam();
    const alone = await newPerson();
    await offer();
    const seen = await version();

    for (const person of [bob, another.owner, another.ada, alone]) {
      await person.send('get', path).expect(404);
      expect((await decide(person, 'ACCEPTED')).status).toBeGreaterThan(400);
    }
    expect((await decide(ada, 'ACCEPTED')).status).toBe(403);
    for (const person of [bob, another.ada]) {
      await person.send('patch', path, { title: 'Mine', ...seen }).expect(404);
      await person.send('post', `${path}/withdraw`, seen).expect(404);
      await person.send('delete', path).expect(404);
    }
    // Managers add profiles at once, and change no words of an employee
    for (const [person, refusal] of [
      [owner, 404],
      [alone, 403],
    ] as const) {
      await person.send('post', DRAFTS, NEW).expect(403);
      await person
        .send('patch', path, { title: 'Mine', ...seen })
        .expect(refusal);
      await person.send('delete', path).expect(refusal);
    }
    expect(await owner.drafts()).toEqual([NEW.title]);
  });

  it('of a stopped account stay: sent ones to decide on, others hidden', async () => {
    const { ada, owner, path, offer, decide, organizationId } = await newTeam();
    await ada.send('post', DRAFTS, { ...NEW, title: 'Not sent' }).expect(201);
    await offer();
    await prisma.user.update({
      where: { id: ada.userId },
      data: { deactivatedAt: new Date() },
    });

    expect(await ada.drafts()).toEqual([]);
    await ada.send('get', path).expect(404);
    await ada.send('delete', path).expect(401);
    expect(await owner.drafts()).toEqual([NEW.title]);
    expect((await decide(owner, 'ACCEPTED')).status).toBe(200);
    expect(
      await prisma.profileDraft.findMany({ where: { organizationId } }),
    ).toMatchObject([{ title: 'Not sent' }]);
  });

  it('go with the account of their employee', async () => {
    const { ada, owner, offer, organizationId } = await newTeam();
    await offer();

    await deleteUserData(app, ada.userId);

    expect(await prisma.profileDraft.count({ where: { organizationId } })).toBe(
      0,
    );
    expect(await owner.told()).toEqual([]);
  });

  it('are off with the companies', async () => {
    const { ada, path } = await newTeam();
    process.env.COMPANIES_ENABLED = 'false';
    await ada.send('get', path).expect(404);
    process.env.COMPANIES_ENABLED = 'true';
  });
});
