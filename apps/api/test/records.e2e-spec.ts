import { randomUUID } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import { AccessModule } from '../src/access/access.module';
import { EntitlementsModule } from '../src/entitlements/entitlements.module';
import { AccountErasure, lockActiveUser } from '../src/auth';
import { FREE_PLAN } from '../src/entitlements/plans';
import { PrismaModule } from '../src/prisma.module';
import { PrismaService } from '../src/prisma.service';
import { RendererClient, RendererRefusal } from '../src/prints/renderer-client';
import { ProfileDataService } from '../src/profile-data/profile-data.service';
import { PageQueue } from '../src/resume-links/page-queue';
import { PageTickets } from '../src/resume-links/page-tickets';
import { Handles } from '../src/resume-links/handles';
import { ResumeLinksService } from '../src/resume-links/resume-links.service';
import { SharedPages } from '../src/resume-links/shared-pages';
import { OpenLinks } from '../src/resume-links/open-links';
import { SharedResumesService } from '../src/resume-links/shared-resumes.service';
import { UsersModule } from '../src/users/users.module';
import { UsersService } from '../src/users/users.service';
import { deleteUserData } from './delete-user-data';
import { setPlans } from './set-plans';
import { untilWaiting } from './waiting-for-locks';

/** What the records of a user rely on Postgres for: locks, keys, order. */
/** An account whose limits are its own. */
const accountOf = (userId: string) => ({ userId, limitsId: userId });

describe('records of a user (e2e)', () => {
  const run = `e2e-records-${process.pid}-${Date.now()}`;
  let count = 0;
  let userId: string;
  let app: TestingModule;
  let users: UsersService;
  let prisma: PrismaService;
  let profiles: ProfileDataService;
  let links: ResumeLinksService;
  let shared: SharedResumesService;
  let openLinks: OpenLinks;

  const addProfile = (owner = userId) =>
    profiles.create(accountOf(owner), { title: 'CV', content: {} });

  const addLink = async (owner = userId) => {
    const { id } = await addProfile(owner);
    return links.create(accountOf(owner), {
      profileDataId: id,
      templateId: 'classic',
    });
  };

  const sharedPage = jest.fn<Promise<string>, [{ data: unknown }]>(() =>
    Promise.resolve('<html>'),
  );

  beforeAll(async () => {
    app = await Test.createTestingModule({
      imports: [PrismaModule, AccessModule, EntitlementsModule, UsersModule],
      providers: [
        ProfileDataService,
        Handles,
        ResumeLinksService,
        OpenLinks,
        SharedResumesService,
        SharedPages,
        PageQueue,
        PageTickets,
        { provide: RendererClient, useValue: { sharedPage } },
      ],
    }).compile();
    await app.init();
    users = app.get(UsersService);
    prisma = app.get(PrismaService);
    profiles = app.get(ProfileDataService);
    openLinks = app.get(OpenLinks);
    links = app.get(ResumeLinksService);
    shared = app.get(SharedResumesService);
  });

  beforeEach(() => {
    userId = `${run}-${++count}`;
  });

  afterEach(() => jest.restoreAllMocks());

  afterAll(async () => {
    const createdById = { startsWith: run };
    await prisma.resumeLink.deleteMany({ where: { createdById } });
    await prisma.profileData.deleteMany({ where: { createdById } });
    await prisma.job.deleteMany({ where: { createdById } });
    await prisma.userPreferences.deleteMany({ where: { userId: createdById } });
    await prisma.usageCounter.deleteMany({ where: { userId: createdById } });
    await prisma.accountPlan.deleteMany({ where: { limitsId: createdById } });
    await prisma.user.deleteMany({ where: { id: createdById } });
    await prisma.account.deleteMany({ where: { id: createdById } });
    await app.close();
  });

  describe('profiles', () => {
    it('lets only one of many saves of the same version pass', async () => {
      const { id, updatedAt } = await addProfile();

      const saves = await Promise.allSettled(
        Array.from({ length: 5 }, (_, index) =>
          profiles.update(id, accountOf(userId), {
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

    it('keep their look until another is saved, and give it to a copy', async () => {
      const account = accountOf(userId);
      const look = {
        templateId: 'modern',
        settings: { font: 'inter' as const },
      };
      const { id } = await addProfile();
      await expect(profiles.findOne(id, userId)).resolves.toMatchObject({
        look: null,
      });

      await profiles.update(id, account, { look });
      const renamed = await profiles.update(id, account, { title: 'New' });
      expect(renamed).toMatchObject({ title: 'New', look });
      await expect(profiles.duplicate(id, account)).resolves.toMatchObject({
        look,
      });
    });

    it('take no look links could not be shown with, but are saved while templates cannot be checked', async () => {
      const account = accountOf(userId);
      const { id } = await addProfile();
      const change = {
        title: 'New',
        look: { templateId: 'gone', settings: {} },
      };

      sharedPage.mockRejectedValueOnce(new RendererRefusal(404));
      await expect(profiles.update(id, account, change)).rejects.toThrow(
        BadRequestException,
      );
      await expect(profiles.findOne(id, userId)).resolves.toMatchObject({
        title: 'CV',
        look: null,
      });

      sharedPage.mockRejectedValueOnce(new RendererRefusal(503));
      await expect(profiles.update(id, account, change)).resolves.toMatchObject(
        change,
      );
    });

    it('answers 404 when the profile is deleted at the same moment', async () => {
      const { id } = await addProfile();
      let refused: Promise<void> | undefined;

      await prisma.$transaction(async (tx) => {
        await tx.profileData.delete({ where: { id } });
        refused = expect(profiles.remove(id, userId)).rejects.toThrow(
          NotFoundException,
        );
        await untilWaiting(prisma);
      });
      await refused;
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

  describe('links to resumes', () => {
    it('lists every link of the user once, the latest change first', async () => {
      const { id: profileDataId } = await addProfile();
      const days = [1, 3, 2, 3, 3];
      await prisma.resumeLink.createMany({
        data: days.map((day, index) => ({
          id: `${userId}-${index}`,
          code: `${userId}-${index}`,
          access: 'ANYONE',
          profileDataId,
          templateId: 'classic',
          createdById: userId,
          updatedAt: new Date(Date.UTC(2026, 0, day)),
        })),
      });
      await addLink(`${userId}-other`);

      const ids: string[] = [];
      let cursor: string | undefined;
      do {
        const page = await links.findPage(accountOf(userId), {
          limit: 2,
          cursor,
        });
        ids.push(...page.items.map(({ id }) => id));
        cursor = page.nextCursor ?? undefined;
      } while (cursor !== undefined && ids.length <= days.length);

      // Of the same moment: by id, so that no page skips or repeats one
      expect(ids).toEqual([4, 3, 1, 2, 0].map((index) => `${userId}-${index}`));
    });

    it('shows readers the profile as it was last saved', async () => {
      const { id, code, profileDataId } = await addLink();
      const readerSees = async () => {
        sharedPage.mockClear();
        const look = () => openLinks.open(code, undefined);
        await shared.page(look, {
          ticket: randomUUID(),
          signal: new AbortController().signal,
        });
        return sharedPage.mock.calls[0]?.[0];
      };
      await expect(readerSees()).resolves.toMatchObject({ data: {} });
      // Nothing has changed, so the same page is shown
      await expect(readerSees()).resolves.toBeUndefined();

      const content = { basics: { name: 'Jane', phone: '+34 600 000 000' } };
      await profiles.update(profileDataId, accountOf(userId), { content });
      await expect(readerSees()).resolves.toMatchObject({
        data: { basics: { name: 'Jane' } },
      });

      await links.update(id, accountOf(userId), { hidden: [] });
      await expect(readerSees()).resolves.toMatchObject({ data: content });
    });

    describe('that follow their profile', () => {
      const LOOK = {
        templateId: 'modern',
        settings: { language: 'es' as const, accentColor: '#112233' },
      };
      const OWN = { templateId: 'classic', settings: {} };

      const readerSees = async (code: string) => {
        sharedPage.mockClear();
        await shared.page(() => openLinks.open(code, undefined), {
          ticket: randomUUID(),
          signal: new AbortController().signal,
        });
        return sharedPage.mock.calls[0]?.[0];
      };

      it('show its saved look, and their own before one is saved', async () => {
        const account = accountOf(userId);
        const { id } = await addProfile();
        const link = await links.create(account, {
          profileDataId: id,
          ...OWN,
          followsProfile: true,
        });
        expect(link).toMatchObject({ ...OWN, followsProfile: true });
        await expect(readerSees(link.code)).resolves.toMatchObject(OWN);

        await profiles.update(id, account, { look: LOOK });
        await expect(readerSees(link.code)).resolves.toMatchObject(LOOK);
        const { items } = await links.findPage(account, {});
        expect(items).toEqual([expect.objectContaining(LOOK)]);
      });

      it('stop when a look is chosen for the link, and may follow again', async () => {
        const account = accountOf(userId);
        const { id } = await profiles.create(account, {
          title: 'CV',
          content: {},
          look: LOOK,
        });
        const link = await links.create(account, { profileDataId: id, ...OWN });
        expect(link).toMatchObject({ ...OWN, followsProfile: false });

        const following = await links.update(link.id, account, {
          followsProfile: true,
        });
        expect(following).toMatchObject(LOOK);
        // Other options leave it as it is
        await expect(
          links.update(link.id, account, { access: 'SIGNED_IN' }),
        ).resolves.toMatchObject({ followsProfile: true });
        await expect(
          links.update(link.id, account, { templateId: 'simple' }),
        ).resolves.toMatchObject({
          templateId: 'simple',
          settings: LOOK.settings,
          followsProfile: false,
        });
      });
    });

    it('hides the phone and the references unless told otherwise', async () => {
      const link = await addLink();
      expect(link).toMatchObject({
        access: 'ANYONE',
        hidden: ['phone', 'references'],
      });

      await expect(
        links.update(link.id, accountOf(userId), {
          access: 'SIGNED_IN',
          hidden: [],
        }),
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

    describe('with names', () => {
      const newPerson = async (name: string) => {
        const id = `${run}-${++count}`;
        await prisma.account.create({
          data: { id, name, email: `${id}@example.com` },
        });
        return id;
      };
      const handleOf = async (owner: string) =>
        (await links.findPage(accountOf(owner), {})).handleName;
      /** A name of nobody else in the database. */
      const unique = () => `Жанна ${randomUUID().slice(0, 8)}`;

      it('start with the name of the user, numbered when it is taken', async () => {
        const name = unique();
        const base = name.replace('Жанна ', 'zhanna-');
        const [first, second] = [await newPerson(name), await newPerson(name)];

        // Tabs opened at once agree on one
        const asked = await Promise.all([1, 2, 3].map(() => handleOf(first)));
        expect(asked).toEqual([base, base, base]);
        expect(await handleOf(second)).toBe(`${base}-2`);

        await prisma.account.update({
          where: { id: first },
          data: { name: 'New Name' },
        });
        expect(await handleOf(first)).toBe(base);
      });

      it('open by the name and by the code, until the name is changed', async () => {
        const owner = await newPerson(unique());
        const { id, code } = await addLink(owner);
        const opened = async (key: string) =>
          (await openLinks.open(key, undefined)).id;

        const named = await links.update(id, accountOf(owner), {
          name: 'Бэкенд для банка',
        });
        expect(named).toMatchObject({ code, name: 'bekend-dlya-banka' });
        const key = `${named.handleName}~${named.name}`;
        expect(await opened(key)).toBe(id);
        expect(await opened(code)).toBe(id);

        // Another change leaves the name alone
        await links.update(id, accountOf(owner), { hidden: [] });
        expect(await opened(key)).toBe(id);

        await links.update(id, accountOf(owner), { name: '' });
        await expect(opened(key)).rejects.toThrow(NotFoundException);
        expect(await opened(code)).toBe(id);
      });

      it('have each name once for a user, but others may have the same', async () => {
        const owner = await newPerson(unique());
        const [one, two] = [await addLink(owner), await addLink(owner)];
        const stranger = await newPerson(unique());
        const { id } = await addLink(stranger);
        await links.update(one.id, accountOf(owner), { name: 'CV' });

        await expect(
          links.update(two.id, accountOf(owner), { name: 'cv!' }),
        ).rejects.toMatchObject({ response: { code: 'LINK_NAME_TAKEN' } });
        await expect(
          links.update(id, accountOf(stranger), { name: 'cv' }),
        ).resolves.toMatchObject({ name: 'cv' });
        await expect(
          links.update(two.id, accountOf(owner), { name: '李' }),
        ).rejects.toThrow(BadRequestException);
      });

      it('leave no name of a deleted user, and nobody else gets it', async () => {
        const fullName = unique();
        const owner = await newPerson(fullName);
        const name = await handleOf(owner);
        await prisma.$transaction(async (tx) => {
          const account = await lockActiveUser(tx, owner);
          await new AccountErasure(users).erase(tx, account!);
        });

        expect(await prisma.handle.count({ where: { name: name! } })).toBe(0);
        await expect(handleOf(owner)).rejects.toThrow();
        // Else the addresses in old letters would open resumes of a namesake
        expect(await handleOf(await newPerson(fullName))).toBe(`${name}-2`);
      });
    });

    describe('closed with a save', () => {
      const linksOf = async (owner: string) =>
        (await links.findPage(accountOf(owner), {})).items.map(({ id }) => id);
      const content = { basics: { name: 'Ann' } };

      it('go together with it, and only those of the profile', async () => {
        const other = await addLink();
        const { profileDataId } = await addLink();

        await profiles.update(profileDataId, accountOf(userId), {
          content,
          closeLinks: true,
        });
        expect(await linksOf(userId)).toEqual([other.id]);
      });

      it('stay when it is refused', async () => {
        const { id, profileDataId } = await addLink();
        const save = (owner: string, updatedAt?: string) =>
          profiles.update(profileDataId, accountOf(owner), {
            content,
            closeLinks: true,
            updatedAt,
          });

        await expect(save(userId, new Date(0).toISOString())).rejects.toThrow(
          ConflictException,
        );
        await expect(save(`${userId}-stranger`)).rejects.toThrow(
          NotFoundException,
        );
        expect(await linksOf(userId)).toEqual([id]);
      });

      it('stay when it brings one name too many', async () => {
        for (const name of ['A', 'B', 'C']) {
          await profiles.create(accountOf(userId), {
            title: 'CV',
            content: { basics: { name } },
          });
        }
        const { id, profileDataId } = await addLink();
        process.env.COMPANIES_ENABLED = 'true';
        try {
          await expect(
            profiles.update(profileDataId, accountOf(userId), {
              content,
              closeLinks: true,
            }),
          ).rejects.toMatchObject({ response: { metric: 'names' } });
        } finally {
          delete process.env.COMPANIES_ENABLED;
        }
        expect(await linksOf(userId)).toEqual([id]);
      });
    });

    it('closes the links of a deleted profile', async () => {
      const { id, profileDataId } = await addLink();

      await profiles.remove(profileDataId, userId);

      await expect(
        prisma.resumeLink.findUnique({ where: { id } }),
      ).resolves.toBeNull();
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
        await untilWaiting(prisma);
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
        await expect(
          links.update(id, accountOf(userId), { templateId }),
        ).rejects.toThrow(BadRequestException);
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
        links.update(id, accountOf(stranger), { hidden: [] }),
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

  describe('plans', () => {
    it('allow more until their end, and delete nothing then', async () => {
      for (let i = 0; i < FREE_PLAN.profiles; i++) await addProfile();
      await expect(addProfile()).rejects.toThrow('profiles');
      await setPlans(prisma, userId, [{ plan: 'PLUS', endsAt: null }]);
      await addProfile();

      await setPlans(prisma, userId, [{ plan: 'PLUS', endsAt: new Date() }]);
      await expect(addProfile()).rejects.toThrow('profiles');
      const where = { createdById: userId };
      await expect(prisma.profileData.count({ where })).resolves.toBe(
        FREE_PLAN.profiles + 1,
      );
    });
  });

  describe('deletion of an account', () => {
    it('deletes what the user owns but the used limits, and nothing of others', async () => {
      const other = `${userId}-other`;
      for (const owner of [userId, other]) {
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

      await deleteUserData(app, userId);
      await deleteUserData(app, userId);

      await expect(left(userId)).resolves.toEqual({
        profiles: 0,
        links: 0,
        jobs: 0,
        preferences: 0,
        counters: 1,
      });
      await expect(left(other)).resolves.toEqual({
        profiles: 1,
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
        deletion = deleteUserData(app, userId);
        await untilWaiting(prisma);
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
