import { ConflictException, NotFoundException } from '@nestjs/common';
import { Prisma } from '../generated/client';
import { Test } from '@nestjs/testing';
import { PrismaService } from '../prisma.service';
import { JsonResumeDto } from './dto/json-resume.dto';
import { PROFILE_DATA_TITLE_MAX_LENGTH } from './dto/profile-data.dto';
import { copyTitle, ProfileDataService } from './profile-data.service';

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
    findMany: jest.fn(),
    findFirst: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  };
  const resume = { count: jest.fn() };

  beforeEach(async () => {
    jest.resetAllMocks();

    const moduleRef = await Test.createTestingModule({
      providers: [
        ProfileDataService,
        { provide: PrismaService, useValue: { profileData, resume } },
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

  describe('findAll', () => {
    it('returns only the organization records, most recently updated first', async () => {
      profileData.findMany.mockResolvedValue([record]);

      await expect(service.findAll(ORG)).resolves.toEqual([record]);
      expect(profileData.findMany).toHaveBeenCalledWith({
        where: { orgId: ORG },
        orderBy: { updatedAt: 'desc' },
      });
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
    it('changes only the provided fields', async () => {
      profileData.findFirst.mockResolvedValue(record);
      profileData.update.mockResolvedValue({ ...record, title: 'New title' });

      await service.update(record.id, ORG, { title: 'New title' });

      expect(profileData.update).toHaveBeenCalledWith({
        where: { id: record.id },
        data: { title: 'New title' },
      });
    });

    it('does not touch a record of another organization', async () => {
      profileData.findFirst.mockResolvedValue(null);

      await expect(
        service.update(record.id, OTHER_ORG, { title: 'Hijacked' }),
      ).rejects.toThrow(NotFoundException);
      expect(profileData.update).not.toHaveBeenCalled();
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
