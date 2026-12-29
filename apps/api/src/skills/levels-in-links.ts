import type { Prisma } from '../generated/client';
import { spellingsOf } from '../people/patterns';
import type { RenderRequest } from '../prints/renderer-client';

/** The skills with levels that `levelsForRenderer` reads, of a user. */
export const SKILL_LEVELS = {
  where: { removedAt: null, level: { not: null } },
  select: { key: true, level: true },
} satisfies Prisma.User$skillsArgs;

/** What the renderer shows after the skills a resume names. */
export const levelsForRenderer = (
  skills: readonly { key: string; level: number | null }[],
): NonNullable<RenderRequest['skillLevels']> =>
  skills.flatMap(({ key, level }) =>
    level === null ? [] : [{ names: [...spellingsOf(key)], level }],
  );

/**
 * Gives the links that show levels a new version: the pages and PDFs made of
 * them before are not given out again. By the least step, as nobody has edited
 * them: the newest link stays the newest.
 */
export async function renewLinksWithLevels(
  tx: Prisma.TransactionClient,
  userId: string,
): Promise<void> {
  await tx.$executeRaw`
    UPDATE "ResumeLink" AS "link"
    SET "updatedAt" = "link"."updatedAt" + interval '1 millisecond'
    FROM "ProfileData" AS "profile"
    WHERE "profile"."id" = "link"."profileDataId"
      AND "link"."createdById" = ${userId}
      AND ("link"."settings" ->> 'skillLevelStyle' IS NOT NULL
        OR ("link"."followsProfile" AND
          "profile"."look" -> 'settings' ->> 'skillLevelStyle' IS NOT NULL))`;
}
