import {
  BadRequestException,
  ConflictException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { EntitlementsModule } from '../src/entitlements/entitlements.module';
import { FREE_PLAN } from '../src/entitlements/plans';
import { PrismaModule } from '../src/prisma.module';
import { PrismaService } from '../src/prisma.service';
import { RendererClient, RendererRefusal } from '../src/prints/renderer-client';
import { ProfileDataService } from '../src/profile-data/profile-data.service';
import { ResumeLinksService } from '../src/resume-links/resume-links.service';
import { ResumesService } from '../src/resumes/resumes.service';
import { UsersModule } from '../src/users/users.module';
import { UsersService } from '../src/users/users.service';

/** What the records of a user rely on Postgres for: locks, keys, order. */
/** An account whose limits are its own. */
const accountOf = (userId: string) => ({ userId, limitsId: userId });

describe('records of a user (e2e)', () => {
  const run = `e2e-records-${process.pid}-${Date.now()}`;
  let count = 0;
  let userId: string;
  let close: () => Promise<void>;
  let prisma: PrismaService;
  let profiles: ProfileDataService;
  let resumes: ResumesService;
  let users: UsersService;
  let links: ResumeLinksService;

  const addProfile = (owner = userId) =>
    profiles.create(owner, { title: 'CV', content: {} });
  const addResume = async (owner = userId) => {
    const { id } = await addProfile(owner);
    return resumes.create(owner, {
      title: 'Resume',
      profileDataId: id,
      templateId: 'classic',
    });
  };

  const addLink = async (owner = userId) => {
    const { id } = await addProfile(owner);
    return links.create(accountOf(owner), {
      profileDataId: id,
      templateId: 'classic',
    });
  };

  const sharedPage = jest.fn(() => Promise.resolve('<html>'));

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [PrismaModule, EntitlementsModule, UsersModule],
      providers: [
        ProfileDataService,
        ResumesService,
        ResumeLinksService,
        { provide: RendererClient, useValue: { sharedPage } },
      ],
    }).compile();
    await moduleRef.init();
    close = () => moduleRef.close();
    prisma = moduleRef.get(PrismaService);
    profiles = moduleRef.get(ProfileDataService);
    resumes = moduleRef.get(ResumesService);
    users = moduleRef.get(UsersService);
    links = moduleRef.get(ResumeLinksService);
  });

  beforeEach(() => {
    userId = `${run}-${++count}`;
  });

  afterEach(() => jest.restoreAllMocks());

  afterAll(async () => {
    const createdById = { startsWith: run };
    await prisma.resume.deleteMany({ where: { createdById } });
    await prisma.resumeLink.deleteMany({ where: { createdById } });
    await prisma.profileData.deleteMany({ where: { createdById } });
    await prisma.job.deleteMany({ where: { createdById } });
    await prisma.userPreferences.deleteMany({ where: { userId: createdById } });
    await prisma.usageCounter.deleteMany({ where: { userId: createdById } });
    await prisma.user.deleteMany({ where: { id: createdById } });
    await close();
  });

  describe('profiles', () => {
    it('lets only one of many saves of the same version pass', async () => {
      const { id, updatedAt } = await addProfile();

      const saves = await Promise.allSettled(
        Array.from({ length: 5 }, (_, index) =>
          profiles.update(id, userId, {
            title: `CV ${index}`,
            updatedAt: updatedAt.toISOString(),
          }),
        ),
      );

      const saved = saves.flatMap((save) =>
        save.status === 'fulfilled' ? [save.value] : [],
      );
      const refused = saves.flatMap((save) =>
        save.status === 'rejected' ? [save.reason as unknown] : [],
      );
      expect(saved).toHaveLength(1);
      expect(refused).toHaveLength(4);
      for (const error of refused) {
        expect(error).toBeInstanceOf(ConflictException);
      }
      await expect(profiles.findOne(id, userId)).resolves.toEqual(saved[0]);
    });

    it('answers 409 when a resume appears between the check and the delete', async () => {
      const { profileDataId } = await addResume();
      jest.spyOn(prisma.resume, 'count').mockResolvedValue(0);

      await expect(profiles.remove(profileDataId, userId)).rejects.toThrow(
        ConflictException,
      );
    });

    it('takes no cursor of a list in another order', async () => {
      await addProfile();
      await addProfile();
      const { nextCursor } = await profiles.findPage(userId, { limit: 1 });

      await expect(
        profiles.findPage(userId, { sort: 'title_asc', cursor: nextCursor! }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('resumes', () => {
    it('lists every resume of the user once, the latest change first', async () => {
      const { id: profileDataId } = await addProfile();
      const days = [1, 3, 2, 3, 3];
      await prisma.resume.createMany({
        data: days.map((day, index) => ({
          id: `${userId}-${index}`,
          title: 'Resume',
          profileDataId,
          templateId: 'classic',
          createdById: userId,
          updatedAt: new Date(Date.UTC(2026, 0, day)),
        })),
      });
      await addResume(`${userId}-other`);

      const ids: string[] = [];
      let cursor: string | undefined;
      do {
        const page = await resumes.findPage(userId, { limit: 2, cursor });
        ids.push(...page.items.map(({ id }) => id));
        cursor = page.nextCursor ?? undefined;
      } while (cursor !== undefined && ids.length <= days.length);

      // Of the same moment: by id, so that no page skips or repeats one
      expect(ids).toEqual([4, 3, 1, 2, 0].map((index) => `${userId}-${index}`));
    });
  });

  describe('links to resumes', () => {
    const contentOf = async (id: string) =>
      (await prisma.resumeLink.findUniqueOrThrow({ where: { id } })).content;

    it('shows readers an edit only once it is published, at the same address', async () => {
      const { id, code, profileDataId } = await addLink();
      const edited = { basics: { name: 'Jane' } };

      await profiles.update(profileDataId, userId, { content: edited });
      await expect(contentOf(id)).resolves.toEqual({});
      const { items } = await links.findPage(accountOf(userId), {});
      expect(items).toMatchObject([{ id, outdated: true }]);

      await expect(links.publish(id, userId)).resolves.toMatchObject({
        code,
        outdated: false,
      });
      await expect(contentOf(id)).resolves.toEqual(edited);
    });

    it('is not outdated by a new private title of the profile', async () => {
      const { profileDataId } = await addLink();

      await profiles.update(profileDataId, userId, { title: 'For Acme' });

      const { items } = await links.findPage(accountOf(userId), {});
      expect(items).toMatchObject([
        { outdated: false, profileDataTitle: 'For Acme' },
      ]);
    });

    it('hides the phone and the references unless told otherwise', async () => {
      const link = await addLink();
      expect(link).toMatchObject({
        access: 'ANYONE',
        hidden: ['phone', 'references'],
      });

      await expect(
        links.update(link.id, userId, { access: 'SIGNED_IN', hidden: [] }),
      ).resolves.toMatchObject({
        access: 'SIGNED_IN',
        hidden: [],
        templateId: 'classic',
      });
    });

    it('keeps the limit when links are made at the same moment', async () => {
      const { id: profileDataId } = await addProfile();

      const made = await Promise.allSettled(
        Array.from({ length: FREE_PLAN.links + 3 }, () =>
          links.create(accountOf(userId), {
            profileDataId,
            templateId: 'classic',
          }),
        ),
      );

      expect(made.filter(({ status }) => status === 'fulfilled')).toHaveLength(
        FREE_PLAN.links,
      );
    });

    it('closes the links of a deleted profile', async () => {
      const { id, profileDataId } = await addLink();

      await profiles.remove(profileDataId, userId);

      await expect(
        prisma.resumeLink.findUnique({ where: { id } }),
      ).resolves.toBeNull();
    });

    it('publishes the profile as it is when the copy is written', async () => {
      const { id, profileDataId } = await addLink();
      const latest = { basics: { name: 'Latest' } };
      let publishing: Promise<unknown> | undefined;

      await prisma.$transaction(async (tx) => {
        // Another publishing of the same link is about to end
        await tx.resumeLink.update({ where: { id }, data: { hidden: [] } });
        publishing = links.publish(id, userId);
        await new Promise((resolve) => setTimeout(resolve, 300));
        await profiles.update(profileDataId, userId, { content: latest });
      });
      await publishing;

      await expect(contentOf(id)).resolves.toEqual(latest);
    });

    it('answers 400 when the profile is deleted at the same moment', async () => {
      const { id: profileDataId } = await addProfile();
      let refused: Promise<void> | undefined;

      await prisma.$transaction(async (tx) => {
        await tx.profileData.delete({ where: { id: profileDataId } });
        refused = expect(
          links.create(accountOf(userId), {
            profileDataId,
            templateId: 'classic',
          }),
        ).rejects.toThrow(BadRequestException);
        await new Promise((resolve) => setTimeout(resolve, 300));
      });
      await refused;
    });

    it('takes no template the renderer does not know', async () => {
      const { id, profileDataId } = await addLink();
      sharedPage.mockRejectedValue(new RendererRefusal(404));
      try {
        const templateId = 'clasic';
        await expect(
          links.create(accountOf(userId), { profileDataId, templateId }),
        ).rejects.toThrow(BadRequestException);
        await expect(links.update(id, userId, { templateId })).rejects.toThrow(
          BadRequestException,
        );
      } finally {
        sharedPage.mockResolvedValue('<html>');
      }
    });

    it('stops a user from sharing until it is allowed again', async () => {
      const { id, profileDataId } = await addLink();
      const share = () =>
        links.create(accountOf(userId), {
          profileDataId,
          templateId: 'classic',
        });

      await users.setSharingBlocked(userId, true);
      await expect(share()).rejects.toMatchObject({
        status: 403,
        response: { code: 'SHARING_BLOCKED' },
      });
      await expect(
        links.findPage(accountOf(userId), {}),
      ).resolves.toMatchObject({
        blocked: true,
        items: [{ id }],
      });

      await users.setSharingBlocked(userId, false);
      await expect(share()).resolves.toBeDefined();
      await expect(
        links.findPage(accountOf(userId), {}),
      ).resolves.toMatchObject({
        blocked: false,
      });
    });

    it('can be blocked before the user has stored anything', async () => {
      await users.setSharingBlocked(userId, true);
      await expect(addLink()).rejects.toThrow('may not share');
    });

    it('keeps the block for a new account of the same email', async () => {
      await users.setSharingBlocked('first-account', true);
      const { id: profileDataId } = await addProfile();
      const again = { userId, limitsId: 'first-account' };

      await expect(
        links.create(again, { profileDataId, templateId: 'classic' }),
      ).rejects.toThrow('may not share');
      await expect(links.findPage(again, {})).resolves.toMatchObject({
        blocked: true,
      });
    });

    it('gives a stranger nothing', async () => {
      const { id, profileDataId } = await addLink();
      const stranger = `${userId}-stranger`;

      for (const attempt of [
        links.update(id, stranger, { hidden: [] }),
        links.publish(id, stranger),
        links.remove(id, stranger),
      ]) {
        await expect(attempt).rejects.toThrow(NotFoundException);
      }
      await expect(
        links.create(accountOf(stranger), {
          profileDataId,
          templateId: 'classic',
        }),
      ).rejects.toThrow(BadRequestException);
      await expect(
        links.findPage(accountOf(stranger), {}),
      ).resolves.toMatchObject({
        items: [],
      });
      await expect(links.remove(id, userId)).resolves.toBeUndefined();
    });
  });

  describe('deletion of an account', () => {
    it('deletes what the user owns but the used limits, and nothing of others', async () => {
      const other = `${userId}-other`;
      for (const owner of [userId, other]) {
        await addResume(owner);
        await addLink(owner);
        await prisma.job.create({
          data: {
            createdById: owner,
            type: 'PRINT',
            fileName: '',
            usePeriodStart: new Date(),
          },
        });
        await prisma.userPreferences.create({
          data: { userId: owner },
        });
        await prisma.usageCounter.create({
          data: {
            userId: owner,
            metric: 'prints',
            periodStart: new Date(),
            value: 1,
          },
        });
      }
      const left = async (owner: string) => ({
        resumes: await prisma.resume.count({ where: { createdById: owner } }),
        profiles: await prisma.profileData.count({
          where: { createdById: owner },
        }),
        links: await prisma.resumeLink.count({
          where: { createdById: owner },
        }),
        jobs: await prisma.job.count({ where: { createdById: owner } }),
        preferences: await prisma.userPreferences.count({
          where: { userId: owner },
        }),
        counters: await prisma.usageCounter.count({ where: { userId: owner } }),
      });

      await users.deleteUserData(userId);
      await users.deleteUserData(userId);

      await expect(left(userId)).resolves.toEqual({
        resumes: 0,
        profiles: 0,
        links: 0,
        jobs: 0,
        preferences: 0,
        counters: 1,
      });
      await expect(left(other)).resolves.toEqual({
        resumes: 1,
        profiles: 2,
        links: 1,
        jobs: 1,
        preferences: 1,
        counters: 1,
      });
      await expect(addProfile()).rejects.toThrow(UnauthorizedException);
    });

    it('waits for a record that is being stored, and deletes it too', async () => {
      await prisma.user.create({ data: { id: userId } });
      let deletion: Promise<void> | undefined;

      await prisma.$transaction(async (tx) => {
        await users.lockActive(tx, userId);
        deletion = users.deleteUserData(userId);
        // Long enough for a deletion that does not wait to be over
        await new Promise((resolve) => setTimeout(resolve, 300));
        await tx.profileData.create({
          data: { title: 'CV', content: {}, createdById: userId },
        });
      });
      await deletion;

      const where = { createdById: userId };
      await expect(prisma.profileData.count({ where })).resolves.toBe(0);
    });
  });
});
