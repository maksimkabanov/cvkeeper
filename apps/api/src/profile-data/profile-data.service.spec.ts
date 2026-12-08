import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PrismaService } from '../prisma.service';
import { ProfileDataService } from './profile-data.service';

const OWNER = 'user-owner';
const STRANGER = 'user-stranger';

const record = {
  id: 'pd-1',
  title: 'Backend CV',
  content: { basics: { name: 'Jane Doe' } },
  userId: OWNER,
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

  beforeEach(async () => {
    jest.resetAllMocks();

    const moduleRef = await Test.createTestingModule({
      providers: [
        ProfileDataService,
        { provide: PrismaService, useValue: { profileData } },
      ],
    }).compile();

    service = moduleRef.get(ProfileDataService);
  });

  describe('create', () => {
    it('stores the record under the given user', async () => {
      profileData.create.mockResolvedValue(record);

      await service.create(OWNER, {
        title: record.title,
        content: record.content,
      });

      expect(profileData.create).toHaveBeenCalledWith({
        data: { title: record.title, content: record.content, userId: OWNER },
      });
    });
  });

  describe('findAll', () => {
    it('returns only the user records, most recently updated first', async () => {
      profileData.findMany.mockResolvedValue([record]);

      await expect(service.findAll(OWNER)).resolves.toEqual([record]);
      expect(profileData.findMany).toHaveBeenCalledWith({
        where: { userId: OWNER },
        orderBy: { updatedAt: 'desc' },
      });
    });
  });

  describe('findOne', () => {
    it('looks the record up by id and owner', async () => {
      profileData.findFirst.mockResolvedValue(record);

      await expect(service.findOne(record.id, OWNER)).resolves.toBe(record);
      expect(profileData.findFirst).toHaveBeenCalledWith({
        where: { id: record.id, userId: OWNER },
      });
    });

    it('throws NotFoundException for a record of another user', async () => {
      profileData.findFirst.mockResolvedValue(null);

      await expect(service.findOne(record.id, STRANGER)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('update', () => {
    it('changes only the provided fields', async () => {
      profileData.findFirst.mockResolvedValue(record);
      profileData.update.mockResolvedValue({ ...record, title: 'New title' });

      await service.update(record.id, OWNER, { title: 'New title' });

      expect(profileData.update).toHaveBeenCalledWith({
        where: { id: record.id },
        data: { title: 'New title' },
      });
    });

    it('does not touch a record of another user', async () => {
      profileData.findFirst.mockResolvedValue(null);

      await expect(
        service.update(record.id, STRANGER, { title: 'Hijacked' }),
      ).rejects.toThrow(NotFoundException);
      expect(profileData.update).not.toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('deletes a record of the owner', async () => {
      profileData.findFirst.mockResolvedValue(record);
      profileData.delete.mockResolvedValue(record);

      await service.remove(record.id, OWNER);

      expect(profileData.delete).toHaveBeenCalledWith({
        where: { id: record.id },
      });
    });

    it('does not delete a record of another user', async () => {
      profileData.findFirst.mockResolvedValue(null);

      await expect(service.remove(record.id, STRANGER)).rejects.toThrow(
        NotFoundException,
      );
      expect(profileData.delete).not.toHaveBeenCalled();
    });
  });
});
