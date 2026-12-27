import { hashSync } from 'bcrypt';

import { PrismaService } from '../../src/prisma.service';
import { deleteAccountsAgain } from '../../src/delete-accounts-again';
import { cookiesOf, PASSWORD, useAuthApp } from './auth-app';

const RUN = `e2e-delete-${process.pid}-${Date.now()}`;

/** An account goes with everything the api keeps of the person, or not at all. */
describe('deleting an account (e2e)', () => {
  const prisma = new PrismaService();
  const passwordHash = hashSync(PASSWORD, 4);

  // Before `useAuthApp`, whose hook closes the connection
  afterAll(async () => {
    const startsWith = RUN;
    const organizationId = { startsWith };
    await prisma.$executeRawUnsafe(
      'DROP TRIGGER IF EXISTS e2e_refuse ON "Notification"',
    );
    await prisma.$executeRawUnsafe('DROP FUNCTION IF EXISTS e2e_refuse()');
    await prisma.profileData.deleteMany({
      where: { createdById: { startsWith } },
    });
    await prisma.employee.deleteMany({ where: { organizationId } });
    await prisma.organizationManager.deleteMany({ where: { organizationId } });
    await prisma.user.deleteMany({ where: { id: { startsWith } } });
    await prisma.organization.deleteMany({ where: { id: { startsWith } } });
    await prisma.company.deleteMany({ where: { id: { startsWith } } });
    await prisma.refreshToken.deleteMany({
      where: { userId: { startsWith } },
    });
    await prisma.account.deleteMany({ where: { id: { startsWith } } });
  });

  const { login, post } = useAuthApp({
    override: (builder) =>
      builder.overrideProvider(PrismaService).useValue(prisma),
  });

  let count = 0;
  /** An account with a profile of its own. */
  const newAccount = async (organizationId?: string) => {
    const id = `${RUN}-${++count}`;
    const email = `${id}@example.com`;
    await prisma.account.create({
      data: { id, email, name: RUN, passwordHash, emailVerified: new Date() },
    });
    await prisma.user.create({ data: { id, organizationId } });
    await prisma.profileData.create({
      data: { title: 'CV', content: {}, createdById: id, organizationId },
    });
    return { id, email };
  };
  /** A company with its owner and an employee who manages it too. */
  const newCompany = async () => {
    const organizationId = `${RUN}-company-${++count}`;
    const employeeId = `${organizationId}-ada`;
    await prisma.organization.create({
      data: { id: organizationId, name: 'Acme', limitsId: organizationId },
    });
    const owner = await newAccount(organizationId);
    const ada = await newAccount(organizationId);
    await prisma.organizationManager.createMany({
      data: [
        { userId: owner.id, organizationId, role: 'OWNER' },
        { userId: ada.id, organizationId, role: 'MANAGER' },
      ],
    });
    await prisma.employee.create({
      data: {
        id: employeeId,
        organizationId,
        fullName: 'Ada',
        userId: ada.id,
      },
    });
    await prisma.company.create({
      data: { id: organizationId, ownerId: owner.id },
    });
    await prisma.account.update({
      where: { id: ada.id },
      data: { companyId: organizationId, employeeId },
    });
    await prisma.userPreferences.create({ data: { userId: ada.id } });
    return { organizationId, owner, ada };
  };
  const remove = async (email: string) => {
    const cookies = cookiesOf(await login(email).expect(200));
    return post('delete-account', { password: PASSWORD }, { cookies });
  };
  /** Whether the account and the user are marked deleted, and what is left. */
  const stateOf = async (id: string) => {
    const [account, user, profiles, preferences] = await Promise.all([
      prisma.account.findUnique({ where: { id } }),
      prisma.user.findUnique({ where: { id } }),
      prisma.profileData.count({ where: { createdById: id } }),
      prisma.userPreferences.count({ where: { userId: id } }),
    ]);
    return {
      account: account?.email ?? null,
      user: user?.deletedAt ? 'deleted' : 'active',
      records: profiles + preferences,
    };
  };
  const GONE = { account: null, user: 'deleted', records: 0 };

  it('has deleted the data by the time it answers', async () => {
    const { id, email } = await newAccount();
    const other = await newAccount();

    expect((await remove(email)).status).toBe(200);

    expect(await stateOf(id)).toEqual(GONE);
    expect(await stateOf(other.id)).toMatchObject({
      user: 'active',
      records: 1,
    });
  });

  it('takes the company of an owner along, with its accounts', async () => {
    const { organizationId, owner, ada } = await newCompany();

    expect((await remove(owner.email)).status).toBe(200);

    expect(await stateOf(owner.id)).toEqual(GONE);
    expect(await stateOf(ada.id)).toEqual(GONE);
    const where = { id: organizationId };
    expect(await prisma.organization.count({ where })).toBe(0);
    expect(await prisma.company.count({ where })).toBe(0);
  });

  it('changes nothing when a part of the data cannot be deleted', async () => {
    const { id, email } = await newAccount();
    const other = await newAccount();
    await prisma.notification.create({
      data: {
        userId: id,
        type: 'PROFILE_CHANGED',
        profileDataId: (
          await prisma.profileData.findFirstOrThrow({
            where: { createdById: other.id },
          })
        ).id,
      },
    });
    // The last table the deletion comes to
    await prisma.$executeRawUnsafe(
      `CREATE FUNCTION e2e_refuse() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'refused'; END $$`,
    );
    await prisma.$executeRawUnsafe(
      `CREATE TRIGGER e2e_refuse BEFORE DELETE ON "Notification" FOR EACH ROW WHEN (OLD."userId" = '${id}') EXECUTE FUNCTION e2e_refuse()`,
    );

    expect((await remove(email)).status).toBe(500);

    expect(await stateOf(id)).toEqual({
      account: email,
      user: 'active',
      records: 1,
    });
    await login(email).expect(200);
    await prisma.$executeRawUnsafe('DROP TRIGGER e2e_refuse ON "Notification"');
    expect((await remove(email)).status).toBe(200);
    expect(await stateOf(id)).toEqual(GONE);
  });

  it('is done again for the accounts a restored dump brings back', async () => {
    const restored = await newAccount();
    const { owner, ada } = await newCompany();
    const halfway = await newAccount();
    await prisma.account.update({
      where: { id: halfway.id },
      data: { deletedAt: new Date(), email: null },
    });
    const stays = await newAccount();
    const missing = `${RUN}-missing`;
    // The employee once more on its own, as in the list of those deleted
    const ids = [restored.id, owner.id, ada.id, halfway.id, missing];

    await deleteAccountsAgain(ids);
    await deleteAccountsAgain(ids);

    for (const { id } of [restored, owner, ada, halfway]) {
      expect(await stateOf(id)).toEqual(GONE);
    }
    expect(await stateOf(stays.id)).toMatchObject({
      user: 'active',
      records: 1,
    });
    expect(
      await prisma.account.count({
        where: { id: { in: ids }, emailHash: { not: null } },
      }),
    ).toBe(0);
  });
});
