import { randomBytes } from 'node:crypto';
import { Test } from '@nestjs/testing';
import { RendererClient } from '../src/prints/renderer-client';
import { AccessModule } from '../src/access/access.module';
import { ProfileAccess } from '../src/access/profile-access';
import { EntitlementsModule } from '../src/entitlements/entitlements.module';
import { Prisma } from '../src/generated/client';
import { PAGE_LIMIT_DEFAULT } from '../src/pagination/pagination';
import { PrismaModule } from '../src/prisma.module';
import { PrismaService } from '../src/prisma.service';
import {
  ProfileDataService,
  summaryQuery,
  type SummaryRow,
} from '../src/profile-data/profile-data.service';
import { UsersModule } from '../src/users/users.module';

const PHOTO = 'data:image/png;base64,iVBORw0KGgo=';
/** What the list reads out of the documents, against a real Postgres. */
describe('summaries of profiles (e2e)', () => {
  const run = `e2e-summary-${process.pid}-${Date.now()}`;
  const userId = `${run}-user`;
  const otherId = `${run}-other`;
  const createdAt = new Date('2026-01-01T00:00:00.000Z');
  const updatedAt = new Date('2026-01-02T00:00:00.000Z');
  let close: () => Promise<void>;
  let prisma: PrismaService;
  let service: ProfileDataService;

  const add = (
    title: string,
    content: object = {},
    { project = '', createdById = userId, isMain = false } = {},
  ) =>
    prisma.profileData.create({
      data: {
        title,
        project,
        content,
        createdById,
        createdAt,
        updatedAt,
        isMain,
      },
    });

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [PrismaModule, AccessModule, EntitlementsModule, UsersModule],
      providers: [ProfileDataService, RendererClient],
    }).compile();
    await moduleRef.init();
    close = () => moduleRef.close();
    prisma = moduleRef.get(PrismaService);
    service = moduleRef.get(ProfileDataService);
    await prisma.user.createMany({ data: [{ id: userId }, { id: otherId }] });
  });

  afterEach(async () => {
    await prisma.profileData.deleteMany({
      where: { createdById: { in: [userId, otherId] } },
    });
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { id: { in: [userId, otherId] } } });
    await close();
  });

  it('takes the fields of a card from the document', async () => {
    const { id } = await add(
      'Backend CV',
      {
        basics: {
          name: 'Jane Doe',
          label: 'Engineer',
          image: 'https://example.com/me.png',
          summary: ' \n Ten years of Go\t',
        },
        work: [
          { id: 'w1', name: 'Globex', position: 'Lead' },
          { id: 'w2', name: 'Acme', position: 'Developer' },
        ],
        projects: [{ name: 'At Globex', workId: 'w1' }, { name: 'Own' }],
        skills: [{ name: 'Go' }, { name: 'SQL' }, { name: 'Rust' }],
      },
      { project: 'Initech' },
    );
    const card = {
      id,
      title: 'Backend CV',
      project: 'Initech',
      isMain: false,
      createdAt,
      updatedAt,
      employee: null,
      visibility: 'INTERNAL',
      employeeAccess: 'READ',
      hasRevision: false,
      isShared: false,
      editsReady: false,
      name: 'Jane Doe',
      label: 'Engineer',
      imageUrl: 'https://example.com/me.png',
      summary: 'Ten years of Go',
      workPosition: 'Lead',
      workName: 'Globex',
    };

    for (const query of [{}, { group: 'label' as const }]) {
      await expect(service.findPage(userId, query)).resolves.toEqual({
        items: [card],
        nextCursor: null,
      });
    }
  });

  it.each([
    ['an empty document', {}],
    ['blank texts and empty lists', { basics: { summary: ' \n' }, work: [] }],
  ])('has nulls for %s', async (_name, content) => {
    await add('CV', content);

    const { items } = await service.findPage(userId, {});

    expect(items).toEqual([
      expect.objectContaining({
        name: null,
        label: null,
        imageUrl: null,
        summary: null,
        workPosition: null,
        workName: null,
      }),
    ]);
  });

  it('cuts a long text by whole characters', async () => {
    await add('CV', { basics: { summary: '🚀'.repeat(300) } });

    const { items } = await service.findPage(userId, {});

    expect(items[0].summary).toBe('🚀'.repeat(200));
  });

  it('gives a link to an uploaded photo, which stays in the database', async () => {
    const { id } = await add('CV', { basics: { image: PHOTO } });

    const { items } = await service.findPage(userId, {});
    expect(items[0].imageUrl).toBe(
      `/api/profile-data/${id}/photo?v=${updatedAt.getTime()}`,
    );

    // The list would look the same if the query read the photo, only slower
    const rows = await prisma.$queryRaw<SummaryRow[]>(
      summaryQuery(
        await new ProfileAccess(prisma).readableSql(userId),
        userId,
        1,
        undefined,
        undefined,
        { sort: 'updated_desc' },
      ),
    );
    expect(rows).toHaveLength(1);
    expect(JSON.stringify(rows)).not.toContain('data:');
  });

  it.each([
    { sort: 'updated_desc' as const },
    { sort: 'title_asc' as const },
    { sort: 'updated_desc' as const, group: 'project' as const },
  ])('unpacks the documents of the page only: %j', async (arrangement) => {
    const PROFILES = 20;
    // Random, as a photo that compresses well would take no room
    const image = `data:image/png;base64,${randomBytes(150_000).toString('base64')}`;
    await prisma.profileData.createMany({
      data: Array.from({ length: PROFILES }, (_, index) => ({
        title: `CV ${index}`,
        content: { basics: { image } },
        createdById: userId,
      })),
    });
    const [{ blocks }] = await prisma.$queryRaw<{ blocks: number }[]>`
      SELECT (sum(pg_column_size(content)) / 8192)::int AS blocks
      FROM "ProfileData" WHERE "createdById" = ${userId}`;

    const query = summaryQuery(
      await new ProfileAccess(prisma).readableSql(userId),
      userId,
      1,
      undefined,
      undefined,
      arrangement,
    );
    const [{ 'QUERY PLAN': plans }] = await prisma.$queryRaw<
      { 'QUERY PLAN': { Plan: Record<string, number> }[] }[]
    >(Prisma.sql`EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) ${query}`);
    const { Plan: plan } = plans[0];

    // One document of twenty, read once and not for every field
    expect(plan['Shared Hit Blocks'] + plan['Shared Read Blocks']).toBeLessThan(
      (blocks / PROFILES) * 5,
    );
  });

  it.each([
    ['a part of a title in another case', 'BACK', ['Backend']],
    ['a part of a project', 'glob', ['Frontend']],
    ['a percent sign', '%', ['100% remote']],
    ['an underscore', '_', ['snake_case']],
    ['a backslash', '\\', ['C:\\cv']],
    ['spaces around the text', ' backend ', ['Backend']],
    ['a text found nowhere', 'nothing', []],
  ])('finds by %s', async (_name, q, titles) => {
    await add('Backend');
    await add('Frontend', {}, { project: 'Globex' });
    await add('100% remote');
    await add('snake_case');
    await add('C:\\cv');

    const { items } = await service.findPage(userId, { q });

    expect(items.map(({ title }) => title)).toEqual(titles);
  });

  it('names all of a list or of a group at once, in the order of the list', async () => {
    const titles = new Map<string, string>();
    const put = async (title: string, data: object = {}, content = {}) =>
      titles.set((await add(title, content, data)).id, title);
    await put('B', { project: 'Bank' });
    await put('A', { project: ' bank ' });
    await put('Main', { project: 'Bank', isMain: true });
    await put('None', {}, { basics: { label: 'Dev' } });
    await put('Theirs', { project: 'Bank', createdById: otherId });
    const all = async (query: Parameters<typeof service.findIds>[1]) =>
      (
        await service.findIds(userId, { sort: 'title_asc', ...query })
      ).items.map(({ id }) => titles.get(id));
    const group = 'project' as const;

    expect(await all({})).toEqual(['A', 'B', 'Main', 'None']);
    expect(await all({ group })).toEqual(['Main', 'A', 'B', 'None']);
    expect(await all({ group, groupKey: 'bank' })).toEqual(['A', 'B']);
    expect(await all({ group, groupKey: ' ' })).toEqual(['Main']);
    expect(await all({ group, groupKey: '' })).toEqual(['None']);
    expect(await all({ group: 'label', groupKey: 'dev' })).toEqual(['None']);
    expect(await all({ q: 'BANK' })).toEqual(['A', 'B', 'Main']);
    expect(await all({ q: 'BANK', group, groupKey: '' })).toEqual([]);
  });

  it('gives a page of the default size when no limit is given', async () => {
    await prisma.profileData.createMany({
      data: Array.from({ length: PAGE_LIMIT_DEFAULT + 1 }, () => ({
        title: 'CV',
        content: {},
        createdById: userId,
      })),
    });

    const page = await service.findPage(userId, {});

    expect(page.items).toHaveLength(PAGE_LIMIT_DEFAULT);
    expect(page.nextCursor).toEqual(expect.any(String));
  });

  it.each([{}, { q: 'cv' }])(
    'shows no profile of another user: %j',
    async (query) => {
      await add('My CV');
      await add('Their CV', {}, { project: 'cv', createdById: otherId });

      const { items } = await service.findPage(userId, query);

      expect(items.map(({ title }) => title)).toEqual(['My CV']);
    },
  );
});
