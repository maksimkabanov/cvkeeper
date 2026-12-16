import { createHmac, generateKeyPairSync } from 'node:crypto';
import { INestApplication } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { sign } from 'jsonwebtoken';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../app.module';
import { configureApp } from '../configure-app';
import { PrismaService } from '../prisma.service';
import { PERSONAL_PROFILE_LIMIT } from './profile-limit';
import { JSON_RESUME_LIMITS } from './dto/json-resume.dto';

/**
 * HTTP-level tests that boot the real AppModule (routing, auth guard,
 * validation) with an in-memory Prisma replacement, so they run in CI
 * without a database.
 */

function rsaKeyPair() {
  return generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  });
}

// Stands in for the auth service: the test signs with the private key, the
// app under test only gets the public key.
const keys = rsaKeyPair();
const otherKeys = rsaKeyPair();

const base64url = (value: string | Buffer) =>
  Buffer.from(value).toString('base64url');

/** Builds a token by hand, for algorithms jsonwebtoken refuses to sign with. */
function handMadeToken(
  header: Record<string, string>,
  payload: Record<string, unknown>,
  signature: (signingInput: string) => string,
) {
  const signingInput = `${base64url(JSON.stringify(header))}.${base64url(
    JSON.stringify(payload),
  )}`;
  return `${signingInput}.${signature(signingInput)}`;
}

const validPayload = () => ({
  sub: 'user-a',
  email: 'user-a@example.com',
  exp: Math.floor(Date.now() / 1000) + 300,
});

type OrgRow = {
  id: string;
  name: string;
  type: 'PERSONAL' | 'COMPANY';
  personalOwnerId: string | null;
  createdAt: Date;
  updatedAt: Date;
};

type MembershipRow = {
  orgId: string;
  userId: string;
  role: 'OWNER' | 'ADMIN' | 'MEMBER';
  createdAt: Date;
};

type ProfileRow = {
  id: string;
  title: string;
  project: string;
  content: unknown;
  orgId: string;
  createdById: string;
  createdAt: Date;
  updatedAt: Date;
};

type ResumeRow = {
  id: string;
  title: string;
  profileDataId: string;
  templateId: string;
  settings: unknown;
  orgId: string;
  createdById: string;
  createdAt: Date;
  updatedAt: Date;
};

const matches = <T extends object>(row: T, where: Partial<T>) =>
  Object.entries(where).every(([key, value]) => row[key as keyof T] === value);

type Keyset = { updatedAt: Date; id: string };

/** Newest first, as every list query orders: `updatedAt desc, id desc`. */
const byListOrder = (a: Keyset, b: Keyset) =>
  b.updatedAt.getTime() - a.updatedAt.getTime() || b.id.localeCompare(a.id);

const isAfter = (row: Keyset, after: Keyset) => byListOrder(after, row) < 0;

/** Rows of an org after a cursor, in list order, at most `take` of them. */
function pageOf<T extends Keyset & { orgId: string }>(
  rows: T[],
  orgId: string,
  after: Keyset | undefined,
  take: number,
) {
  return rows
    .filter((row) => row.orgId === orgId && (!after || isAfter(row, after)))
    .sort(byListOrder)
    .slice(0, take);
}

/** Reads the keyset back out of the `OR` that `afterCursor` builds. */
const keysetOf = (where: {
  OR?: [unknown, { updatedAt: Date; id: { lt: string } }];
}) => where.OR && { updatedAt: where.OR[1].updatedAt, id: where.OR[1].id.lt };

const SECTIONS = [
  'skills',
  'work',
  'projects',
  'education',
  'languages',
  'certificates',
  'awards',
  'volunteer',
  'publications',
  'interests',
  'references',
];

/** What the summary SQL computes from a document, done in JavaScript. */
function summaryOf(row: ProfileRow) {
  const content = (row.content ?? {}) as Record<string, unknown> & {
    basics?: { name?: string; label?: string; image?: string };
  };
  const image = content.basics?.image ?? null;
  const items = (section: string) => {
    const value = content[section];
    return Array.isArray(value) ? (value as Record<string, unknown>[]) : [];
  };
  return {
    id: row.id,
    title: row.title,
    project: row.project,
    updatedAt: row.updatedAt,
    name: content.basics?.name ?? null,
    label: content.basics?.label ?? null,
    imageLink: image?.startsWith('data:') ? null : image,
    hasPhoto: image?.startsWith('data:') ?? false,
    sectionCounts: Object.fromEntries(
      SECTIONS.map((section) => [
        section,
        section === 'projects'
          ? items(section).filter((project) => !('workId' in project)).length
          : items(section).length,
      ]),
    ),
  };
}

/** Implements just the Prisma calls the api makes, over in-memory arrays. */
function createInMemoryPrisma() {
  let orgs: OrgRow[] = [];
  let memberships: MembershipRow[] = [];
  let profiles: ProfileRow[] = [];
  let resumes: ResumeRow[] = [];
  let deletedUsers: string[] = [];
  let nextId = 1;

  const findOrg = (where: Partial<OrgRow>) =>
    orgs.find((org) => matches(org, where)) ?? null;

  const client = {
    /** Runs the callback on the same arrays; puts the profiles back if it fails. */
    $transaction: async <T>(run: (tx: unknown) => Promise<T>): Promise<T> => {
      const before = profiles.map((row) => ({ ...row }));
      try {
        return await run(client);
      } catch (error) {
        profiles = before;
        throw error;
      }
    },
    reset: () => {
      orgs = [];
      memberships = [];
      profiles = [];
      resumes = [];
      deletedUsers = [];
      nextId = 1;
    },
    /** Test setup helper: a company organization with the given members. */
    seedCompany: (memberIds: string[]) => {
      const now = new Date();
      const org: OrgRow = {
        id: `org-${nextId++}`,
        name: 'Acme Outsourcing',
        type: 'COMPANY',
        personalOwnerId: null,
        createdAt: now,
        updatedAt: now,
      };
      orgs.push(org);
      memberIds.forEach((userId, index) =>
        memberships.push({
          orgId: org.id,
          userId,
          role: index === 0 ? 'OWNER' : 'MEMBER',
          createdAt: now,
        }),
      );
      return org.id;
    },
    /** Only the per-user lock of the organizations service. */
    $executeRaw: () => Promise.resolve(1),
    deletedUser: {
      findUnique: ({ where }: { where: { userId: string } }) =>
        Promise.resolve(deletedUsers.includes(where.userId) ? where : null),
      upsert: ({ where }: { where: { userId: string } }) => {
        if (!deletedUsers.includes(where.userId)) {
          deletedUsers.push(where.userId);
        }
        return Promise.resolve(where);
      },
    },
    organization: {
      /** Cascades to everything the organization owns, as the schema does. */
      deleteMany: ({ where }: { where: Partial<OrgRow> }) => {
        const gone = orgs.filter((org) => matches(org, where));
        const stays = (row: { orgId: string }) =>
          !gone.some((org) => org.id === row.orgId);
        orgs = orgs.filter((org) => !gone.includes(org));
        memberships = memberships.filter(stays);
        profiles = profiles.filter(stays);
        resumes = resumes.filter(stays);
        return Promise.resolve({ count: gone.length });
      },
      findUnique: ({ where }: { where: Partial<OrgRow> }) =>
        Promise.resolve(findOrg(where)),
      findUniqueOrThrow: ({ where }: { where: Partial<OrgRow> }) =>
        Promise.resolve(findOrg(where)!),
      create: ({
        data: { memberships: nested, ...data },
      }: {
        data: Omit<OrgRow, 'id' | 'createdAt' | 'updatedAt'> & {
          memberships: {
            create: Pick<MembershipRow, 'userId' | 'role'>;
          };
        };
      }) => {
        const now = new Date();
        const org = {
          ...data,
          id: `org-${nextId++}`,
          createdAt: now,
          updatedAt: now,
        };
        orgs.push(org);
        memberships.push({ ...nested.create, orgId: org.id, createdAt: now });
        return Promise.resolve(org);
      },
    },
    membership: {
      deleteMany: ({ where }: { where: Partial<MembershipRow> }) => {
        memberships = memberships.filter((m) => !matches(m, where));
        return Promise.resolve({ count: 0 });
      },
      findUnique: ({
        where: { orgId_userId },
      }: {
        where: { orgId_userId: { orgId: string; userId: string } };
      }) =>
        Promise.resolve(
          memberships.find((m) => matches(m, orgId_userId)) ?? null,
        ),
      findMany: ({ where }: { where: { userId: string } }) =>
        Promise.resolve(
          memberships
            .filter((m) => matches(m, where))
            .map(({ role, orgId }) => {
              const { id, name, type } = findOrg({ id: orgId })!;
              return { role, organization: { id, name, type } };
            }),
        ),
    },
    /**
     * The profile data summary query, read from its parameters in order:
     * orgId, then the text pattern for title and project (with ILIKE), then the cursor's
     * updatedAt and id, then the row count.
     */
    $queryRaw: ({ sql, values }: { sql: string; values: unknown[] }) => {
      const rest = [...values];
      const orgId = rest.shift() as string;
      const take = rest.pop() as number;
      const pattern = sql.includes('ILIKE')
        ? (rest.splice(0, 2)[0] as string)
        : '';
      const after =
        rest.length === 2
          ? { updatedAt: rest[0] as Date, id: rest[1] as string }
          : undefined;
      const needle = pattern.slice(1, -1).replace(/\\(.)/g, '$1').toLowerCase();
      return Promise.resolve(
        pageOf(
          profiles.filter((row) =>
            [row.title, row.project].some((text) =>
              text.toLowerCase().includes(needle),
            ),
          ),
          orgId,
          after,
          take,
        ).map(summaryOf),
      );
    },
    profileData: {
      create: ({
        data,
      }: {
        data: Omit<ProfileRow, 'id' | 'project' | 'createdAt' | 'updatedAt'> & {
          project?: string;
        };
      }) => {
        const now = new Date();
        const row = {
          ...data,
          project: data.project ?? '',
          id: `pd-${nextId++}`,
          createdAt: now,
          updatedAt: now,
        };
        profiles.push(row);
        return Promise.resolve(row);
      },
      count: ({ where }: { where: Partial<ProfileRow> }) =>
        Promise.resolve(profiles.filter((row) => matches(row, where)).length),
      findFirst: ({ where }: { where: Partial<ProfileRow> }) =>
        Promise.resolve(profiles.find((row) => matches(row, where)) ?? null),
      /** Either a batch of an org in list order, or the rows with given ids. */
      findMany: ({
        where,
        take,
      }: {
        where: {
          orgId: string;
          id?: { in: string[] };
          OR?: [unknown, { updatedAt: Date; id: { lt: string } }];
        };
        take?: number;
      }) =>
        Promise.resolve(
          pageOf(
            profiles.filter((row) => where.id?.in.includes(row.id) ?? true),
            where.orgId,
            keysetOf(where),
            take ?? profiles.length,
          ).map((row) => ({ ...row })),
        ),
      updateMany: ({
        where,
        data,
      }: {
        where: { id: string; orgId: string; updatedAt: Date };
        data: Partial<ProfileRow>;
      }) => {
        const row = profiles.find(
          (r) =>
            r.id === where.id &&
            r.orgId === where.orgId &&
            r.updatedAt.getTime() === where.updatedAt.getTime(),
        );
        if (row) Object.assign(row, data, { updatedAt: new Date() });
        return Promise.resolve({ count: row ? 1 : 0 });
      },
      updateManyAndReturn: ({
        where,
        data,
      }: {
        where: { id: string; orgId: string; updatedAt?: Date };
        data: Partial<ProfileRow>;
      }) => {
        const row = profiles.find(
          (r) =>
            r.id === where.id &&
            r.orgId === where.orgId &&
            (where.updatedAt === undefined ||
              r.updatedAt.getTime() === where.updatedAt.getTime()),
        );
        if (!row) return Promise.resolve([]);
        // A later version even within the same millisecond
        const updatedAt = new Date(
          Math.max(Date.now(), row.updatedAt.getTime() + 1),
        );
        Object.assign(row, data, { updatedAt });
        return Promise.resolve([{ ...row }]);
      },
      delete: ({ where }: { where: { id: string } }) => {
        const row = profiles.find((r) => r.id === where.id)!;
        profiles = profiles.filter((r) => r.id !== where.id);
        return Promise.resolve(row);
      },
    },
    resume: {
      create: ({
        data,
      }: {
        data: Omit<ResumeRow, 'id' | 'createdAt' | 'updatedAt'>;
      }) => {
        const now = new Date();
        const row = {
          ...data,
          id: `rs-${nextId++}`,
          createdAt: now,
          updatedAt: now,
        };
        resumes.push(row);
        return Promise.resolve(row);
      },
      findMany: ({
        where,
        take,
        select,
      }: {
        where: {
          orgId: string;
          OR?: [unknown, { updatedAt: Date; id: { lt: string } }];
        };
        take: number;
        select: Record<string, unknown>;
      }) =>
        Promise.resolve(
          pageOf(resumes, where.orgId, keysetOf(where), take).map((row) => {
            const full: Record<string, unknown> = {
              ...row,
              profileData: {
                title: profiles.find((p) => p.id === row.profileDataId)!.title,
              },
            };
            // Only the selected fields, as Prisma returns them.
            return Object.fromEntries(
              Object.keys(select).map((field) => [field, full[field]]),
            );
          }),
        ),
      findFirst: ({ where }: { where: Partial<ResumeRow> }) =>
        Promise.resolve(resumes.find((row) => matches(row, where)) ?? null),
      count: ({ where }: { where: Partial<ResumeRow> }) =>
        Promise.resolve(resumes.filter((row) => matches(row, where)).length),
      update: ({
        where,
        data,
      }: {
        where: { id: string };
        data: Partial<ResumeRow>;
      }) => {
        const row = resumes.find((r) => r.id === where.id)!;
        Object.assign(row, data, { updatedAt: new Date() });
        return Promise.resolve(row);
      },
      delete: ({ where }: { where: { id: string } }) => {
        const row = resumes.find((r) => r.id === where.id)!;
        resumes = resumes.filter((r) => r.id !== where.id);
        return Promise.resolve(row);
      },
    },
  };
  return client;
}

const tokenFor = (userId: string) =>
  sign({ sub: userId, email: `${userId}@example.com` }, keys.privateKey, {
    algorithm: 'RS256',
    expiresIn: '5m',
  });

describe('organizations, profile-data and resumes HTTP API', () => {
  let app: INestApplication<App>;
  const prisma = createInMemoryPrisma();
  const previousSecrets = {
    JWT_PUBLIC_KEY: process.env.JWT_PUBLIC_KEY,
    JWT_PRIVATE_KEY: process.env.JWT_PRIVATE_KEY,
    JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET,
  };

  beforeAll(async () => {
    // api verifies tokens and must start with the public key alone.
    process.env.JWT_PUBLIC_KEY = keys.publicKey;
    delete process.env.JWT_PRIVATE_KEY;
    delete process.env.JWT_REFRESH_SECRET;

    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue(prisma)
      .compile();

    app = configureApp(
      moduleRef.createNestApplication<NestExpressApplication>(),
    );
    await app.init();
  });

  afterAll(async () => {
    await app.close();
    for (const [name, value] of Object.entries(previousSecrets)) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  });

  beforeEach(() => prisma.reset());

  const asUser = (userId: string) => ({
    Authorization: `Bearer ${tokenFor(userId)}`,
  });

  /** The user's personal organization id, as the frontend would get it. */
  const personalOrgOf = async (userId: string): Promise<string> => {
    const { body } = await request(app.getHttpServer())
      .get('/api/orgs')
      .set(asUser(userId))
      .expect(200);
    return (body as { id: string; type: string }[]).find(
      (org) => org.type === 'PERSONAL',
    )!.id;
  };

  const profilesUrl = (orgId: string) => `/api/orgs/${orgId}/profile-data`;

  const createIn = (orgId: string, userId: string, title = 'Backend CV') =>
    request(app.getHttpServer())
      .post(profilesUrl(orgId))
      .set(asUser(userId))
      .send({ title, content: { basics: { name: 'Jane Doe' } } })
      .expect(201);

  describe('authentication', () => {
    it('rejects requests without a token', async () => {
      await request(app.getHttpServer()).get('/api/orgs').expect(401);
      await request(app.getHttpServer()).get(profilesUrl('org-1')).expect(401);
    });

    const expectRejected = (token: string) =>
      request(app.getHttpServer())
        .get('/api/orgs')
        .set('Authorization', `Bearer ${token}`)
        .expect(401);

    it('rejects a token signed with another private key', async () => {
      await expectRejected(
        sign(validPayload(), otherKeys.privateKey, { algorithm: 'RS256' }),
      );
    });

    it('rejects an HS256 token signed with the public key as the secret', async () => {
      await expectRejected(
        handMadeToken({ alg: 'HS256', typ: 'JWT' }, validPayload(), (input) =>
          createHmac('sha256', keys.publicKey)
            .update(input)
            .digest('base64url'),
        ),
      );
    });

    it('rejects an unsigned token (alg: none)', async () => {
      await expectRejected(
        handMadeToken({ alg: 'none', typ: 'JWT' }, validPayload(), () => ''),
      );
    });

    it('rejects an expired token', async () => {
      await expectRejected(
        sign(
          { ...validPayload(), exp: Math.floor(Date.now() / 1000) - 10 },
          keys.privateKey,
          { algorithm: 'RS256' },
        ),
      );
    });

    it('accepts the access token from the access_token cookie', async () => {
      await request(app.getHttpServer())
        .get('/api/orgs')
        .set('Cookie', `access_token=${tokenFor('user-a')}`)
        .expect(200);
    });
  });

  describe('GET /api/orgs', () => {
    it('creates the personal organization once, with the user as owner', async () => {
      const first = await request(app.getHttpServer())
        .get('/api/orgs')
        .set(asUser('user-a'))
        .expect(200);
      const second = await request(app.getHttpServer())
        .get('/api/orgs')
        .set(asUser('user-a'))
        .expect(200);

      expect(first.body).toEqual([
        {
          id: expect.any(String),
          name: 'Personal',
          type: 'PERSONAL',
          role: 'OWNER',
        },
      ]);
      expect(second.body).toEqual(first.body);
    });

    it('lists company organizations the user is a member of', async () => {
      const companyId = prisma.seedCompany(['user-a', 'user-b']);

      const { body } = await request(app.getHttpServer())
        .get('/api/orgs')
        .set(asUser('user-b'))
        .expect(200);

      expect(body).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ type: 'PERSONAL', role: 'OWNER' }),
          expect.objectContaining({
            id: companyId,
            type: 'COMPANY',
            role: 'MEMBER',
          }),
        ]),
      );
    });

    it('gives different users different personal organizations', async () => {
      expect(await personalOrgOf('user-a')).not.toBe(
        await personalOrgOf('user-b'),
      );
    });
  });

  describe('DELETE /internal/user-data', () => {
    const deletionToken = (
      userId: string,
      { audience = 'account-deletion', key = keys.privateKey } = {},
    ) =>
      sign({}, key, {
        algorithm: 'RS256',
        subject: userId,
        audience,
        expiresIn: '1m',
      });
    const deleteWith = (token: string) =>
      request(app.getHttpServer())
        .delete('/internal/user-data')
        .set('Authorization', `Bearer ${token}`);

    it('deletes only the data of the user, and may be repeated', async () => {
      const orgA = await personalOrgOf('user-a');
      const orgB = await personalOrgOf('user-b');
      await createIn(orgA, 'user-a');
      await createIn(orgB, 'user-b');
      const companyId = prisma.seedCompany(['user-b', 'user-a']);
      await createIn(companyId, 'user-a');

      await deleteWith(deletionToken('user-a')).expect(204);
      await deleteWith(deletionToken('user-a')).expect(204);

      for (const orgId of [orgA, companyId]) {
        await request(app.getHttpServer())
          .get(profilesUrl(orgId))
          .set(asUser('user-a'))
          .expect(404);
      }
      // The other user's profile and the company's one stay
      for (const orgId of [orgB, companyId]) {
        const { body } = await request(app.getHttpServer())
          .get(profilesUrl(orgId))
          .set(asUser('user-b'))
          .expect(200);
        expect(body.items).toHaveLength(1);
      }
    });

    it('keeps a still valid access token from creating the organization again', async () => {
      await personalOrgOf('user-a');
      await deleteWith(deletionToken('user-a')).expect(204);

      await request(app.getHttpServer())
        .get('/api/orgs')
        .set(asUser('user-a'))
        .expect(401);
    });

    it('takes neither an access token nor a token for something else', async () => {
      await deleteWith(tokenFor('user-a')).expect(401);
      await deleteWith(deletionToken('user-a', { audience: 'other' })).expect(
        401,
      );
      await deleteWith(
        deletionToken('user-a', { key: otherKeys.privateKey }),
      ).expect(401);
      await request(app.getHttpServer())
        .delete('/internal/user-data')
        .set('Cookie', `access_token=${deletionToken('user-a')}`)
        .expect(401);
    });

    it('does not let the deletion token in as an access token', async () => {
      await request(app.getHttpServer())
        .get('/api/orgs')
        .set('Authorization', `Bearer ${deletionToken('user-a')}`)
        .expect(401);
    });
  });

  describe('profile-data in an organization', () => {
    it('refuses records over the limit until one is deleted', async () => {
      const orgId = await personalOrgOf('user-a');
      const { body: first } = await createIn(orgId, 'user-a');
      for (let i = 1; i < PERSONAL_PROFILE_LIMIT; i++) {
        await createIn(orgId, 'user-a');
      }
      const url = `${profilesUrl(orgId)}/${first.id}`;
      const copy = () =>
        request(app.getHttpServer())
          .post(`${url}/duplicate`)
          .set(asUser('user-a'));

      const { body: refusal } = await copy().expect(403);
      expect(refusal).toMatchObject({
        code: 'LIMIT_REACHED',
        metric: 'profiles',
        limit: PERSONAL_PROFILE_LIMIT,
      });
      // What is there can still be changed.
      await request(app.getHttpServer())
        .patch(url)
        .set(asUser('user-a'))
        .send({ title: 'Renamed' })
        .expect(200);

      await request(app.getHttpServer())
        .delete(url)
        .set(asUser('user-a'))
        .expect(200);
      await createIn(orgId, 'user-a');
    });

    it('creates a record and returns it in the organization list', async () => {
      const orgId = await personalOrgOf('user-a');
      const { body: created } = await createIn(orgId, 'user-a');

      expect(created).toMatchObject({
        title: 'Backend CV',
        content: { basics: { name: 'Jane Doe' } },
        orgId,
        createdById: 'user-a',
      });

      const { body: list } = await request(app.getHttpServer())
        .get(profilesUrl(orgId))
        .set(asUser('user-a'))
        .expect(200);

      expect(list).toEqual({
        items: [
          {
            id: created.id,
            title: 'Backend CV',
            project: '',
            updatedAt: created.updatedAt,
            name: 'Jane Doe',
            label: null,
            imageUrl: null,
            sectionCounts: expect.objectContaining({ work: 0, projects: 0 }),
          },
        ],
        nextCursor: null,
      });
      expect(list.items[0]).not.toHaveProperty('content');
    });

    it('pages the list newest first by cursor', async () => {
      const orgId = await personalOrgOf('user-a');
      const ids: string[] = [];
      for (let index = 0; index < 3; index += 1) {
        const { body } = await createIn(orgId, 'user-a');
        ids.push(body.id);
      }

      const { body: first } = await request(app.getHttpServer())
        .get(profilesUrl(orgId))
        .query({ limit: 2 })
        .set(asUser('user-a'))
        .expect(200);
      const { body: second } = await request(app.getHttpServer())
        .get(profilesUrl(orgId))
        .query({ limit: 2, cursor: first.nextCursor })
        .set(asUser('user-a'))
        .expect(200);

      // Every record exactly once across the pages, none skipped or repeated.
      const seen = [...first.items, ...second.items].map(
        (item: { id: string }) => item.id,
      );
      expect([...seen].sort()).toEqual([...ids].sort());
      expect(first.items).toHaveLength(2);
      expect(second.items).toHaveLength(1);
      expect(second.nextCursor).toBeNull();
    });

    it.each([
      [{ limit: 0 }],
      [{ limit: 101 }],
      [{ limit: 'ten' }],
      [{ cursor: 'not-a-cursor' }],
      [{ unknown: 'x' }],
    ])('rejects list query %j with 400', async (query) => {
      const orgId = await personalOrgOf('user-a');

      await request(app.getHttpServer())
        .get(profilesUrl(orgId))
        .query(query)
        .set(asUser('user-a'))
        .expect(400);
    });

    it('filters the list by title', async () => {
      const orgId = await personalOrgOf('user-a');
      await createIn(orgId, 'user-a');
      const { body: other } = await request(app.getHttpServer())
        .post(profilesUrl(orgId))
        .set(asUser('user-a'))
        .send({ title: 'Frontend 100% CV', content: {} })
        .expect(201);

      const { body: list } = await request(app.getHttpServer())
        .get(profilesUrl(orgId))
        .query({ q: '100%' })
        .set(asUser('user-a'))
        .expect(200);

      const items = list.items as { id: string }[];
      expect(items.map((item) => item.id)).toEqual([other.id]);
    });

    it('stores the project, finds by it and clears it', async () => {
      const orgId = await personalOrgOf('user-a');
      await createIn(orgId, 'user-a');
      const { body: aimed } = await request(app.getHttpServer())
        .post(profilesUrl(orgId))
        .set(asUser('user-a'))
        .send({ title: 'CV', project: 'Acme payments', content: {} })
        .expect(201);

      const { body: list } = await request(app.getHttpServer())
        .get(profilesUrl(orgId))
        .query({ q: 'acme' })
        .set(asUser('user-a'))
        .expect(200);
      expect(list.items).toEqual([
        expect.objectContaining({ id: aimed.id, project: 'Acme payments' }),
      ]);

      const { body: cleared } = await request(app.getHttpServer())
        .patch(`${profilesUrl(orgId)}/${aimed.id}`)
        .set(asUser('user-a'))
        .send({ project: '' })
        .expect(200);
      expect(cleared).toMatchObject({ title: 'CV', project: '' });
    });

    it.each([[null], ['x'.repeat(201)]])(
      'rejects project %j with 400',
      async (project) => {
        const orgId = await personalOrgOf('user-a');

        await request(app.getHttpServer())
          .post(profilesUrl(orgId))
          .set(asUser('user-a'))
          .send({ title: 'CV', project, content: {} })
          .expect(400);
      },
    );

    it('links an uploaded photo from the list and serves it', async () => {
      const orgId = await personalOrgOf('user-a');
      const png = Buffer.from('fake png bytes');
      const { body: created } = await request(app.getHttpServer())
        .post(profilesUrl(orgId))
        .set(asUser('user-a'))
        .send({
          title: 'With photo',
          content: {
            basics: {
              image: `data:image/png;base64,${png.toString('base64')}`,
            },
          },
        })
        .expect(201);

      const { body: list } = await request(app.getHttpServer())
        .get(profilesUrl(orgId))
        .set(asUser('user-a'))
        .expect(200);
      const { imageUrl } = list.items[0] as { imageUrl: string };
      expect(imageUrl).toBe(
        `${profilesUrl(orgId)}/${created.id}/photo?v=${new Date(created.updatedAt).getTime()}`,
      );

      const photo = await request(app.getHttpServer())
        .get(imageUrl)
        .set(asUser('user-a'))
        .expect(200);
      expect(photo.headers['content-type']).toBe('image/png');
      expect(photo.headers['cache-control']).toContain('immutable');
      expect(photo.body).toEqual(png);

      await request(app.getHttpServer())
        .get(imageUrl)
        .set(asUser('user-b'))
        .expect(404);
    });

    it('answers 404 for the photo of a record without an uploaded one', async () => {
      const orgId = await personalOrgOf('user-a');
      const { body: created } = await createIn(orgId, 'user-a');

      await request(app.getHttpServer())
        .get(`${profilesUrl(orgId)}/${created.id}/photo`)
        .set(asUser('user-a'))
        .expect(404);
    });

    it('rejects an invalid body', async () => {
      const orgId = await personalOrgOf('user-a');
      await request(app.getHttpServer())
        .post(profilesUrl(orgId))
        .set(asUser('user-a'))
        .send({ title: '', content: 'not an object' })
        .expect(400);
    });

    it('rejects owner fields in the body instead of saving them', async () => {
      const orgId = await personalOrgOf('user-a');
      for (const field of ['orgId', 'createdById', 'userId']) {
        await request(app.getHttpServer())
          .post(profilesUrl(orgId))
          .set(asUser('user-a'))
          .send({ title: 'CV', content: {}, [field]: 'user-b' })
          .expect(400);
      }
    });

    it('rejects a field outside JSON Resume deep inside content', async () => {
      const orgId = await personalOrgOf('user-a');
      const { body } = await request(app.getHttpServer())
        .post(profilesUrl(orgId))
        .set(asUser('user-a'))
        .send({
          title: 'CV',
          content: { work: [{ name: 'Acme', salary: 100 }] },
        })
        .expect(400);

      expect(JSON.stringify(body)).toContain(
        'property salary should not exist',
      );
    });

    it('accepts a photo embedded as a data URL beyond the default 100 KB body', async () => {
      const orgId = await personalOrgOf('user-a');
      const prefix = 'data:image/jpeg;base64,';
      const image =
        prefix + 'A'.repeat(JSON_RESUME_LIMITS.imageDataUrl - prefix.length);

      const { body } = await request(app.getHttpServer())
        .post(profilesUrl(orgId))
        .set(asUser('user-a'))
        .send({ title: 'CV', content: { basics: { image } } })
        .expect(201);

      expect(body.content.basics.image).toBe(image);
    });

    it('rejects a body over the size limit with 413', async () => {
      const orgId = await personalOrgOf('user-a');
      await request(app.getHttpServer())
        .post(profilesUrl(orgId))
        .set(asUser('user-a'))
        .send({ title: 'CV', content: { padding: 'x'.repeat(1_100_000) } })
        .expect(413);
    });

    it('stores only the given JSON Resume fields', async () => {
      const orgId = await personalOrgOf('user-a');
      const content = {
        basics: { name: 'Jane Doe', location: { countryCode: 'ES' } },
        work: [{ name: 'Acme', startDate: '2024-05' }],
      };

      const { body } = await request(app.getHttpServer())
        .post(profilesUrl(orgId))
        .set(asUser('user-a'))
        .send({ title: 'CV', content })
        .expect(201);

      expect(body.content).toEqual(content);
    });

    it('replaces content as a whole on update', async () => {
      const orgId = await personalOrgOf('user-a');
      const { body: created } = await createIn(orgId, 'user-a');

      const { body: updated } = await request(app.getHttpServer())
        .patch(`${profilesUrl(orgId)}/${created.id}`)
        .set(asUser('user-a'))
        .send({ content: { skills: [{ name: 'TypeScript' }] } })
        .expect(200);

      expect(updated.content).toEqual({ skills: [{ name: 'TypeScript' }] });
    });

    it('duplicates a record within the organization', async () => {
      const companyId = prisma.seedCompany(['user-a', 'user-b']);
      const { body: source } = await createIn(companyId, 'user-a');

      const { body: copy } = await request(app.getHttpServer())
        .post(`${profilesUrl(companyId)}/${source.id}/duplicate`)
        .set(asUser('user-b'))
        .expect(201);

      expect(copy).toMatchObject({
        title: 'Backend CV (copy)',
        content: source.content,
        orgId: companyId,
        createdById: 'user-b',
      });
      expect(copy.id).not.toBe(source.id);

      const { body: list } = await request(app.getHttpServer())
        .get(profilesUrl(companyId))
        .set(asUser('user-a'))
        .expect(200);
      expect(list.items).toHaveLength(2);
    });

    it('names a copy as asked', async () => {
      const orgId = await personalOrgOf('user-a');
      const { body: source } = await createIn(orgId, 'user-a');
      const duplicate = (names: object) =>
        request(app.getHttpServer())
          .post(`${profilesUrl(orgId)}/${source.id}/duplicate`)
          .set(asUser('user-a'))
          .send(names);

      const { body: copy } = await duplicate({
        title: 'Backend CV 2',
        project: 'Acme',
      }).expect(201);
      expect(copy).toMatchObject({
        title: 'Backend CV 2',
        project: 'Acme',
        content: source.content,
      });
      await duplicate({ title: '' }).expect(400);
      await duplicate({ content: {} }).expect(400);
    });

    it('does not duplicate a record of another organization', async () => {
      const orgA = await personalOrgOf('user-a');
      const orgB = await personalOrgOf('user-b');
      const { body: created } = await createIn(orgA, 'user-a');

      await request(app.getHttpServer())
        .post(`${profilesUrl(orgA)}/${created.id}/duplicate`)
        .set(asUser('user-b'))
        .expect(404);
      await request(app.getHttpServer())
        .post(`${profilesUrl(orgB)}/${created.id}/duplicate`)
        .set(asUser('user-b'))
        .expect(404);
    });

    it('updates only the provided fields', async () => {
      const orgId = await personalOrgOf('user-a');
      const { body: created } = await createIn(orgId, 'user-a');

      const { body: updated } = await request(app.getHttpServer())
        .patch(`${profilesUrl(orgId)}/${created.id}`)
        .set(asUser('user-a'))
        .send({ title: 'Renamed' })
        .expect(200);

      expect(updated).toMatchObject({
        title: 'Renamed',
        content: { basics: { name: 'Jane Doe' } },
      });
    });

    describe('saving the version it started from', () => {
      const save = (orgId: string, id: string, body: object) =>
        request(app.getHttpServer())
          .patch(`${profilesUrl(orgId)}/${id}`)
          .set(asUser('user-a'))
          .send(body);
      const named = (name: string) => ({ content: { basics: { name } } });
      const stored = async (orgId: string, id: string) => {
        const { body } = await request(app.getHttpServer())
          .get(`${profilesUrl(orgId)}/${id}`)
          .set(asUser('user-a'))
          .expect(200);
        return body as { content: unknown; updatedAt: string };
      };

      it('saves one version after another', async () => {
        const orgId = await personalOrgOf('user-a');
        const { body: created } = await createIn(orgId, 'user-a');

        const { body: first } = await save(orgId, created.id, {
          ...named('First'),
          updatedAt: created.updatedAt,
        }).expect(200);
        const { body: second } = await save(orgId, created.id, {
          ...named('Second'),
          updatedAt: first.updatedAt,
        }).expect(200);

        expect(await stored(orgId, created.id)).toEqual(second);
        expect(second).toMatchObject(named('Second'));
      });

      it('answers 409 and changes nothing when the record is newer', async () => {
        const orgId = await personalOrgOf('user-a');
        const { body: created } = await createIn(orgId, 'user-a');
        const { body: newer } = await save(orgId, created.id, {
          ...named('Other tab'),
          updatedAt: created.updatedAt,
        }).expect(200);

        await save(orgId, created.id, {
          title: 'Stale',
          ...named('Stale'),
          updatedAt: created.updatedAt,
        }).expect(409);

        expect(await stored(orgId, created.id)).toEqual(newer);
      });

      it('overwrites the newer record when its version is named', async () => {
        const orgId = await personalOrgOf('user-a');
        const { body: created } = await createIn(orgId, 'user-a');
        await save(orgId, created.id, named('Other tab')).expect(200);

        const { updatedAt } = await stored(orgId, created.id);
        await save(orgId, created.id, { ...named('Mine'), updatedAt }).expect(
          200,
        );

        expect(await stored(orgId, created.id)).toMatchObject(named('Mine'));
      });

      it('lets only one of two saves at once pass', async () => {
        const orgId = await personalOrgOf('user-a');
        const { body: created } = await createIn(orgId, 'user-a');
        const { updatedAt } = created;

        const answers = await Promise.all([
          save(orgId, created.id, { ...named('One'), updatedAt }),
          save(orgId, created.id, { ...named('Two'), updatedAt }),
        ]);

        expect(answers.map(({ status }) => status).sort()).toEqual([200, 409]);
      });

      it('saves without a version, as a workplace loaded before it existed does', async () => {
        const orgId = await personalOrgOf('user-a');
        const { body: created } = await createIn(orgId, 'user-a');
        await save(orgId, created.id, named('Other tab')).expect(200);
        await save(orgId, created.id, named('Old tab')).expect(200);
      });

      it('answers 404 for a record that is gone', async () => {
        const orgId = await personalOrgOf('user-a');
        await save(orgId, 'missing', {
          ...named('Mine'),
          updatedAt: new Date().toISOString(),
        }).expect(404);
      });

      it.each([
        ['null', null],
        ['a number', 1767312000000],
        ['a text that is no date', 'yesterday'],
        ['a day that does not exist', '2026-02-30T00:00:00.000Z'],
        ['a date of another calendar form', '2026-W01'],
      ])('rejects %s as the version', async (_name, updatedAt) => {
        const orgId = await personalOrgOf('user-a');
        const { body: created } = await createIn(orgId, 'user-a');
        await save(orgId, created.id, { title: 'New', updatedAt }).expect(400);
      });
    });

    it('deletes a record', async () => {
      const orgId = await personalOrgOf('user-a');
      const { body: created } = await createIn(orgId, 'user-a');
      const url = `${profilesUrl(orgId)}/${created.id}`;

      await request(app.getHttpServer())
        .delete(url)
        .set(asUser('user-a'))
        .expect(200);
      await request(app.getHttpServer())
        .get(url)
        .set(asUser('user-a'))
        .expect(404);
    });

    it('answers 404 to a user who is not a member of the organization', async () => {
      const orgId = await personalOrgOf('user-a');
      const { body: created } = await createIn(orgId, 'user-a');
      const stranger = asUser('user-b');
      const url = `${profilesUrl(orgId)}/${created.id}`;

      await request(app.getHttpServer())
        .get(profilesUrl(orgId))
        .set(stranger)
        .expect(404);
      await request(app.getHttpServer())
        .post(profilesUrl(orgId))
        .set(stranger)
        .send({ title: 'Planted', content: {} })
        .expect(404);
      await request(app.getHttpServer()).get(url).set(stranger).expect(404);
      await request(app.getHttpServer())
        .patch(url)
        .set(stranger)
        .send({ title: 'Hijacked' })
        .expect(404);
      await request(app.getHttpServer()).delete(url).set(stranger).expect(404);

      const { body: stillThere } = await request(app.getHttpServer())
        .get(url)
        .set(asUser('user-a'))
        .expect(200);
      expect(stillThere.title).toBe('Backend CV');
    });

    it('answers 404 for an organization that does not exist', async () => {
      await request(app.getHttpServer())
        .get(profilesUrl('org-missing'))
        .set(asUser('user-a'))
        .expect(404);
    });

    it('does not reach a record of another organization through own one', async () => {
      const orgA = await personalOrgOf('user-a');
      const orgB = await personalOrgOf('user-b');
      const { body: created } = await createIn(orgA, 'user-a');

      await request(app.getHttpServer())
        .get(`${profilesUrl(orgB)}/${created.id}`)
        .set(asUser('user-b'))
        .expect(404);
      await request(app.getHttpServer())
        .delete(`${profilesUrl(orgB)}/${created.id}`)
        .set(asUser('user-b'))
        .expect(404);
    });

    it('shares records between members of a company organization', async () => {
      const companyId = prisma.seedCompany(['user-a', 'user-b']);
      const { body: created } = await createIn(companyId, 'user-a');

      const { body: list } = await request(app.getHttpServer())
        .get(profilesUrl(companyId))
        .set(asUser('user-b'))
        .expect(200);

      expect(list.items).toEqual([
        expect.objectContaining({ id: created.id, title: created.title }),
      ]);
    });
  });

  describe('resumes in an organization', () => {
    const resumesUrl = (orgId: string) => `/api/orgs/${orgId}/resumes`;

    const createResume = (
      orgId: string,
      userId: string,
      profileDataId: string,
      extra: object = {},
    ) =>
      request(app.getHttpServer())
        .post(resumesUrl(orgId))
        .set(asUser(userId))
        .send({
          title: 'Backend, Acme',
          profileDataId,
          templateId: 'classic',
          ...extra,
        });

    it('creates a resume and lists it', async () => {
      const orgId = await personalOrgOf('user-a');
      const { body: profile } = await createIn(orgId, 'user-a');

      const { body: created } = await createResume(
        orgId,
        'user-a',
        profile.id,
        {
          settings: {
            accentColor: '#0f766e',
            tagStyle: 'pill',
            language: 'ru',
          },
        },
      ).expect(201);

      expect(created).toEqual(
        expect.objectContaining({
          title: 'Backend, Acme',
          profileDataId: profile.id,
          templateId: 'classic',
          settings: {
            accentColor: '#0f766e',
            tagStyle: 'pill',
            language: 'ru',
          },
          orgId,
          createdById: 'user-a',
        }),
      );
      const { body: list } = await request(app.getHttpServer())
        .get(resumesUrl(orgId))
        .set(asUser('user-a'))
        .expect(200);
      expect(list).toEqual({
        items: [
          {
            id: created.id,
            title: created.title,
            templateId: created.templateId,
            accentColor: created.settings.accentColor ?? null,
            updatedAt: created.updatedAt,
            profileDataId: created.profileDataId,
            profileDataTitle: 'Backend CV',
          },
        ],
        nextCursor: null,
      });
    });

    it('stores empty settings when none are given', async () => {
      const orgId = await personalOrgOf('user-a');
      const { body: profile } = await createIn(orgId, 'user-a');

      const { body } = await createResume(orgId, 'user-a', profile.id).expect(
        201,
      );
      expect(body.settings).toEqual({});
    });

    it.each([
      ['an unknown setting', { settings: { font: 'Arial' } }],
      ['a colour that is not #rrggbb', { settings: { accentColor: 'red' } }],
      ['an unknown tag style', { settings: { tagStyle: 'boxed' } }],
      ['an unknown language', { settings: { language: 'de' } }],
      ['a template id with odd characters', { templateId: '../classic' }],
      ['a blank title', { title: '' }],
    ])('rejects %s', async (_name, extra) => {
      const orgId = await personalOrgOf('user-a');
      const { body: profile } = await createIn(orgId, 'user-a');

      await createResume(orgId, 'user-a', profile.id, extra).expect(400);
    });

    it('rejects profile data of another organization', async () => {
      const orgA = await personalOrgOf('user-a');
      const orgB = await personalOrgOf('user-b');
      const { body: foreign } = await createIn(orgB, 'user-b');

      await createResume(orgA, 'user-a', foreign.id).expect(400);
    });

    it('updates the given fields and replaces settings as a whole', async () => {
      const orgId = await personalOrgOf('user-a');
      const { body: profile } = await createIn(orgId, 'user-a');
      const { body: other } = await createIn(orgId, 'user-a', 'Frontend CV');
      const { body: created } = await createResume(
        orgId,
        'user-a',
        profile.id,
        {
          settings: { accentColor: '#0f766e', showPhoto: true },
        },
      ).expect(201);

      const { body: updated } = await request(app.getHttpServer())
        .patch(`${resumesUrl(orgId)}/${created.id}`)
        .set(asUser('user-a'))
        .send({
          profileDataId: other.id,
          templateId: 'simple',
          settings: { showPhoto: true },
        })
        .expect(200);

      expect(updated).toEqual(
        expect.objectContaining({
          title: 'Backend, Acme',
          profileDataId: other.id,
          templateId: 'simple',
          settings: { showPhoto: true },
        }),
      );
    });

    it('duplicates a resume', async () => {
      const orgId = await personalOrgOf('user-a');
      const { body: profile } = await createIn(orgId, 'user-a');
      const { body: created } = await createResume(
        orgId,
        'user-a',
        profile.id,
      ).expect(201);

      const { body: copy } = await request(app.getHttpServer())
        .post(`${resumesUrl(orgId)}/${created.id}/duplicate`)
        .set(asUser('user-a'))
        .expect(201);

      expect(copy).toEqual(
        expect.objectContaining({
          title: 'Backend, Acme (copy)',
          profileDataId: profile.id,
          templateId: 'classic',
        }),
      );
      expect(copy.id).not.toBe(created.id);
    });

    it('keeps profile data a resume shows until the resume is gone', async () => {
      const orgId = await personalOrgOf('user-a');
      const { body: profile } = await createIn(orgId, 'user-a');
      const { body: created } = await createResume(
        orgId,
        'user-a',
        profile.id,
      ).expect(201);

      await request(app.getHttpServer())
        .delete(`${profilesUrl(orgId)}/${profile.id}`)
        .set(asUser('user-a'))
        .expect(409);
      await request(app.getHttpServer())
        .delete(`${resumesUrl(orgId)}/${created.id}`)
        .set(asUser('user-a'))
        .expect(200);
      await request(app.getHttpServer())
        .delete(`${profilesUrl(orgId)}/${profile.id}`)
        .set(asUser('user-a'))
        .expect(200);
    });

    it('does not reach a resume of another organization', async () => {
      const orgA = await personalOrgOf('user-a');
      const orgB = await personalOrgOf('user-b');
      const { body: profile } = await createIn(orgA, 'user-a');
      const { body: created } = await createResume(
        orgA,
        'user-a',
        profile.id,
      ).expect(201);

      await request(app.getHttpServer())
        .get(`${resumesUrl(orgB)}/${created.id}`)
        .set(asUser('user-b'))
        .expect(404);
      await request(app.getHttpServer())
        .get(resumesUrl(orgA))
        .set(asUser('user-b'))
        .expect(404);
    });
  });

  describe('find and replace', () => {
    type Preview = {
      truncated: boolean;
      profiles: {
        id: string;
        title: string;
        updatedAt: string;
        changes: { path: string; invalid: boolean; removal: string | null }[];
      }[];
    };
    const text = { find: 'Microfrontends', replacement: 'Micro-Frontends' };

    const addProfile = async (
      orgId: string,
      userId: string,
      content: object,
    ) => {
      const { body } = await request(app.getHttpServer())
        .post(profilesUrl(orgId))
        .set(asUser(userId))
        .send({ title: 'CV', content })
        .expect(201);
      return (body as { id: string }).id;
    };
    const contentOf = async (orgId: string, userId: string, id: string) => {
      const { body } = await request(app.getHttpServer())
        .get(`${profilesUrl(orgId)}/${id}`)
        .set(asUser(userId))
        .expect(200);
      return (body as { content: unknown }).content;
    };
    const post = (orgId: string, userId: string, path: string, body: object) =>
      request(app.getHttpServer())
        .post(`${profilesUrl(orgId)}/${path}`)
        .set(asUser(userId))
        .send(body);
    const preview = async (orgId: string, userId: string, body: object) =>
      (await post(orgId, userId, 'replace/preview', body).expect(200))
        .body as Preview;
    const chosen = ({ profiles }: Preview) =>
      profiles.map(({ id, updatedAt, changes }) => ({
        id,
        updatedAt,
        paths: changes.map(({ path }) => path),
      }));

    const withSkill = { skills: [{ keywords: ['Microfrontends', 'React'] }] };
    const replacedSkill = {
      skills: [{ keywords: ['Micro-Frontends', 'React'] }],
    };

    it('previews without storing, then replaces in every profile', async () => {
      const orgId = await personalOrgOf('user-a');
      const first = await addProfile(orgId, 'user-a', withSkill);
      const second = await addProfile(orgId, 'user-a', {
        basics: { summary: 'I do microfrontends' },
      });
      await addProfile(orgId, 'user-a', { basics: { name: 'Jane' } });

      const found = await preview(orgId, 'user-a', text);
      expect(found.truncated).toBe(false);
      expect(found.profiles.map(({ id }) => id).sort()).toEqual(
        [first, second].sort(),
      );
      expect(await contentOf(orgId, 'user-a', first)).toEqual(withSkill);

      const { body } = await post(orgId, 'user-a', 'replace', {
        ...text,
        profiles: chosen(found),
      }).expect(200);
      expect(body).toEqual({ profiles: 2, changes: 2 });
      expect(await contentOf(orgId, 'user-a', first)).toEqual(replacedSkill);
      expect(await contentOf(orgId, 'user-a', second)).toEqual({
        basics: { summary: 'I do Micro-Frontends' },
      });
    });

    it('never touches another organization', async () => {
      const mine = await personalOrgOf('user-a');
      const theirs = await personalOrgOf('user-b');
      await addProfile(theirs, 'user-b', withSkill);
      expect((await preview(mine, 'user-a', text)).profiles).toEqual([]);

      const found = await preview(theirs, 'user-b', text);
      const body = { ...text, profiles: chosen(found) };
      await post(mine, 'user-a', 'replace', body).expect(409);
      await post(theirs, 'user-a', 'replace', body).expect(404);
      await post(theirs, 'user-a', 'replace/preview', text).expect(404);
    });

    it('searches only the chosen profiles', async () => {
      const orgId = await personalOrgOf('user-a');
      const first = await addProfile(orgId, 'user-a', withSkill);
      const second = await addProfile(orgId, 'user-a', withSkill);

      const found = await preview(orgId, 'user-a', {
        ...text,
        profileIds: [first],
      });
      expect(found.profiles.map(({ id }) => id)).toEqual([first]);

      await post(orgId, 'user-a', 'replace', {
        ...text,
        profiles: chosen(found),
      }).expect(200);
      expect(await contentOf(orgId, 'user-a', first)).toEqual(replacedSkill);
      expect(await contentOf(orgId, 'user-a', second)).toEqual(withSkill);
    });

    it('reads past the first batch of the chosen profiles', async () => {
      // A company: a personal organization may not have this many.
      const orgId = prisma.seedCompany(['user-a']);
      const profileIds: string[] = [];
      for (let i = 0; i < 25; i++) {
        profileIds.push(await addProfile(orgId, 'user-a', withSkill));
      }
      await addProfile(orgId, 'user-a', withSkill);
      const found = await preview(orgId, 'user-a', { ...text, profileIds });
      expect(found.profiles.map(({ id }) => id).sort()).toEqual(
        [...profileIds].sort(),
      );
    });

    it('answers 404 when a chosen profile is not in the organization', async () => {
      const mine = await personalOrgOf('user-a');
      const theirs = await personalOrgOf('user-b');
      const own = await addProfile(mine, 'user-a', withSkill);
      const foreign = await addProfile(theirs, 'user-b', withSkill);
      for (const other of [foreign, 'unknown']) {
        await post(mine, 'user-a', 'replace/preview', {
          ...text,
          profileIds: [own, other],
        }).expect(404);
      }
    });

    it.each([
      ['an empty list', []],
      ['null', null],
      ['the same id twice', ['a', 'a']],
      ['an empty id', ['']],
      ['a value that is no list', 'a'],
      ['too many ids', Array.from({ length: 101 }, (_, i) => `id-${i}`)],
    ])('rejects %s as the chosen profiles', async (_name, profileIds) => {
      const orgId = await personalOrgOf('user-a');
      await post(orgId, 'user-a', 'replace/preview', {
        ...text,
        profileIds,
      }).expect(400);
    });

    it('changes nothing when one profile changed since the preview', async () => {
      const orgId = await personalOrgOf('user-a');
      const first = await addProfile(orgId, 'user-a', withSkill);
      const second = await addProfile(orgId, 'user-a', withSkill);
      const profiles = chosen(await preview(orgId, 'user-a', text));
      profiles.find(({ id }) => id === second)!.updatedAt =
        '2020-01-01T00:00:00.000Z';

      await post(orgId, 'user-a', 'replace', { ...text, profiles }).expect(409);
      expect(await contentOf(orgId, 'user-a', first)).toEqual(withSkill);
      expect(await contentOf(orgId, 'user-a', second)).toEqual(withSkill);
    });

    it('marks values that would get too long and refuses them', async () => {
      const orgId = await personalOrgOf('user-a');
      const long = `Go ${'x'.repeat(JSON_RESUME_LIMITS.tag - 3)}`;
      await addProfile(orgId, 'user-a', {
        skills: [{ keywords: ['Go', long] }],
      });
      const go = { find: 'Go', replacement: 'Golang' };

      const found = await preview(orgId, 'user-a', go);
      expect(found.profiles[0].changes).toMatchObject([
        { path: 'skills.0.keywords.0', invalid: false },
        { path: 'skills.0.keywords.1', invalid: true },
      ]);
      const [profile] = chosen(found);
      await post(orgId, 'user-a', 'replace', {
        ...go,
        profiles: [profile],
      }).expect(400);
      await post(orgId, 'user-a', 'replace', {
        ...go,
        profiles: [{ ...profile, paths: ['skills.0.keywords.0'] }],
      }).expect(200);
    });

    it('rejects a blank text and paths without a match', async () => {
      const orgId = await personalOrgOf('user-a');
      await addProfile(orgId, 'user-a', withSkill);
      await post(orgId, 'user-a', 'replace/preview', {
        ...text,
        find: '  ',
      }).expect(400);
      const [profile] = chosen(await preview(orgId, 'user-a', text));
      await post(orgId, 'user-a', 'replace', {
        ...text,
        profiles: [{ ...profile, paths: ['skills.0.keywords.1'] }],
      }).expect(400);
      await post(orgId, 'user-a', 'replace', { ...text, profiles: [] }).expect(
        400,
      );
    });

    it('reads past the first batch and says when there is more', async () => {
      // A company: a personal organization may not have this many.
      const orgId = prisma.seedCompany(['user-a']);
      for (let i = 0; i < 25; i++) await addProfile(orgId, 'user-a', withSkill);
      const some = await preview(orgId, 'user-a', text);
      expect(some.profiles).toHaveLength(25);
      expect(some.truncated).toBe(false);

      for (let i = 0; i < 11; i++) {
        await addProfile(orgId, 'user-a', {
          work: [{ keywords: Array<string>(50).fill('Microfrontends') }],
        });
      }
      const many = await preview(orgId, 'user-a', text);
      expect(many.truncated).toBe(true);
      expect(many.profiles.flatMap(({ changes }) => changes)).toHaveLength(500);
    });
  });
});
