import { Test } from '@nestjs/testing';
import { RendererClient } from '../src/prints/renderer-client';
import { AccessModule } from '../src/access/access.module';
import { ProfileAccess } from '../src/access/profile-access';
import { EntitlementsModule } from '../src/entitlements/entitlements.module';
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
const NO_SECTIONS = {
  skills: 0,
  work: 0,
  projects: 0,
  education: 0,
  languages: 0,
  certificates: 0,
  awards: 0,
  volunteer: 0,
  publications: 0,
  interests: 0,
  references: 0,
};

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
    { project = '', createdById = userId } = {},
  ) =>
    prisma.profileData.create({
      data: { title, project, content, createdById, createdAt, updatedAt },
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
      name: 'Jane Doe',
      label: 'Engineer',
      imageUrl: 'https://example.com/me.png',
      summary: 'Ten years of Go',
      workPosition: 'Lead',
      workName: 'Globex',
      sectionCounts: { ...NO_SECTIONS, skills: 3, work: 2, projects: 1 },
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
  ])('has nulls and zeros for %s', async (_name, content) => {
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
        sectionCounts: NO_SECTIONS,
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
