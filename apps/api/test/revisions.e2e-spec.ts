import { generateKeyPairSync } from 'node:crypto';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { sign } from 'jsonwebtoken';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/configure-app';
import type { ProfileData } from '../src/generated/client';
import type { NotificationListDto } from '../src/notifications/notifications.dto';
import { PrismaService } from '../src/prisma.service';
import type { RevisionAnswerDto } from '../src/revisions/revisions.dto';
import { deleteUserData } from './delete-user-data';

type Method = 'get' | 'post' | 'put' | 'patch' | 'delete';

const named = (name: string) => ({ basics: { name } });
const COMPANY_VERSION = named('Of the company');
const EMPLOYEE_VERSION = named('Of the employee');

/** Against a real Postgres: locks, keys and who sees what are its work. */
describe('revisions of employees (e2e)', () => {
  const keys = generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  });
  const run = `e2e-revision-${process.pid}-${Date.now()}`;
  let count = 0;
  let app: NestExpressApplication;
  let prisma: PrismaService;

  const newPerson = async (organizationId?: string) => {
    const userId = `${run}-${++count}`;
    await prisma.user.create({ data: { id: userId, organizationId } });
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
        return (body as NotificationListDto).items;
      },
    };
  };
  type Person = Awaited<ReturnType<typeof newPerson>>;

  const newManager = async (
    organizationId: string,
    role: 'OWNER' | 'MANAGER',
  ) => {
    const person = await newPerson(organizationId);
    const { userId } = person;
    await prisma.organizationManager.create({
      data: { userId, organizationId, role },
    });
    return person;
  };

  /** A company with two managers and Ada, who may propose changes of a profile. */
  const newTeam = async (
    sharing: Partial<Omit<ProfileData, 'content' | 'look'>> = {
      visibility: 'SHARED_WITH_EMPLOYEE',
      employeeAccess: 'EDIT',
    },
  ) => {
    const { id: organizationId } = await prisma.organization.create({
      data: { name: run, limitsId: run },
    });
    const owner = await newManager(organizationId, 'OWNER');
    const manager = await newManager(organizationId, 'MANAGER');
    const ada = await newPerson(organizationId);
    const employee = await prisma.employee.create({
      data: { organizationId, fullName: 'Ada', userId: ada.userId },
    });
    const { id } = await prisma.profileData.create({
      data: {
        title: 'CV',
        ...sharing,
        content: COMPANY_VERSION,
        createdById: owner.userId,
        organizationId,
        employeeId: employee.id,
      },
    });
    const path = `/api/profile-data/${id}`;
    const profile = () =>
      prisma.profileData.findUniqueOrThrow({ where: { id } });
    const revision = async (person: Person) => {
      const { body } = await person.send('get', `${path}/revision`).expect(200);
      return (body as RevisionAnswerDto).revision;
    };
    const propose = async (updatedAt?: string | Date, content?: object) =>
      ada.send('put', `${path}/revision`, {
        content: content ?? EMPLOYEE_VERSION,
        updatedAt: updatedAt ?? (await profile()).updatedAt,
      });
    /** With what this manager sees now, unless a test says otherwise. */
    const decision = async (
      person: Person,
      choice: 'ACCEPTED' | 'REJECTED',
      seen: object = {},
    ) => ({
      decision: choice,
      revisionUpdatedAt: (await revision(person))?.updatedAt,
      profileUpdatedAt: (await profile()).updatedAt,
      ...seen,
    });
    const decide = async (...args: Parameters<typeof decision>) =>
      args[0].send(
        'post',
        `${path}/revision/decision`,
        await decision(...args),
      );
    return {
      organizationId,
      employeeId: employee.id,
      owner,
      manager,
      ada,
      id,
      path,
      profile,
      revision,
      propose,
      decision,
      decide,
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

  it('change the profile only when a manager accepts them', async () => {
    const { ada, manager, owner, id, profile, propose, decide, revision } =
      await newTeam();
    const before = await profile();

    expect((await propose()).status).toBe(200);

    expect(await profile()).toEqual(before);
    const waiting = {
      status: 'PENDING',
      content: EMPLOYEE_VERSION,
      base: COMPANY_VERSION,
      baseUpdatedAt: before.updatedAt.toISOString(),
    };
    expect(await revision(ada)).toMatchObject(waiting);
    expect(await revision(manager)).toMatchObject(waiting);
    for (const person of [owner, manager]) {
      expect(await person.told()).toMatchObject([
        {
          type: 'REVISION_PROPOSED',
          read: false,
          profile: { id, title: 'CV', employeeName: 'Ada' },
        },
      ]);
    }
    expect(await ada.told()).toEqual([]);

    expect((await decide(manager, 'ACCEPTED')).status).toBe(204);

    expect((await profile()).content).toEqual(EMPLOYEE_VERSION);
    expect(await revision(owner)).toBeNull();
    expect(await revision(ada)).toMatchObject({
      status: 'ACCEPTED',
      content: null,
      base: null,
    });
    // Nobody is sent to decide what is decided
    expect(await owner.told()).toEqual([]);
    expect(await ada.told()).toMatchObject([{ type: 'REVISION_ACCEPTED' }]);
  });

  it('leave the profile as it is when refused, and stay with the employee', async () => {
    const { ada, owner, profile, propose, decide, revision } = await newTeam();
    const before = await profile();
    await propose();

    expect((await decide(owner, 'REJECTED')).status).toBe(204);

    expect(await profile()).toEqual(before);
    expect(await revision(ada)).toMatchObject({
      status: 'REJECTED',
      content: EMPLOYEE_VERSION,
    });
    expect(await ada.told()).toMatchObject([{ type: 'REVISION_REJECTED' }]);

    expect((await propose()).status).toBe(200);
    expect(await revision(owner)).toMatchObject({ status: 'PENDING' });
    expect(await owner.told()).toHaveLength(1);
  });

  it('are one of a profile, changed until the decision', async () => {
    const { owner, profile, propose, revision, organizationId } =
      await newTeam();
    await propose();
    const first = await revision(owner);
    const [told] = await owner.told();
    await owner
      .send('post', '/api/notifications/read', { ids: [told.id] })
      .expect(204);

    // From the version of the company, though a later one of hers waits
    expect((await propose()).status).toBe(409);
    expect((await propose(first?.updatedAt, named('Later'))).status).toBe(200);

    expect(await revision(owner)).toMatchObject({
      content: named('Later'),
      base: COMPANY_VERSION,
      baseUpdatedAt: (await profile()).updatedAt.toISOString(),
    });
    // Nor does each save of hers call the managers again
    expect(await owner.told()).toEqual([{ ...told, read: true }]);
    expect(
      await prisma.profileRevision.count({
        where: { profileData: { organizationId } },
      }),
    ).toBe(1);
  });

  it('are found by who decides on them, until the decision', async () => {
    const { owner, organizationId, propose, decide, id } = await newTeam();
    const data = { title: 'Other', content: {}, organizationId };
    await prisma.profileData.create({
      data: { ...data, createdById: owner.userId },
    });
    const waiting = async () => {
      const { body } = await owner
        .send('get', '/api/profile-data?hasRevision=true')
        .expect(200);
      return (body as { items: { id: string }[] }).items.map(({ id }) => id);
    };
    expect(await waiting()).toEqual([]);
    await propose();
    expect(await waiting()).toEqual([id]);
    await decide(owner, 'REJECTED');
    expect(await waiting()).toEqual([]);
  });

  it('stay as they are while a manager reviews them', async () => {
    const { ada, owner, manager, path, propose, revision, id } =
      await newTeam();
    await propose();
    const review = `${path}/revision/review`;
    const { updatedAt } = (await revision(owner))!;
    const change = () => propose(updatedAt, named('Later'));

    await ada.send('put', review, { updatedAt }).expect(403);
    const stale = new Date(0).toISOString();
    await owner.send('put', review, { updatedAt: stale }).expect(409);
    await owner.send('put', review, { updatedAt }).expect(200);

    expect((await revision(ada))?.reviewedUntil).toEqual(expect.any(String));
    const { status, body } = await change();
    expect(status).toBe(409);
    expect(body).toMatchObject({ code: 'UNDER_REVIEW' });
    await ada.send('delete', `${path}/revision`).expect(409);

    // Another manager reads it too: whoever leaves first changes nothing
    await manager.send('put', review, { updatedAt }).expect(200);
    await manager.send('delete', review).expect(204);
    expect((await change()).status).toBe(409);
    await owner.send('delete', review).expect(204);
    expect((await change()).status).toBe(409);

    // A page nobody has closed lets go by itself
    await prisma.profileRevision.update({
      where: { profileDataId: id },
      data: { reviewedUntil: new Date(Date.now() - 1) },
    });
    expect((await revision(ada))?.reviewedUntil).toBeNull();
    expect((await change()).status).toBe(200);
  });

  it('may be changed again once a manager has left or decided', async () => {
    const { owner, path, propose, revision, decide } = await newTeam();
    const review = `${path}/revision/review`;
    const start = async () => {
      const { updatedAt } = (await revision(owner))!;
      await owner.send('put', review, { updatedAt }).expect(200);
      return updatedAt;
    };
    await propose();
    const updatedAt = await start();
    await owner.send('delete', review).expect(204);
    expect((await propose(updatedAt, named('Later'))).status).toBe(200);

    await start();
    expect((await decide(owner, 'REJECTED')).status).toBe(204);
    expect((await propose()).status).toBe(200);
  });

  it('keep the version they started from when the company changes its own', async () => {
    const { owner, path, profile, propose, decide, decision, revision } =
      await newTeam();
    const before = await profile();
    await propose();
    const seen = await decision(owner, 'ACCEPTED');
    const latest = named('Changed by the company');
    await owner
      .send('patch', path, { content: latest, updatedAt: before.updatedAt })
      .expect(200);

    expect(await revision(owner)).toMatchObject({
      base: COMPANY_VERSION,
      baseUpdatedAt: before.updatedAt.toISOString(),
    });
    // The manager has not seen what would be lost
    expect((await decide(owner, 'ACCEPTED', seen)).status).toBe(409);
    expect((await profile()).content).toEqual(latest);
    expect(await revision(owner)).toMatchObject({ status: 'PENDING' });

    expect((await decide(owner, 'ACCEPTED')).status).toBe(204);
    expect((await profile()).content).toEqual(EMPLOYEE_VERSION);
  });

  it('are not started from a version the company has changed', async () => {
    const { owner, path, profile, propose } = await newTeam();
    const { updatedAt } = await profile();
    await owner.send('patch', path, { title: 'Newer' }).expect(200);

    expect((await propose(updatedAt)).status).toBe(409);
  });

  it.each(['ACCEPTED', 'REJECTED'] as const)(
    'are not %s in a version nobody has seen',
    async (choice) => {
      const { owner, propose, decide, decision, revision } = await newTeam();
      await propose();
      const seen = await decision(owner, choice);
      await propose(seen.revisionUpdatedAt, named('Later'));

      expect((await decide(owner, choice, seen)).status).toBe(409);
      expect(await revision(owner)).toMatchObject({ status: 'PENDING' });
    },
  );

  it('are decided once by two managers at the same moment', async () => {
    const { owner, manager, ada, path, profile, propose, decision } =
      await newTeam();
    await propose();
    const url = `${path}/revision/decision`;
    const accept = await decision(owner, 'ACCEPTED');
    const reject = await decision(manager, 'REJECTED');

    const answers = await Promise.all([
      owner.send('post', url, accept),
      manager.send('post', url, reject),
    ]);

    expect(answers.map(({ status }) => status).sort()).toEqual([204, 409]);
    const late = answers.find(({ status }) => status === 409);
    expect(late?.body).toMatchObject({ code: 'NO_PENDING_REVISION' });
    const accepted = answers[0].status === 204;
    expect((await profile()).content).toEqual(
      accepted ? EMPLOYEE_VERSION : COMPANY_VERSION,
    );
    expect(await ada.told()).toMatchObject([
      { type: accepted ? 'REVISION_ACCEPTED' : 'REVISION_REJECTED' },
    ]);
  });

  it('may be taken back until they are accepted', async () => {
    const { ada, owner, path, propose, decide, revision } = await newTeam();
    await propose();

    await ada.send('delete', `${path}/revision`).expect(204);

    expect(await revision(ada)).toBeNull();
    expect(await owner.told()).toEqual([]);
    await ada.send('delete', `${path}/revision`).expect(409);
    await propose();
    await decide(owner, 'ACCEPTED');
    await ada.send('delete', `${path}/revision`).expect(409);
  });

  it.each([
    ['is only for reading', { visibility: 'SHARED_WITH_EMPLOYEE' }, 403],
    ['is not shared', { employeeAccess: 'EDIT' }, 404],
  ] as [string, Partial<ProfileData>, number][])(
    'are refused when the profile %s',
    async (_case, sharing, status) => {
      const { propose } = await newTeam(sharing);
      expect((await propose()).status).toBe(status);
    },
  );

  it('are out of reach for everybody else', async () => {
    const { ada, owner, path, profile, propose, decision } = await newTeam();
    await propose();
    const { organizationId } = await profile();
    const colleague = await newPerson(organizationId ?? undefined);
    const { owner: stranger } = await newTeam();
    const body = await decision(owner, 'ACCEPTED');
    const put = { content: {}, updatedAt: body.profileUpdatedAt };

    for (const person of [colleague, stranger, await newPerson()]) {
      await person.send('get', `${path}/revision`).expect(404);
      await person.send('put', `${path}/revision`, put).expect(404);
      await person.send('post', `${path}/revision/decision`, body).expect(404);
      expect(
        (await person.send('delete', `${path}/revision`)).status,
      ).toBeGreaterThanOrEqual(404);
    }
    // Neither does the employee decide, nor a manager propose
    await ada.send('post', `${path}/revision/decision`, body).expect(403);
    await owner.send('put', `${path}/revision`, put).expect(403);
    expect((await profile()).content).toEqual(COMPANY_VERSION);
  });

  it('are refused from a stopped account, and stay to be decided on', async () => {
    const { ada, owner, path, propose, decide, revision } = await newTeam();
    await propose();
    await prisma.user.update({
      where: { id: ada.userId },
      data: { deactivatedAt: new Date() },
    });

    expect((await propose()).status).toBe(401);
    await ada.send('delete', `${path}/revision`).expect(401);
    await ada.send('get', `${path}/revision`).expect(404);
    expect(await revision(owner)).toMatchObject({ status: 'PENDING' });
    expect((await decide(owner, 'ACCEPTED')).status).toBe(204);
  });

  it('are not for the next employee of the profile', async () => {
    const { ada, owner, path, organizationId, employeeId, propose, revision } =
      await newTeam();
    await propose();
    // The same employee again changes nothing
    await owner.send('patch', path, { employeeId }).expect(200);
    expect(await revision(owner)).not.toBeNull();
    const bob = await newPerson(organizationId);
    const { id: next } = await prisma.employee.create({
      data: { organizationId, fullName: 'Bob', userId: bob.userId },
    });

    await owner
      .send('patch', path, {
        employeeId: next,
        visibility: 'SHARED_WITH_EMPLOYEE',
      })
      .expect(200);

    expect(await revision(bob)).toBeNull();
    expect(await revision(owner)).toBeNull();
    expect(await owner.told()).toEqual([]);
    await ada.send('get', path).expect(404);
    const { body } = await bob.send('get', path).expect(200);
    expect(body).toMatchObject({ employeeAccess: 'READ' });
    await owner.send('patch', path, { employeeAccess: 'EDIT' }).expect(400);
  });

  it.each(['profile', 'employee'] as const)(
    'go with their %s',
    async (deleted) => {
      const { ada, owner, id, path, propose } = await newTeam();
      await propose();

      if (deleted === 'profile') await owner.send('delete', path).expect(200);
      else await deleteUserData(app, ada.userId);

      expect(await owner.told()).toEqual([]);
      const where = { profileDataId: id };
      expect(await prisma.profileRevision.count({ where })).toBe(0);
      expect(await prisma.notification.count({ where })).toBe(0);
    },
  );

  it('are named in the list of profiles while they wait', async () => {
    const { owner, propose, decide } = await newTeam();
    const listed = async () => {
      const { body } = await owner.send('get', '/api/profile-data').expect(200);
      return (body as { items: object[] }).items;
    };
    expect(await listed()).toMatchObject([
      { employeeAccess: 'EDIT', hasRevision: false },
    ]);
    await propose();
    expect(await listed()).toMatchObject([{ hasRevision: true }]);
    await decide(owner, 'REJECTED');
    expect(await listed()).toMatchObject([{ hasRevision: false }]);
  });

  it('are told only to who still may see the profile', async () => {
    const { ada, manager, id, propose, owner, decide } = await newTeam();
    await propose();
    await prisma.organizationManager.delete({
      where: { userId: manager.userId },
    });
    expect(await manager.told()).toEqual([]);

    await decide(owner, 'REJECTED');
    const [told] = await ada.told();
    // Nobody marks what others were told
    await owner
      .send('post', '/api/notifications/read', { ids: [told.id] })
      .expect(204);
    expect(await ada.told()).toMatchObject([{ read: false }]);
    await prisma.profileData.update({
      where: { id },
      data: { visibility: 'INTERNAL' },
    });
    expect(await ada.told()).toEqual([]);
  });

  describe('and what the company does with a profile', () => {
    const SHARED = 'SHARED_WITH_EMPLOYEE';
    type Team = Awaited<ReturnType<typeof newTeam>>;
    const save = ({ manager, path }: Team, body: object) =>
      manager.send('patch', path, body).expect(200);
    const replace = async ({ manager, id, profile }: Team) =>
      manager
        .send('post', '/api/profile-data/replace', {
          find: 'company',
          replacement: 'firm',
          profiles: [
            {
              id,
              updatedAt: (await profile()).updatedAt,
              paths: ['basics.name'],
            },
          ],
        })
        .expect(200);
    const types = async (person: Person) =>
      (await person.told()).map(({ type }) => type);

    it.each<[string, Partial<ProfileData>, (team: Team) => unknown, string[]]>([
      [
        'a changed text',
        { visibility: SHARED },
        (team) => save(team, { content: EMPLOYEE_VERSION }),
        ['PROFILE_CHANGED'],
      ],
      [
        'a text changed twice',
        { visibility: SHARED },
        async (team) => {
          await save(team, { content: EMPLOYEE_VERSION });
          await save(team, { content: COMPANY_VERSION });
        },
        ['PROFILE_CHANGED'],
      ],
      ['a replaced word', { visibility: SHARED }, replace, ['PROFILE_CHANGED']],
      [
        'a profile shown to them',
        {},
        (team) =>
          save(team, { employeeId: team.employeeId, visibility: SHARED }),
        ['PROFILE_SHARED'],
      ],
      [
        'the same text saved again',
        { visibility: SHARED },
        (team) => save(team, { content: COMPANY_VERSION, title: 'Other' }),
        [],
      ],
      [
        'a changed text of an internal profile',
        {},
        (team) => save(team, { content: EMPLOYEE_VERSION }),
        [],
      ],
      ['a replaced word of an internal profile', {}, replace, []],
      [
        'an internal copy',
        { visibility: SHARED },
        ({ manager, path }) =>
          manager.send('post', `${path}/duplicate`, {}).expect(201),
        [],
      ],
    ])('tell the employee of %s only', async (_, sharing, act, expected) => {
      const team = await newTeam(sharing);

      await act(team);
      // It could be shown to them later, with what was told before
      await prisma.profileData.updateMany({
        where: { organizationId: team.organizationId },
        data: { visibility: SHARED },
      });

      expect(await types(team.ada)).toEqual(expected);
      expect(await types(team.owner)).toEqual([]);
    });

    it('keep the project of the company from the employee', async () => {
      const { ada, owner, path } = await newTeam({
        visibility: SHARED,
        project: 'Globex',
      });
      const list = async (person: Person, query = '') => {
        const { body } = await person
          .send('get', `/api/profile-data?${query}`)
          .expect(200);
        return (body as { items: { project: string }[] }).items.map(
          ({ project }) => project,
        );
      };

      expect(await list(owner, 'q=glob')).toEqual(['Globex']);
      expect(await list(ada, 'group=project')).toEqual(['']);
      expect(await list(ada, 'q=glob')).toEqual([]);
      const { body } = await ada.send('get', path).expect(200);
      expect(body).toMatchObject({ title: 'CV', project: '' });
    });
  });

  it('are told page by page, with the number of new ones on all pages', async () => {
    const { owner, organizationId } = await newTeam();
    const { userId } = owner;
    // Told in one moment, as when many profiles are changed at once
    const createdAt = new Date();
    for (const title of ['a', 'b', 'c', 'd', 'e']) {
      const { id: profileDataId } = await prisma.profileData.create({
        data: { title, content: {}, createdById: userId, organizationId },
      });
      const type = 'REVISION_PROPOSED';
      const data = { userId, type, profileDataId, createdAt } as const;
      await prisma.notification.create({ data });
    }

    const page = async (cursor?: string) =>
      (
        await owner
          .send(
            'get',
            `/api/notifications?limit=2${cursor ? `&cursor=${cursor}` : ''}`,
          )
          .expect(200)
      ).body as NotificationListDto;
    const first = await page();
    expect(first).toMatchObject({ unread: 5 });
    await owner
      .send('post', '/api/notifications/read', {
        ids: first.items.map(({ id }) => id),
      })
      .expect(204);
    const second = await page(first.nextCursor!);
    expect(second).toMatchObject({ unread: 3 });
    const third = await page(second.nextCursor!);
    expect(third.nextCursor).toBeNull();
    const titles = [first, second, third].flatMap(({ items }) =>
      items.map(({ profile }) => profile.title),
    );
    expect(titles.sort()).toEqual(['a', 'b', 'c', 'd', 'e']);
    await owner.send('get', '/api/notifications?cursor=nonsense').expect(400);
  });

  it('are off with the companies', async () => {
    const { ada, path } = await newTeam();
    process.env.COMPANIES_ENABLED = 'false';
    try {
      await ada.send('get', `${path}/revision`).expect(404);
      await ada.send('get', '/api/notifications').expect(404);
    } finally {
      process.env.COMPANIES_ENABLED = 'true';
    }
  });
});
