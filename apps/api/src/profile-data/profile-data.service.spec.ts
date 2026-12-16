import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../generated/client';
import { Test } from '@nestjs/testing';
import { PAGE_LIMIT_DEFAULT } from '../pagination/pagination';
import { PrismaService } from '../prisma.service';
import { JsonResumeDto } from './dto/json-resume.dto';
import { PROFILE_DATA_TITLE_MAX_LENGTH } from './dto/profile-data.dto';
import { PERSONAL_PROFILE_LIMIT, ProfileLimitException } from './profile-limit';
import {
  copyTitle,
  likePattern,
  ProfileDataService,
} from './profile-data.service';

const ORG = 'org-1';
const OTHER_ORG = 'org-2';
const MEMBER = 'user-member';
const AUTHOR = 'user-author';

const record = {
  id: 'pd-1',
  title: 'Backend CV',
  content: { basics: { name: 'Jane Doe' } },
  orgId: ORG,
  createdById: AUTHOR,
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
  const organization = { findUnique: jest.fn() };
  const $queryRaw = jest.fn();
  const $executeRaw = jest.fn();
  const prisma = {
    profileData,
    resume,
    organization,
    $queryRaw,
    $executeRaw,
    $transaction: (run: (tx: unknown) => unknown) => run(prisma),
  };

  beforeEach(async () => {
    jest.resetAllMocks();

    const moduleRef = await Test.createTestingModule({
      providers: [
        ProfileDataService,
        {
          provide: PrismaService,
          useValue: prisma,
        },
      ],
    }).compile();

    service = moduleRef.get(ProfileDataService);
  });

  describe('create', () => {
    it('stores the record in the organization with its author', async () => {
      profileData.create.mockResolvedValue(record);

      await service.create(ORG, AUTHOR, {
        title: record.title,
        content: record.content,
      });

      expect(profileData.create).toHaveBeenCalledWith({
        data: {
          title: record.title,
          content: record.content,
          orgId: ORG,
          createdById: AUTHOR,
        },
      });
    });
  });

  describe('limit of records', () => {
    const create = () =>
      service.create(ORG, AUTHOR, { title: 'CV', content: {} });

    beforeEach(() => {
      profileData.findFirst.mockResolvedValue(record);
      profileData.create.mockResolvedValue(record);
    });

    it('creates the last allowed record of a personal organization', async () => {
      organization.findUnique.mockResolvedValue({ type: 'PERSONAL' });
      profileData.count.mockResolvedValue(PERSONAL_PROFILE_LIMIT - 1);

      await create();

      expect(profileData.count).toHaveBeenCalledWith({ where: { orgId: ORG } });
      expect(profileData.create).toHaveBeenCalledTimes(1);
    });

    it('refuses a new record or a copy over it, naming the limit', async () => {
      organization.findUnique.mockResolvedValue({ type: 'PERSONAL' });
      profileData.count.mockResolvedValue(PERSONAL_PROFILE_LIMIT);

      await expect(create()).rejects.toMatchObject({
        status: 403,
        response: {
          code: 'LIMIT_REACHED',
          metric: 'profiles',
          limit: PERSONAL_PROFILE_LIMIT,
        },
      });
      await expect(
        service.duplicate(record.id, ORG, MEMBER),
      ).rejects.toBeInstanceOf(ProfileLimitException);
      expect(profileData.create).not.toHaveBeenCalled();
    });

    it('does not limit a company', async () => {
      organization.findUnique.mockResolvedValue({ type: 'COMPANY' });
      profileData.count.mockResolvedValue(PERSONAL_PROFILE_LIMIT);

      await create();

      expect(profileData.create).toHaveBeenCalledTimes(1);
    });
  });

  it('stores content as plain JSON without absent fields', async () => {
    profileData.create.mockResolvedValue(record);
    const content = Object.assign(new JsonResumeDto(), {
      basics: { name: 'Jane Doe' },
      work: undefined,
    });

    await service.create(ORG, AUTHOR, { title: 'CV', content });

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
      updatedAt: new Date(updatedAt),
      name: 'Jane Doe',
      label: 'Engineer',
      imageLink: null,
      hasPhoto: false,
      sectionCounts: counts({ work: 2 }),
    });
    const sqlOf = () => ($queryRaw.mock.calls[0] as [Prisma.Sql])[0];

    it('reads summaries in SQL, without the document', async () => {
      $queryRaw.mockResolvedValue([summaryRow('pd-1', '2026-01-02')]);

      await expect(service.findPage(ORG, {})).resolves.toEqual({
        items: [
          {
            id: 'pd-1',
            title: 'CV pd-1',
            project: 'Acme',
            updatedAt: new Date('2026-01-02'),
            name: 'Jane Doe',
            label: 'Engineer',
            imageUrl: null,
            sectionCounts: counts({ work: 2 }),
          },
        ],
        nextCursor: null,
      });
      const sql = sqlOf();
      expect(sql.text).toContain(`"orgId" = $1`);
      expect(sql.sql).toContain('ORDER BY "updatedAt" DESC, id DESC');
      expect(sql.sql).not.toMatch(/SELECT \*|SELECT content\b/);
      expect(sql.values[0]).toBe(ORG);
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

      const page = await service.findPage(ORG, {});

      expect(page.items.map((item) => item.imageUrl)).toEqual([
        `/api/orgs/${ORG}/profile-data/pd-2/photo?v=${new Date('2026-01-03').getTime()}`,
        'https://example.com/me.png',
      ]);
    });

    it('pages by cursor', async () => {
      $queryRaw.mockResolvedValueOnce([
        summaryRow('pd-3', '2026-01-04'),
        summaryRow('pd-2', '2026-01-03'),
      ]);
      const first = await service.findPage(ORG, { limit: 1 });
      expect(first.items).toHaveLength(1);
      expect(first.nextCursor).toEqual(expect.any(String));

      $queryRaw.mockResolvedValueOnce([]);
      await service.findPage(ORG, { limit: 1, cursor: first.nextCursor! });
      const sql = ($queryRaw.mock.calls[1] as [Prisma.Sql])[0];
      expect(sql.sql).toContain('("updatedAt", id) <');
      expect(sql.values).toEqual(
        expect.arrayContaining([new Date('2026-01-04'), 'pd-3', 2]),
      );
    });

    it('filters by title and project with LIKE wildcards escaped', async () => {
      $queryRaw.mockResolvedValue([]);

      await service.findPage(ORG, { q: ' 100%_ ' });

      const sql = sqlOf();
      expect(sql.sql).toMatch(/\(title ILIKE \? OR project ILIKE \?\)/);
      expect(sql.values.slice(1, 3)).toEqual(['%100\\%\\_%', '%100\\%\\_%']);
    });

    it('rejects a malformed cursor', async () => {
      await expect(
        service.findPage(ORG, { cursor: 'bm90LWpzb24' }),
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
    it('decodes an uploaded photo of the organization record', async () => {
      profileData.findFirst.mockResolvedValue({
        content: { basics: { image: 'data:image/png;base64,iVBORw==' } },
      });

      const photo = await service.findPhoto('pd-1', ORG);

      expect(photo.type).toBe('image/png');
      expect(photo.bytes).toEqual(Buffer.from('iVBORw==', 'base64'));
      expect(profileData.findFirst).toHaveBeenCalledWith({
        where: { id: 'pd-1', orgId: ORG },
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

      await expect(service.findPhoto('pd-1', ORG)).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });

  describe('findOne', () => {
    it('looks the record up by id and organization', async () => {
      profileData.findFirst.mockResolvedValue(record);

      await expect(service.findOne(record.id, ORG)).resolves.toBe(record);
      expect(profileData.findFirst).toHaveBeenCalledWith({
        where: { id: record.id, orgId: ORG },
      });
    });

    it('throws NotFoundException for a record of another organization', async () => {
      profileData.findFirst.mockResolvedValue(null);

      await expect(service.findOne(record.id, OTHER_ORG)).rejects.toThrow(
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
        service.update(record.id, ORG, { title: 'New title' }),
      ).resolves.toEqual(renamed);

      expect(profileData.updateManyAndReturn).toHaveBeenCalledWith({
        where: { id: record.id, orgId: ORG },
        data: { title: 'New title' },
      });
    });

    it('clears the project with an empty text', async () => {
      profileData.updateManyAndReturn.mockResolvedValue([record]);

      await service.update(record.id, ORG, { project: '' });

      expect(profileData.updateManyAndReturn).toHaveBeenCalledWith({
        where: { id: record.id, orgId: ORG },
        data: { project: '' },
      });
    });

    it('checks the version in the statement that writes', async () => {
      profileData.updateManyAndReturn.mockResolvedValue([record]);

      await service.update(record.id, ORG, {
        title: 'New title',
        updatedAt: version,
      });

      expect(profileData.updateManyAndReturn).toHaveBeenCalledWith({
        where: { id: record.id, orgId: ORG, updatedAt: record.updatedAt },
        data: { title: 'New title' },
      });
    });

    it('reports a conflict when the stored record is another version', async () => {
      profileData.updateManyAndReturn.mockResolvedValue([]);
      profileData.findFirst.mockResolvedValue(record);

      await expect(
        service.update(record.id, ORG, {
          title: 'New title',
          updatedAt: '2026-01-01T00:00:00.000Z',
        }),
      ).rejects.toThrow(ConflictException);
    });

    it('does not touch a record of another organization', async () => {
      profileData.updateManyAndReturn.mockResolvedValue([]);
      profileData.findFirst.mockResolvedValue(null);

      await expect(
        service.update(record.id, OTHER_ORG, {
          title: 'Hijacked',
          updatedAt: version,
        }),
      ).rejects.toThrow(NotFoundException);
      expect(profileData.updateManyAndReturn).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ orgId: OTHER_ORG }) as object,
        }),
      );
    });
  });

  describe('duplicate', () => {
    it('copies the record into the same organization, authored by the caller', async () => {
      profileData.findFirst.mockResolvedValue(record);
      profileData.create.mockResolvedValue({ ...record, id: 'pd-2' });

      await service.duplicate(record.id, ORG, MEMBER);

      expect(profileData.findFirst).toHaveBeenCalledWith({
        where: { id: record.id, orgId: ORG },
      });
      expect(profileData.create).toHaveBeenCalledWith({
        data: {
          title: 'Backend CV (copy)',
          content: record.content,
          orgId: ORG,
          createdById: MEMBER,
        },
      });
    });

    it('gives the copy the names asked for', async () => {
      profileData.findFirst.mockResolvedValue(record);
      profileData.create.mockResolvedValue({ ...record, id: 'pd-2' });

      await service.duplicate(record.id, ORG, MEMBER, {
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

    it('does not copy a record of another organization', async () => {
      profileData.findFirst.mockResolvedValue(null);

      await expect(
        service.duplicate(record.id, OTHER_ORG, MEMBER),
      ).rejects.toThrow(NotFoundException);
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
    it('deletes a record of the organization', async () => {
      profileData.findFirst.mockResolvedValue(record);
      resume.count.mockResolvedValue(0);
      profileData.delete.mockResolvedValue(record);

      await service.remove(record.id, ORG);

      expect(profileData.delete).toHaveBeenCalledWith({
        where: { id: record.id },
      });
    });

    it('does not delete a record of another organization', async () => {
      profileData.findFirst.mockResolvedValue(null);

      await expect(service.remove(record.id, OTHER_ORG)).rejects.toThrow(
        NotFoundException,
      );
      expect(profileData.delete).not.toHaveBeenCalled();
    });

    it('does not delete a record resumes show', async () => {
      profileData.findFirst.mockResolvedValue(record);
      resume.count.mockResolvedValue(2);

      await expect(service.remove(record.id, ORG)).rejects.toThrow(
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

      await expect(service.remove(record.id, ORG)).rejects.toThrow(
        ConflictException,
      );
    });
  });
});
