import { ConflictException } from '@nestjs/common';

import { Prisma, User } from './generated/client';
import { normalizeEmail } from './email';
import { PrismaService } from './prisma.service';

/** Finds a user by email in its canonical form (see `normalizeEmail`). */
export function findUserByEmail(
  prisma: PrismaService,
  email: string,
): Promise<User | null> {
  return prisma.user.findUnique({
    where: { email: normalizeEmail(email) },
  });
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
