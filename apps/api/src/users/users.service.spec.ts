import { UnauthorizedException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { Prisma } from '../generated/client';
import { PrismaService } from '../prisma.service';
import { UsersService } from './users.service';

const USER = 'user-1';

describe('UsersService', () => {
  let service: UsersService;
  const user = { upsert: jest.fn() };
  const resume = { deleteMany: jest.fn() };
  const profileData = { deleteMany: jest.fn() };
  const job = { deleteMany: jest.fn() };
  const userPreferences = { deleteMany: jest.fn() };
  const usageCounter = { deleteMany: jest.fn() };
  const $executeRaw = jest.fn();
  const prisma = {
    user,
    resume,
    profileData,
    job,
    userPreferences,
    usageCounter,
    $executeRaw,
    $transaction: (run: (tx: unknown) => Promise<unknown>) => run(prisma),
  };
  const tx = prisma as unknown as Prisma.TransactionClient;

  const orderOf = (mock: jest.Mock) => mock.mock.invocationCallOrder[0];

  beforeEach(async () => {
    jest.resetAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [UsersService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = moduleRef.get(UsersService);
  });

  describe('lockActive', () => {
    it('stores the user on first use, under the lock', async () => {
      user.upsert.mockResolvedValue({ id: USER, deletedAt: null });

      await service.lockActive(tx, USER);

      expect(user.upsert).toHaveBeenCalledWith({
        where: { id: USER },
        create: { id: USER },
        update: {},
      });
      expect(orderOf($executeRaw)).toBeLessThan(orderOf(user.upsert));
    });

    it('refuses a deleted user', async () => {
      user.upsert.mockResolvedValue({ id: USER, deletedAt: new Date() });

      await expect(service.lockActive(tx, USER)).rejects.toThrow(
        UnauthorizedException,
      );
    });
  });

  describe('deleteUserData', () => {
    it('marks the user deleted and removes what they own', async () => {
      await service.deleteUserData(USER);

      const deletedAt = expect.any(Date) as Date;
      expect(user.upsert).toHaveBeenCalledWith({
        where: { id: USER },
        create: { id: USER, deletedAt },
        update: { deletedAt },
      });
      const owned = { where: { createdById: USER } };
      expect(resume.deleteMany).toHaveBeenCalledWith(owned);
      expect(profileData.deleteMany).toHaveBeenCalledWith(owned);
      expect(job.deleteMany).toHaveBeenCalledWith(owned);
      expect(userPreferences.deleteMany).toHaveBeenCalledWith({
        where: { userId: USER },
      });
      // A new account of the same email goes on with the limits
      expect(usageCounter.deleteMany).not.toHaveBeenCalled();
    });

    it('takes the lock first, and deletes resumes before their profiles', async () => {
      await service.deleteUserData(USER);

      expect(orderOf($executeRaw)).toBeLessThan(orderOf(user.upsert));
      expect(orderOf(resume.deleteMany)).toBeLessThan(
        orderOf(profileData.deleteMany),
      );
    });
  });
});
