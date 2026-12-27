import { ConflictException, UnauthorizedException } from '@nestjs/common';

import { Prisma, Account } from '../generated/client';
import { normalizeEmail } from './email';
import { hashEmail } from './email-hash';
import { PrismaService } from '../prisma.service';

/** An account that is not deleted: only those have an email. */
export type ActiveUser = Account & { email: string; deletedAt: null };

/** The user, unless the account is deleted. */
export function activeOrNull(user: Account | null): ActiveUser | null {
  return user && user.email !== null && user.deletedAt === null
    ? (user as ActiveUser)
    : null;
}

/**
 * Finds a user by email in its canonical form (see `normalizeEmail`). A
 * deleted account has no email, so it is never found.
 */
export async function findUserByEmail(
  prisma: PrismaService,
  email: string,
): Promise<ActiveUser | null> {
  return activeOrNull(
    await prisma.account.findUnique({
      where: { email: normalizeEmail(email) },
    }),
  );
}

/** A user just written by a query that only an active account passes. */
export function asActive(user: Account): ActiveUser {
  const active = activeOrNull(user);
  if (!active) throw new UnauthorizedException('User not found');
  return active;
}

/** Finds a user by id, as if a deleted account did not exist. */
export async function findActiveUser(
  prisma: PrismaService,
  id: string,
): Promise<ActiveUser | null> {
  return activeOrNull(await prisma.account.findUnique({ where: { id } }));
}

/**
 * Locks the row of the user until the transaction ends and returns the user as
 * they are now, unless the account is deleted. Whatever starts sessions, issues
 * codes or changes what proves who the user is takes this lock first, so none
 * misses the other.
 */
export async function lockActiveUser(
  tx: Prisma.TransactionClient,
  id: string,
): Promise<ActiveUser | null> {
  await tx.$queryRaw`SELECT "id" FROM "Account" WHERE "id" = ${id} FOR UPDATE`;
  return activeOrNull(await tx.account.findUnique({ where: { id } }));
}

/**
 * As `lockActiveUser`, but `null` also when the email, the password or the
 * account of Google is no longer that of `checked`: what a request proved with
 * them does not hold.
 */
export async function lockUnchangedUser(
  tx: Prisma.TransactionClient,
  checked: ActiveUser,
): Promise<ActiveUser | null> {
  const user = await lockActiveUser(tx, checked.id);
  return user?.email === checked.email &&
    user.passwordHash === checked.passwordHash &&
    user.googleSub === checked.googleSub
    ? user
    : null;
}

/** The id whose counters the limits of the user are kept under. */
export const limitsIdOf = (user: Pick<Account, 'id' | 'limitsId'>) =>
  user.limitsId ?? user.id;

/**
 * What a new account takes over from a deleted one of the same email: the limits
 * it used and the block on sharing, which `api` keeps under the same `limitsId`.
 */
export async function inheritedByEmail(
  db: Pick<Prisma.TransactionClient, 'account'>,
  email: string,
): Promise<Pick<Account, 'limitsId' | 'sharingBlockedAt'>> {
  const deleted = await db.account.findFirst({
    where: { emailHash: hashEmail(email), deletedAt: { not: null } },
    orderBy: { deletedAt: 'desc' },
  });
  return {
    limitsId: deleted && limitsIdOf(deleted),
    sharingBlockedAt: deleted?.sharingBlockedAt ?? null,
  };
}

/**
 * The ids of the accounts that share the limits of the user: a deleted account
 * of the same email counts too (`User.limitsId`).
 */
export async function idsWithLimitsOf(
  prisma: PrismaService,
  user: Pick<Account, 'id' | 'limitsId'>,
): Promise<string[]> {
  const limitsId = limitsIdOf(user);
  const accounts = await prisma.account.findMany({
    where: { OR: [{ id: limitsId }, { limitsId }] },
    select: { id: true },
  });
  return [...new Set([user.id, ...accounts.map(({ id }) => id)])];
}

/** Whether the database refused a second row with a value that must be unique. */
export const isDuplicate = (error: unknown): boolean =>
  error instanceof Prisma.PrismaClientKnownRequestError &&
  error.code === 'P2002';

/**
 * Turns a violation of the unique `User.email` into a 409. A check before the
 * write is not enough: a parallel request may take the email in between.
 */
export function rethrowTakenEmail(error: unknown): never {
  if (isDuplicate(error)) {
    throw new ConflictException('User with this email already exists');
  }
  throw error;
}
