import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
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

  describe('findAll', () => {
    it('lists resumes of the organization, latest change first', async () => {
      resume.findMany.mockResolvedValue([record]);

      await expect(service.findAll(ORG)).resolves.toEqual([record]);
      expect(resume.findMany).toHaveBeenCalledWith({
        where: { orgId: ORG },
        orderBy: { updatedAt: 'desc' },
      });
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
