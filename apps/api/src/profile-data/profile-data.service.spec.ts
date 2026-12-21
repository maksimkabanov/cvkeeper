import {
  BadRequestException,
  ConflictException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { Entitlements } from '../entitlements/entitlements.service';
import { LimitReachedException } from '../entitlements/limit-reached';
import { FREE_PLAN } from '../entitlements/plans';
import { Prisma } from '../generated/client';
import { Test } from '@nestjs/testing';
import { PAGE_LIMIT_DEFAULT } from '../pagination/pagination';
import { PrismaService } from '../prisma.service';
import { UsersService } from '../users/users.service';
import { JsonResumeDto } from './dto/json-resume.dto';
import { PROFILE_DATA_TITLE_MAX_LENGTH } from './dto/profile-data.dto';
import {
  copyTitle,
  likePattern,
  ProfileDataService,
} from './profile-data.service';

const OTHER_USER = 'user-other';
const USER = 'user-1';

const record = {
  id: 'pd-1',
  title: 'Backend CV',
  content: { basics: { name: 'Jane Doe' } },
  createdById: USER,
  createdAt: new Date('2026-01-01'),
  updatedAt: new Date('2026-01-02'),
};

describe('ProfileDataService', () => {
  let service: ProfileDataService;
  const profileData = {
    create: jest.fn(),
    count: jest.fn(),
    findMany: jest.fn(),
    findFirst: jest.fn(),
    updateManyAndReturn: jest.fn(),
    delete: jest.fn(),
  };
  const resume = { count: jest.fn() };
  const users = { lockActive: jest.fn() };
  const $queryRaw = jest.fn();
  const prisma = {
    profileData,
    resume,
    $queryRaw,
    $transaction: (run: (tx: unknown) => unknown) => run(prisma),
  };

  beforeEach(async () => {
    jest.resetAllMocks();

    const moduleRef = await Test.createTestingModule({
      providers: [
        ProfileDataService,
        Entitlements,
        {
          provide: PrismaService,
          useValue: prisma,
        },
        { provide: UsersService, useValue: users },
      ],
    }).compile();

    service = moduleRef.get(ProfileDataService);
  });

  describe('create', () => {
    it('stores the record for its user', async () => {
      profileData.create.mockResolvedValue(record);

      await service.create(USER, {
        title: record.title,
        content: record.content,
      });

      expect(profileData.create).toHaveBeenCalledWith({
        data: {
          title: record.title,
          content: record.content,
          createdById: USER,
        },
      });
    });
  });

  describe('limit of records', () => {
    const create = () => service.create(USER, { title: 'CV', content: {} });

    beforeEach(() => {
      profileData.findFirst.mockResolvedValue(record);
      profileData.create.mockResolvedValue(record);
    });

    it('creates the last allowed record of a user', async () => {
      profileData.count.mockResolvedValue(FREE_PLAN.profiles - 1);

      await create();

      expect(profileData.count).toHaveBeenCalledWith({
        where: { createdById: USER },
      });
      expect(profileData.create).toHaveBeenCalledTimes(1);
    });

    it('refuses a new record or a copy over it, naming the limit', async () => {
      profileData.count.mockResolvedValue(FREE_PLAN.profiles);

      await expect(create()).rejects.toMatchObject({
        status: 403,
        response: {
          code: 'LIMIT_REACHED',
          metric: 'profiles',
          limit: FREE_PLAN.profiles,
        },
      });
      await expect(service.duplicate(record.id, USER)).rejects.toBeInstanceOf(
        LimitReachedException,
      );
      expect(profileData.create).not.toHaveBeenCalled();
    });

    it('stores nothing for a deleted user', async () => {
      users.lockActive.mockRejectedValue(new UnauthorizedException());

      await expect(create()).rejects.toThrow(UnauthorizedException);
      expect(users.lockActive).toHaveBeenCalledWith(prisma, USER);
      expect(profileData.create).not.toHaveBeenCalled();
    });
  });

  it('stores content as plain JSON without absent fields', async () => {
    profileData.create.mockResolvedValue(record);
    const content = Object.assign(new JsonResumeDto(), {
      basics: { name: 'Jane Doe' },
      work: undefined,
    });

    await service.create(USER, { title: 'CV', content });

    const stored = profileData.create.mock.calls[0][0].data.content;
    expect(stored).toEqual({ basics: { name: 'Jane Doe' } });
    expect(stored).not.toBeInstanceOf(JsonResumeDto);
    expect(Object.keys(stored)).toEqual(['basics']);
  });

  describe('findPage', () => {
    const counts = (overrides: Record<string, number> = {}) => ({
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
      ...overrides,
    });
    const summaryRow = (id: string, updatedAt: string) => ({
      id,
      title: `CV ${id}`,
      project: 'Acme',
      createdAt: new Date('2025-12-31'),
      updatedAt: new Date(updatedAt),
      name: 'Jane Doe',
      label: 'Engineer',
      imageLink: null,
      hasPhoto: false,
      summary: 'Ten years of Go',
      workPosition: 'Senior Engineer',
      workName: 'Globex',
      sectionCounts: counts({ work: 2 }),
    });
    const sqlOf = () => ($queryRaw.mock.calls[0] as [Prisma.Sql])[0];

    it('reads summaries in SQL, without the document', async () => {
      $queryRaw.mockResolvedValue([summaryRow('pd-1', '2026-01-02')]);

      await expect(service.findPage(USER, {})).resolves.toEqual({
        items: [
          {
            id: 'pd-1',
            title: 'CV pd-1',
            project: 'Acme',
            createdAt: new Date('2025-12-31'),
            updatedAt: new Date('2026-01-02'),
            name: 'Jane Doe',
            label: 'Engineer',
            imageUrl: null,
            summary: 'Ten years of Go',
            workPosition: 'Senior Engineer',
            workName: 'Globex',
            sectionCounts: counts({ work: 2 }),
          },
        ],
        nextCursor: null,
      });
      const sql = sqlOf();
      expect(sql.text).toContain(`"createdById" = $1`);
      expect(sql.sql).toContain('ORDER BY "updatedAt" DESC, id DESC');
      // Only the start of the text leaves the database
      expect(sql.sql).toMatch(/left\(btrim\(.*basics,summary.*\), 200\)/);
      expect(sql.sql).not.toMatch(/SELECT \*|SELECT content\b/);
      expect(sql.values[0]).toBe(USER);
      expect(sql.values.at(-1)).toBe(PAGE_LIMIT_DEFAULT + 1);
    });

    it('links an uploaded photo to the photo endpoint and keeps a link as is', async () => {
      $queryRaw.mockResolvedValue([
        { ...summaryRow('pd-2', '2026-01-03'), hasPhoto: true },
        {
          ...summaryRow('pd-1', '2026-01-02'),
          imageLink: 'https://example.com/me.png',
        },
      ]);

      const page = await service.findPage(USER, {});

      expect(page.items.map((item) => item.imageUrl)).toEqual([
        `/api/profile-data/pd-2/photo?v=${new Date('2026-01-03').getTime()}`,
        'https://example.com/me.png',
      ]);
    });

    it('pages by cursor', async () => {
      $queryRaw.mockResolvedValueOnce([
        summaryRow('pd-3', '2026-01-04'),
        summaryRow('pd-2', '2026-01-03'),
      ]);
      const first = await service.findPage(USER, { limit: 1 });
      expect(first.items).toHaveLength(1);
      expect(first.nextCursor).toEqual(expect.any(String));

      $queryRaw.mockResolvedValueOnce([]);
      await service.findPage(USER, { limit: 1, cursor: first.nextCursor! });
      const sql = ($queryRaw.mock.calls[1] as [Prisma.Sql])[0];
      expect(sql.sql).toContain('("updatedAt", id) <');
      expect(sql.values).toEqual(
        expect.arrayContaining([new Date('2026-01-04'), 'pd-3', 2]),
      );
    });

    it('orders and pages a grouped list by its group, title and id', async () => {
      const query = { limit: 1, sort: 'title_asc', group: 'label' } as const;
      $queryRaw.mockResolvedValueOnce([
        { ...summaryRow('pd-3', '2026-01-04'), groupKey: 'engineer' },
        { ...summaryRow('pd-2', '2026-01-03'), groupKey: 'engineer' },
      ]);
      const first = await service.findPage(USER, query);
      expect(first.items).toHaveLength(1);
      expect(first.items[0]).not.toHaveProperty('groupKey');

      $queryRaw.mockResolvedValueOnce([]);
      await service.findPage(USER, { ...query, cursor: first.nextCursor! });
      const sql = ($queryRaw.mock.calls[1] as [Prisma.Sql])[0];
      expect(sql.sql).toMatch(/ORDER BY "groupKey" = '', "groupKey", title /);
      expect(sql.values).toEqual(
        expect.arrayContaining(['engineer', 'CV pd-3', 'pd-3', 2]),
      );
    });

    it('rejects a cursor of another arrangement', async () => {
      $queryRaw.mockResolvedValueOnce([
        summaryRow('pd-3', '2026-01-04'),
        summaryRow('pd-2', '2026-01-03'),
      ]);
      const { nextCursor } = await service.findPage(USER, { limit: 1 });

      await expect(
        service.findPage(USER, { sort: 'title_asc', cursor: nextCursor! }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('filters by title and project with LIKE wildcards escaped', async () => {
      $queryRaw.mockResolvedValue([]);

      await service.findPage(USER, { q: ' 100%_ ' });

      const sql = sqlOf();
      expect(sql.sql).toMatch(/\(title ILIKE \? OR project ILIKE \?\)/);
      expect(sql.values.slice(1, 3)).toEqual(['%100\\%\\_%', '%100\\%\\_%']);
    });

    it('rejects a malformed cursor', async () => {
      await expect(
        service.findPage(USER, { cursor: 'bm90LWpzb24' }),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect($queryRaw).not.toHaveBeenCalled();
    });
  });

  describe('likePattern', () => {
    it('escapes wildcards and backslashes', () => {
      expect(likePattern('a%b_c\\d')).toBe('%a\\%b\\_c\\\\d%');
    });
  });

  describe('findPhoto', () => {
    it('decodes an uploaded photo of the user record', async () => {
      profileData.findFirst.mockResolvedValue({
        content: { basics: { image: 'data:image/png;base64,iVBORw==' } },
      });

      const photo = await service.findPhoto('pd-1', USER);

      expect(photo.type).toBe('image/png');
      expect(photo.bytes).toEqual(Buffer.from('iVBORw==', 'base64'));
      expect(profileData.findFirst).toHaveBeenCalledWith({
        where: { id: 'pd-1', createdById: USER },
        select: { content: true },
      });
    });

    it.each([
      ['a missing record', null],
      ['no image', { content: { basics: {} } }],
      [
        'an image link',
        { content: { basics: { image: 'https://example.com/me.png' } } },
      ],
    ])('answers 404 for %s', async (_case, found) => {
      profileData.findFirst.mockResolvedValue(found);

      await expect(service.findPhoto('pd-1', USER)).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });

  describe('findOne', () => {
    it('looks the record up by id and user', async () => {
      profileData.findFirst.mockResolvedValue(record);

      await expect(service.findOne(record.id, USER)).resolves.toBe(record);
      expect(profileData.findFirst).toHaveBeenCalledWith({
        where: { id: record.id, createdById: USER },
      });
    });

    it('throws NotFoundException for a record of another user', async () => {
      profileData.findFirst.mockResolvedValue(null);

      await expect(service.findOne(record.id, OTHER_USER)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('update', () => {
    const version = record.updatedAt.toISOString();

    it('changes only the provided fields', async () => {
      const renamed = { ...record, title: 'New title' };
      profileData.updateManyAndReturn.mockResolvedValue([renamed]);

      await expect(
        service.update(record.id, USER, { title: 'New title' }),
      ).resolves.toEqual(renamed);

      expect(profileData.updateManyAndReturn).toHaveBeenCalledWith({
        where: { id: record.id, createdById: USER },
        data: { title: 'New title' },
      });
    });

    it('clears the project with an empty text', async () => {
      profileData.updateManyAndReturn.mockResolvedValue([record]);

      await service.update(record.id, USER, { project: '' });

      expect(profileData.updateManyAndReturn).toHaveBeenCalledWith({
        where: { id: record.id, createdById: USER },
        data: { project: '' },
      });
    });

    it('checks the version in the statement that writes', async () => {
      profileData.updateManyAndReturn.mockResolvedValue([record]);

      await service.update(record.id, USER, {
        title: 'New title',
        updatedAt: version,
      });

      expect(profileData.updateManyAndReturn).toHaveBeenCalledWith({
        where: {
          id: record.id,
          createdById: USER,
          updatedAt: record.updatedAt,
        },
        data: { title: 'New title' },
      });
    });

    it('reports a conflict when the stored record is another version', async () => {
      profileData.updateManyAndReturn.mockResolvedValue([]);
      profileData.findFirst.mockResolvedValue(record);

      await expect(
        service.update(record.id, USER, {
          title: 'New title',
          updatedAt: '2026-01-01T00:00:00.000Z',
        }),
      ).rejects.toThrow(ConflictException);
    });

    it('does not touch a record of another user', async () => {
      profileData.updateManyAndReturn.mockResolvedValue([]);
      profileData.findFirst.mockResolvedValue(null);

      await expect(
        service.update(record.id, OTHER_USER, {
          title: 'Hijacked',
          updatedAt: version,
        }),
      ).rejects.toThrow(NotFoundException);
      expect(profileData.updateManyAndReturn).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ createdById: OTHER_USER }) as object,
        }),
      );
    });
  });

  describe('duplicate', () => {
    it('copies the record for the same user', async () => {
      profileData.findFirst.mockResolvedValue(record);
      profileData.create.mockResolvedValue({ ...record, id: 'pd-2' });

      await service.duplicate(record.id, USER);

      expect(profileData.findFirst).toHaveBeenCalledWith({
        where: { id: record.id, createdById: USER },
      });
      expect(profileData.create).toHaveBeenCalledWith({
        data: {
          title: 'Backend CV (copy)',
          content: record.content,
          createdById: USER,
        },
      });
    });

    it('gives the copy the names asked for', async () => {
      profileData.findFirst.mockResolvedValue(record);
      profileData.create.mockResolvedValue({ ...record, id: 'pd-2' });

      await service.duplicate(record.id, USER, {
        title: 'Frontend CV',
        project: 'Acme',
      });

      expect(profileData.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          title: 'Frontend CV',
          project: 'Acme',
          content: record.content,
        }) as object,
      });
    });

    it('does not copy a record of another user', async () => {
      profileData.findFirst.mockResolvedValue(null);

      await expect(service.duplicate(record.id, OTHER_USER)).rejects.toThrow(
        NotFoundException,
      );
      expect(profileData.create).not.toHaveBeenCalled();
    });
  });

  describe('copyTitle', () => {
    it('fits a given title limit', () => {
      expect(copyTitle('x'.repeat(20), 12)).toBe('xxxxx (copy)');
    });

    it('appends " (copy)"', () => {
      expect(copyTitle('CV')).toBe('CV (copy)');
    });

    it('keeps the copy title within the title limit', () => {
      const title = copyTitle('t'.repeat(PROFILE_DATA_TITLE_MAX_LENGTH));

      expect(title).toHaveLength(PROFILE_DATA_TITLE_MAX_LENGTH);
      expect(title.endsWith(' (copy)')).toBe(true);
    });
  });

  describe('remove', () => {
    it('deletes a record of the user', async () => {
      profileData.findFirst.mockResolvedValue(record);
      resume.count.mockResolvedValue(0);
      profileData.delete.mockResolvedValue(record);

      await service.remove(record.id, USER);

      expect(profileData.delete).toHaveBeenCalledWith({
        where: { id: record.id },
      });
    });

    it('does not delete a record of another user', async () => {
      profileData.findFirst.mockResolvedValue(null);

      await expect(service.remove(record.id, OTHER_USER)).rejects.toThrow(
        NotFoundException,
      );
      expect(profileData.delete).not.toHaveBeenCalled();
    });

    it('does not delete a record resumes show', async () => {
      profileData.findFirst.mockResolvedValue(record);
      resume.count.mockResolvedValue(2);

      await expect(service.remove(record.id, USER)).rejects.toThrow(
        ConflictException,
      );
      expect(resume.count).toHaveBeenCalledWith({
        where: { profileDataId: record.id },
      });
      expect(profileData.delete).not.toHaveBeenCalled();
    });

    it('answers 409 when a resume appears between the check and the delete', async () => {
      profileData.findFirst.mockResolvedValue(record);
      resume.count.mockResolvedValue(0);
      profileData.delete.mockRejectedValue(
        new Prisma.PrismaClientKnownRequestError('FK violated', {
          code: 'P2003',
          clientVersion: 'test',
        }),
      );

      await expect(service.remove(record.id, USER)).rejects.toThrow(
        ConflictException,
      );
    });
  });
});
