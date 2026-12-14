import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PAGE_LIMIT_DEFAULT } from '../pagination/pagination';
import { PrismaService } from '../prisma.service';
import { ResumeSettingsDto } from './dto/resume-settings.dto';
import { ResumesService } from './resumes.service';

const ORG = 'org-1';
const OTHER_ORG = 'org-2';
const AUTHOR = 'user-author';
const MEMBER = 'user-member';

const record = {
  id: 'rs-1',
  title: 'Backend, Acme',
  profileDataId: 'pd-1',
  templateId: 'classic',
  settings: { accentColor: '#0f766e' },
  orgId: ORG,
  createdById: AUTHOR,
  createdAt: new Date('2026-01-01'),
  updatedAt: new Date('2026-01-02'),
};

describe('ResumesService', () => {
  let service: ResumesService;
  const resume = {
    create: jest.fn(),
    findMany: jest.fn(),
    findFirst: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  };
  const profileData = { findFirst: jest.fn() };

  beforeEach(async () => {
    jest.resetAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        ResumesService,
        { provide: PrismaService, useValue: { resume, profileData } },
      ],
    }).compile();
    service = moduleRef.get(ResumesService);
  });

  describe('create', () => {
    it('stores the resume in the organization with its author', async () => {
      profileData.findFirst.mockResolvedValue({ id: 'pd-1' });
      resume.create.mockResolvedValue(record);

      await service.create(ORG, AUTHOR, {
        title: record.title,
        profileDataId: 'pd-1',
        templateId: 'classic',
        settings: { accentColor: '#0f766e' },
      });

      expect(profileData.findFirst).toHaveBeenCalledWith({
        where: { id: 'pd-1', orgId: ORG },
        select: { id: true },
      });
      expect(resume.create).toHaveBeenCalledWith({
        data: {
          title: record.title,
          profileDataId: 'pd-1',
          templateId: 'classic',
          settings: { accentColor: '#0f766e' },
          orgId: ORG,
          createdById: AUTHOR,
        },
      });
    });

    it('stores settings as plain JSON without absent fields', async () => {
      profileData.findFirst.mockResolvedValue({ id: 'pd-1' });
      resume.create.mockResolvedValue(record);
      const settings = Object.assign(new ResumeSettingsDto(), {
        showPhoto: false,
        tagStyle: undefined,
      });

      await service.create(ORG, AUTHOR, {
        title: 'CV',
        profileDataId: 'pd-1',
        templateId: 'simple',
        settings,
      });

      const stored = resume.create.mock.calls[0][0].data.settings;
      expect(stored).toEqual({ showPhoto: false });
      expect(stored).not.toBeInstanceOf(ResumeSettingsDto);
    });

    it('stores empty settings when none are given', async () => {
      profileData.findFirst.mockResolvedValue({ id: 'pd-1' });
      resume.create.mockResolvedValue(record);

      await service.create(ORG, AUTHOR, {
        title: 'CV',
        profileDataId: 'pd-1',
        templateId: 'simple',
      });

      expect(resume.create.mock.calls[0][0].data.settings).toEqual({});
    });

    it('refuses profile data outside the organization', async () => {
      profileData.findFirst.mockResolvedValue(null);

      await expect(
        service.create(ORG, AUTHOR, {
          title: 'CV',
          profileDataId: 'pd-foreign',
          templateId: 'classic',
        }),
      ).rejects.toThrow(BadRequestException);
      expect(resume.create).not.toHaveBeenCalled();
    });
  });

  describe('findPage', () => {
    const summaryRow = (id: string, updatedAt: string) => ({
      id,
      title: `Resume ${id}`,
      templateId: 'classic',
      settings: { accentColor: '#0f766e', tagStyle: 'pill' },
      updatedAt: new Date(updatedAt),
      profileDataId: 'pd-1',
      profileData: { title: 'Backend CV' },
    });

    it('selects only what a list shows, latest change first', async () => {
      resume.findMany.mockResolvedValue([
        summaryRow('rs-2', '2026-01-03'),
        { ...summaryRow('rs-1', '2026-01-02'), settings: {} },
      ]);

      await expect(service.findPage(ORG, {})).resolves.toEqual({
        items: [
          {
            id: 'rs-2',
            title: 'Resume rs-2',
            templateId: 'classic',
            accentColor: '#0f766e',
            updatedAt: new Date('2026-01-03'),
            profileDataId: 'pd-1',
            profileDataTitle: 'Backend CV',
          },
          expect.objectContaining({ id: 'rs-1', accentColor: null }),
        ],
        nextCursor: null,
      });
      expect(resume.findMany).toHaveBeenCalledWith({
        where: { orgId: ORG },
        orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }],
        take: PAGE_LIMIT_DEFAULT + 1,
        select: {
          id: true,
          title: true,
          templateId: true,
          settings: true,
          updatedAt: true,
          profileDataId: true,
          profileData: { select: { title: true } },
        },
      });
    });

    it('returns a cursor when there are more rows, and continues after it', async () => {
      resume.findMany.mockResolvedValueOnce([
        summaryRow('rs-3', '2026-01-04'),
        summaryRow('rs-2', '2026-01-03'),
      ]);

      const first = await service.findPage(ORG, { limit: 1 });

      expect(first.items.map((item) => item.id)).toEqual(['rs-3']);
      expect(first.nextCursor).toEqual(expect.any(String));

      resume.findMany.mockResolvedValueOnce([summaryRow('rs-2', '2026-01-03')]);
      const second = await service.findPage(ORG, {
        limit: 1,
        cursor: first.nextCursor!,
      });

      expect(second.nextCursor).toBeNull();
      expect(resume.findMany).toHaveBeenLastCalledWith(
        expect.objectContaining({
          where: {
            orgId: ORG,
            OR: [
              { updatedAt: { lt: new Date('2026-01-04') } },
              { updatedAt: new Date('2026-01-04'), id: { lt: 'rs-3' } },
            ],
          },
          take: 2,
        }),
      );
    });

    it('rejects a malformed cursor', async () => {
      await expect(
        service.findPage(ORG, { cursor: 'not-a-cursor' }),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(resume.findMany).not.toHaveBeenCalled();
    });
  });

  describe('findOne', () => {
    it('answers 404 for a resume of another organization', async () => {
      resume.findFirst.mockResolvedValue(null);

      await expect(service.findOne(record.id, OTHER_ORG)).rejects.toThrow(
        NotFoundException,
      );
      expect(resume.findFirst).toHaveBeenCalledWith({
        where: { id: record.id, orgId: OTHER_ORG },
      });
    });
  });

  describe('update', () => {
    it('changes only the given fields', async () => {
      resume.findFirst.mockResolvedValue(record);
      resume.update.mockResolvedValue(record);

      await service.update(record.id, ORG, { templateId: 'simple' });

      expect(profileData.findFirst).not.toHaveBeenCalled();
      expect(resume.update).toHaveBeenCalledWith({
        where: { id: record.id },
        data: { templateId: 'simple' },
      });
    });

    it('checks new profile data belongs to the organization', async () => {
      resume.findFirst.mockResolvedValue(record);
      profileData.findFirst.mockResolvedValue(null);

      await expect(
        service.update(record.id, ORG, { profileDataId: 'pd-foreign' }),
      ).rejects.toThrow(BadRequestException);
      expect(resume.update).not.toHaveBeenCalled();
    });

    it('replaces settings as a whole', async () => {
      resume.findFirst.mockResolvedValue(record);
      resume.update.mockResolvedValue(record);

      await service.update(record.id, ORG, { settings: { splitText: true } });

      expect(resume.update.mock.calls[0][0].data).toEqual({
        settings: { splitText: true },
      });
    });
  });

  describe('duplicate', () => {
    it('copies the resume for the current user', async () => {
      resume.findFirst.mockResolvedValue(record);
      resume.create.mockResolvedValue(record);

      await service.duplicate(record.id, ORG, MEMBER);

      expect(resume.create).toHaveBeenCalledWith({
        data: {
          title: 'Backend, Acme (copy)',
          profileDataId: record.profileDataId,
          templateId: record.templateId,
          settings: record.settings,
          orgId: ORG,
          createdById: MEMBER,
        },
      });
    });
  });

  describe('remove', () => {
    it('deletes a resume of the organization', async () => {
      resume.findFirst.mockResolvedValue(record);
      resume.delete.mockResolvedValue(record);

      await service.remove(record.id, ORG);

      expect(resume.delete).toHaveBeenCalledWith({ where: { id: record.id } });
    });

    it('does not delete a resume of another organization', async () => {
      resume.findFirst.mockResolvedValue(null);

      await expect(service.remove(record.id, OTHER_ORG)).rejects.toThrow(
        NotFoundException,
      );
      expect(resume.delete).not.toHaveBeenCalled();
    });
  });
});
