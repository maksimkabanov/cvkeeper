import type { Prisma } from '../../generated/client';
import { keyedHash } from '../keyed-hash';

/** Never the name of a handle in use, which holds only letters, digits and hyphens. */
const retired = (name: string) =>
  `#${keyedHash('cvkeeper retired handle', name)}`;

/**
 * Takes the names of deleted owners out of use for good: their addresses are in
 * letters already sent, and must not open the resumes of a namesake. Only a
 * hash is kept, and not whose it was.
 */
export async function retireHandles(
  tx: Prisma.TransactionClient,
  names: string[],
): Promise<void> {
  await tx.handle.createMany({
    data: names.map((name) => ({ name: retired(name) })),
    skipDuplicates: true,
  });
}

export const isRetiredHandle = async (
  tx: Prisma.TransactionClient,
  name: string,
): Promise<boolean> =>
  (await tx.handle.findUnique({ where: { name: retired(name) } })) !== null;
