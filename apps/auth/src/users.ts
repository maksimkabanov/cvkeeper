import { ConflictException, UnauthorizedException } from '@nestjs/common';

import { Prisma, User } from './generated/client';
import { normalizeEmail } from './email';
import { PrismaService } from './prisma.service';

/** An account that is not deleted: only those have an email. */
export type ActiveUser = User & { email: string; deletedAt: null };

/** The user, unless the account is deleted. */
export function activeOrNull(user: User | null): ActiveUser | null {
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
    await prisma.user.findUnique({
      where: { email: normalizeEmail(email) },
    }),
  );
}

/** A user just written by a query that only an active account passes. */
export function asActive(user: User): ActiveUser {
  const active = activeOrNull(user);
  if (!active) throw new UnauthorizedException('User not found');
  return active;
}

/** Finds a user by id, as if a deleted account did not exist. */
export async function findActiveUser(
  prisma: PrismaService,
  id: string,
): Promise<ActiveUser | null> {
  return activeOrNull(await prisma.user.findUnique({ where: { id } }));
}

/** The id whose counters the limits of the user are kept under. */
export const limitsIdOf = (user: Pick<User, 'id' | 'limitsId'>) =>
  user.limitsId ?? user.id;

/**
 * The ids of the accounts that share the limits of the user: a deleted account
 * of the same email counts too (`User.limitsId`).
 */
export async function idsWithLimitsOf(
  prisma: PrismaService,
  user: Pick<User, 'id' | 'limitsId'>,
): Promise<string[]> {
  const limitsId = limitsIdOf(user);
  const accounts = await prisma.user.findMany({
    where: { OR: [{ id: limitsId }, { limitsId }] },
    select: { id: true },
  });
  return [...new Set([user.id, ...accounts.map(({ id }) => id)])];
}

/**
 * Turns a violation of the unique `User.email` into a 409. A check before the
 * write is not enough: a parallel request may take the email in between.
 */
export function rethrowTakenEmail(error: unknown): never {
  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2002'
  ) {
    throw new ConflictException('User with this email already exists');
  }
  throw error;
}
