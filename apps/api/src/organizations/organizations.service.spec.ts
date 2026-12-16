import { UnauthorizedException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PrismaService } from '../prisma.service';
import {
  OrganizationsService,
  PERSONAL_ORGANIZATION_NAME,
} from './organizations.service';

const USER = 'user-1';

const personalOrg = {
  id: 'org-personal',
  name: PERSONAL_ORGANIZATION_NAME,
  type: 'PERSONAL',
  personalOwnerId: USER,
  createdAt: new Date('2026-01-01'),
  updatedAt: new Date('2026-01-01'),
};

describe('OrganizationsService', () => {
  let service: OrganizationsService;
  const organization = {
    findUnique: jest.fn(),
    findUniqueOrThrow: jest.fn(),
    create: jest.fn(),
    deleteMany: jest.fn(),
  };
  const membership = {
    findUnique: jest.fn(),
    findMany: jest.fn(),
    deleteMany: jest.fn(),
  };
  const deletedUser = { findUnique: jest.fn(), upsert: jest.fn() };
  const $executeRaw = jest.fn();
  const prisma = {
    organization,
    membership,
    deletedUser,
    $executeRaw,
    $transaction: (run: (tx: unknown) => Promise<unknown>) => run(prisma),
  };

  beforeEach(async () => {
    jest.resetAllMocks();

    const moduleRef = await Test.createTestingModule({
      providers: [
        OrganizationsService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = moduleRef.get(OrganizationsService);
  });

  describe('ensurePersonal', () => {
    it('returns the existing personal organization without creating one', async () => {
      organization.findUnique.mockResolvedValue(personalOrg);

      await expect(service.ensurePersonal(USER)).resolves.toBe(personalOrg);
      expect(organization.findUnique).toHaveBeenCalledWith({
        where: { personalOwnerId: USER },
      });
      expect(organization.create).not.toHaveBeenCalled();
    });

    it('creates the personal organization with the user as owner', async () => {
      organization.findUnique.mockResolvedValue(null);
      organization.create.mockResolvedValue(personalOrg);

      await expect(service.ensurePersonal(USER)).resolves.toBe(personalOrg);
      expect(organization.create).toHaveBeenCalledWith({
        data: {
          name: PERSONAL_ORGANIZATION_NAME,
          type: 'PERSONAL',
          personalOwnerId: USER,
          memberships: { create: { userId: USER, role: 'OWNER' } },
        },
      });
    });

    it('refuses a deleted user, checked under the lock', async () => {
      organization.findUnique.mockResolvedValue(null);
      deletedUser.findUnique.mockResolvedValue({ userId: USER });

      await expect(service.ensurePersonal(USER)).rejects.toThrow(
        UnauthorizedException,
      );
      expect(organization.create).not.toHaveBeenCalled();
      expect($executeRaw.mock.invocationCallOrder[0]).toBeLessThan(
        deletedUser.findUnique.mock.invocationCallOrder[0],
      );
    });

    it('reads the row of a parallel request that created it first', async () => {
      organization.findUnique.mockResolvedValue(null);
      organization.create.mockRejectedValue(
        Object.assign(new Error('Unique constraint failed'), {
          code: 'P2002',
        }),
      );
      organization.findUniqueOrThrow.mockResolvedValue(personalOrg);

      await expect(service.ensurePersonal(USER)).resolves.toBe(personalOrg);
      expect(organization.findUniqueOrThrow).toHaveBeenCalledWith({
        where: { personalOwnerId: USER },
      });
    });

    it('rethrows other database errors', async () => {
      const failure = Object.assign(new Error('connection lost'), {
        code: 'P1001',
      });
      organization.findUnique.mockResolvedValue(null);
      organization.create.mockRejectedValue(failure);

      await expect(service.ensurePersonal(USER)).rejects.toBe(failure);
      expect(organization.findUniqueOrThrow).not.toHaveBeenCalled();
    });
  });

  describe('deleteUserData', () => {
    it('marks the user deleted and removes their organization and memberships', async () => {
      await service.deleteUserData(USER);

      expect($executeRaw).toHaveBeenCalledTimes(1);
      expect(deletedUser.upsert).toHaveBeenCalledWith({
        where: { userId: USER },
        create: { userId: USER },
        update: {},
      });
      expect(organization.deleteMany).toHaveBeenCalledWith({
        where: { personalOwnerId: USER },
      });
      expect(membership.deleteMany).toHaveBeenCalledWith({
        where: { userId: USER },
      });
    });
  });

  describe('listForUser', () => {
    it('ensures the personal organization, then lists memberships with roles', async () => {
      organization.findUnique.mockResolvedValue(personalOrg);
      membership.findMany.mockResolvedValue([
        {
          orgId: personalOrg.id,
          userId: USER,
          role: 'OWNER',
          organization: personalOrg,
        },
        {
          orgId: 'org-acme',
          userId: USER,
          role: 'MEMBER',
          organization: { id: 'org-acme', name: 'Acme', type: 'COMPANY' },
        },
      ]);

      await expect(service.listForUser(USER)).resolves.toEqual([
        {
          id: personalOrg.id,
          name: 'Personal',
          type: 'PERSONAL',
          role: 'OWNER',
        },
        { id: 'org-acme', name: 'Acme', type: 'COMPANY', role: 'MEMBER' },
      ]);
      expect(membership.findMany).toHaveBeenCalledWith({
        where: { userId: USER },
        select: {
          role: true,
          organization: { select: { id: true, name: true, type: true } },
        },
        orderBy: { createdAt: 'asc' },
      });
    });
  });

  describe('findMembership', () => {
    it('looks the membership up by organization and user', async () => {
      membership.findUnique.mockResolvedValue(null);

      await expect(service.findMembership('org-1', USER)).resolves.toBeNull();
      expect(membership.findUnique).toHaveBeenCalledWith({
        where: { orgId_userId: { orgId: 'org-1', userId: USER } },
      });
    });
  });
});
