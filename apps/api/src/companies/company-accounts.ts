import { lockCompany } from '../access/membership';
import { ManagerRole, type Prisma } from '../generated/client';
import { lockUser } from '../users/users.service';

/**
 * What the accounts of `src/auth` need of companies. What changes something
 * takes the transaction of the caller, which has locked the rows of the accounts.
 */

/** The account of an employee, and whose it is. */
export type EmployeeAccount = {
  userId: string;
  organizationId: string;
  employeeId: string;
};

/** The company of an account, as the plans and the admin need it. */
export type CompanyMembership = {
  company: string;
  owner: boolean;
  /** Whose plan counts for all of the company. */
  ownerId?: string;
};

/** By the id of the account, without individuals. */
export async function companyMembershipsOf(
  db: Pick<
    Prisma.TransactionClient,
    'user' | 'organization' | 'organizationManager'
  >,
  userIds: string[],
): Promise<Map<string, CompanyMembership>> {
  const users = await db.user.findMany({
    where: { id: { in: userIds }, organizationId: { not: null } },
    select: { id: true, organizationId: true },
  });
  if (users.length === 0) return new Map();
  const ids = users.flatMap(({ organizationId }) => organizationId ?? []);
  const [organizations, owners] = await Promise.all([
    db.organization.findMany({
      where: { id: { in: ids } },
      select: { id: true, name: true },
    }),
    db.organizationManager.findMany({
      where: { organizationId: { in: ids }, role: ManagerRole.OWNER },
      select: { organizationId: true, userId: true },
    }),
  ]);
  const nameOf = new Map(organizations.map(({ id, name }) => [id, name]));
  const ownerOf = new Map(
    owners.map(({ organizationId, userId }) => [organizationId, userId]),
  );
  return new Map(
    users.flatMap(({ id, organizationId }) => {
      const company = organizationId && nameOf.get(organizationId);
      // Deleted between the queries
      if (!company) return [];
      const ownerId = ownerOf.get(organizationId);
      return [[id, { company, owner: ownerId === id, ownerId }] as const];
    }),
  );
}

/** The id of the company the user made, if there is one. */
export async function companyOwnedBy(
  db: Pick<Prisma.TransactionClient, 'organizationManager'>,
  userId: string,
): Promise<string | undefined> {
  const manager = await db.organizationManager.findUnique({
    where: { userId },
  });
  return manager?.role === ManagerRole.OWNER
    ? manager.organizationId
    : undefined;
}

/** Who made the company; undefined once it is deleted. */
export async function ownerOfCompany(
  db: Pick<Prisma.TransactionClient, 'organizationManager'>,
  organizationId: string,
): Promise<string | undefined> {
  const owner = await db.organizationManager.findFirst({
    where: { organizationId, role: ManagerRole.OWNER },
  });
  return owner?.userId;
}

/** What an invitation of the owner to the employee names; undefined for anybody else's. */
export async function invitedEmployee(
  db: Prisma.TransactionClient,
  ownerId: string,
  employeeId: string,
): Promise<
  { organizationId: string; companyName: string; fullName: string } | undefined
> {
  const organizationId = await companyOwnedBy(db, ownerId);
  if (!organizationId) return undefined;
  const [employee, organization] = [
    await db.employee.findFirst({ where: { id: employeeId, organizationId } }),
    await db.organization.findUnique({ where: { id: organizationId } }),
  ];
  if (!employee || !organization) return undefined;
  return {
    organizationId,
    companyName: organization.name,
    fullName: employee.fullName,
  };
}

/**
 * Connects the account with its employee and company. False, and nothing
 * changes, when either is gone or the employee has another account. Safe to repeat.
 */
export async function openEmployeeAccount(
  tx: Prisma.TransactionClient,
  { userId, organizationId, employeeId }: EmployeeAccount,
): Promise<boolean> {
  await lockUser(tx, userId);
  await lockCompany(tx, organizationId);
  const employee = await tx.employee.findFirst({
    where: {
      id: employeeId,
      organizationId,
      OR: [{ userId: null }, { userId }],
    },
  });
  const user = await tx.user.findUnique({ where: { id: userId } });
  const another =
    user?.organizationId && user.organizationId !== organizationId;
  if (!employee || user?.deletedAt || another) return false;
  await tx.user.upsert({
    where: { id: userId },
    create: { id: userId, organizationId },
    update: { organizationId, deactivatedAt: null },
  });
  await tx.employee.update({ where: { id: employeeId }, data: { userId } });
  return true;
}

/**
 * The person sees no profile and adds nothing any more, whatever access token
 * they still have. They stop being a manager: an account let in again starts
 * without it. Safe to repeat.
 */
export async function stopEmployeeAccount(
  tx: Prisma.TransactionClient,
  { userId, organizationId }: Omit<EmployeeAccount, 'employeeId'>,
): Promise<void> {
  await lockUser(tx, userId);
  await lockCompany(tx, organizationId);
  await tx.user.updateMany({
    where: { id: userId, organizationId },
    data: { deactivatedAt: new Date() },
  });
  await tx.organizationManager.deleteMany({
    where: { userId, organizationId, role: ManagerRole.MANAGER },
  });
}
