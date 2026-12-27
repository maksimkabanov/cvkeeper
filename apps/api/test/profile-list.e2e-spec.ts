import { Test } from '@nestjs/testing';
import { AccessModule } from '../src/access/access.module';
import { EntitlementsModule } from '../src/entitlements/entitlements.module';
import { PrismaModule } from '../src/prisma.module';
import { PrismaService } from '../src/prisma.service';
import { RendererClient } from '../src/prints/renderer-client';
import { ProfileDataService } from '../src/profile-data/profile-data.service';
import {
  PROFILE_GROUPS,
  PROFILE_SORTS,
  type Arrangement,
} from '../src/profile-data/profile-order';
import { UsersModule } from '../src/users/users.module';

const day = (number: number) => new Date(Date.UTC(2026, 0, number));

/** Title, project, name, label, days of creation and of the last change, whether it is a main one. */
const ROWS = [
  ['CV 10', 'Acme', 'Jane', 'Engineer', 1, 9],
  ['CV 2', ' acme ', 'JANE', undefined, 2, 8],
  ['CV 2', 'Acme', 'Юрий', 'engineer', 3, 7],
  ['Резюме', '', undefined, '  ', 4, 7],
  ['резюме 3', 'Проект  Б', 'юрий', 'Lead\n\u00a0Engineer', 5, 5],
  ['Élan', 'проект б', 'Anna', 'lead engineer', 6, 5],
  ['100% _a\\', '', 'Anna', 'Аналитик', 7, 3],
  ['Main', 'Acme', undefined, undefined, 8, 2, true],
  ['Main', '', undefined, undefined, 9, 1, true],
  ['Zero', '-1 Acme', undefined, undefined, 10, 4],
] as const;

/** The arranged list of profiles against a real Postgres. */
describe('the arranged list of profiles (e2e)', () => {
  const userId = `e2e-list-${process.pid}-${Date.now()}`;
  let close: () => Promise<void>;
  let prisma: PrismaService;
  let service: ProfileDataService;

  /** Every item, read in pages of `limit`. */
  const read = async (arrangement: Partial<Arrangement>, limit: number) => {
    const items: Awaited<ReturnType<typeof service.findPage>>['items'] = [];
    let cursor: string | undefined;
    do {
      const page = await service.findPage(userId, {
        ...arrangement,
        limit,
        cursor,
      });
      items.push(...page.items);
      cursor = page.nextCursor ?? undefined;
    } while (cursor !== undefined && items.length <= ROWS.length);
    return items;
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [PrismaModule, AccessModule, EntitlementsModule, UsersModule],
      providers: [ProfileDataService, RendererClient],
    }).compile();
    await moduleRef.init();
    close = () => moduleRef.close();
    prisma = moduleRef.get(PrismaService);
    service = moduleRef.get(ProfileDataService);
    await prisma.user.create({ data: { id: userId } });
    await prisma.profileData.createMany({
      data: ROWS.map(
        ([title, project, name, label, created, updated, isMain], index) => ({
          id: `${userId}-${index}`,
          title,
          project,
          isMain,
          content: { basics: { name, label } },
          createdById: userId,
          createdAt: day(created),
          updatedAt: day(updated),
        }),
      ),
    });
  });

  afterAll(async () => {
    await prisma.profileData.deleteMany({ where: { createdById: userId } });
    await prisma.user.delete({ where: { id: userId } });
    await close();
  });

  const arrangements = PROFILE_SORTS.flatMap((sort) =>
    [undefined, ...PROFILE_GROUPS].map((group) => ({ sort, group })),
  );
  it.each(arrangements)(
    'gives the same list by pages as at once: %j',
    async (arrangement) => {
      const ids = (await read(arrangement, 100)).map(({ id }) => id);

      expect(new Set(ids).size).toBe(ROWS.length);
      for (const limit of [1, 2, 3]) {
        const paged = await read(arrangement, limit);
        expect(paged.map(({ id }) => id)).toEqual(ids);
      }
    },
  );

  it('orders titles by the value of their numbers', async () => {
    const titles = async (sort: Arrangement['sort']) =>
      (await read({ sort }, 100)).map(({ title }) => title);
    const ascending = [
      '100% _a\\',
      'CV 2',
      'CV 2',
      'CV 10',
      'Élan',
      'Main',
      'Main',
      'Zero',
      'Резюме',
      'резюме 3',
    ];

    await expect(titles('title_asc')).resolves.toEqual(ascending);
    await expect(titles('title_desc')).resolves.toEqual(ascending.reverse());
  });

  it('orders by creation, newest first', async () => {
    const items = await read({ sort: 'created_desc' }, 100);

    expect(items.map(({ createdAt }) => createdAt.getUTCDate())).toEqual([
      10, 9, 8, 7, 6, 5, 4, 3, 2, 1,
    ]);
  });

  it('groups whatever the case and spaces, the main ones first, those without a value last', async () => {
    const projects = await read({ group: 'project' }, 2);
    expect(projects.map(({ project }) => project)).toEqual([
      'Acme',
      '',
      '-1 Acme',
      'Acme',
      ' acme ',
      'Acme',
      'проект б',
      'Проект  Б',
      '',
      '',
    ]);

    const labels = await read({ group: 'label' }, 2);
    expect(labels.map(({ label }) => label)).toEqual([
      'Engineer',
      'engineer',
      'lead engineer',
      'Lead\n\u00a0Engineer',
      'Аналитик',
      null,
      '  ',
      null,
      null,
      null,
    ]);
  });
});
