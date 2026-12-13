import { User } from './generated/client';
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
