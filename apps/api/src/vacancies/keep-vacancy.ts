import { createHash } from 'node:crypto';
import type { Prisma } from '../generated/client';
import { storableText } from '../storable-text';

type ReadVacancy = { title: string; company: string; text: string };

/** The same for a vacancy pasted twice, whatever happened to its spaces and line breaks. */
export const vacancyHash = (text: string): string =>
  createHash('sha256').update(text.trim().replace(/\s+/g, ' ')).digest('hex');

/**
 * Puts the vacancy of a job that has just ended among those of its user, or to
 * the top of them when it is there already. Call it in the transaction that
 * ends the job: once the user is deleted no job ends, so nothing is stored.
 */
export async function keepVacancy(
  tx: Prisma.TransactionClient,
  jobId: string,
  read: ReadVacancy,
): Promise<void> {
  const { createdById: userId } = await tx.job.findUniqueOrThrow({
    where: { id: jobId },
    select: { createdById: true },
  });
  const [title, company, text] = [read.title, read.company, read.text].map(
    storableText,
  );
  const hash = vacancyHash(text);
  const usedAt = new Date();
  // Edits for several profiles end at once: Prisma makes one ON CONFLICT of this
  const vacancy = await tx.vacancy.upsert({
    where: { userId_hash: { userId, hash } },
    create: { userId, hash, title, company, text, usedAt },
    update: {
      usedAt,
      ...(title && { title }),
      ...(company && { company }),
    },
  });
  await tx.job.update({
    where: { id: jobId },
    data: { vacancyId: vacancy.id },
    select: { id: true },
  });
}
