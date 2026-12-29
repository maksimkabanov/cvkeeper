import { randomUUID } from 'node:crypto';
import { Injectable, NotFoundException } from '@nestjs/common';
import type { Account } from '@repo/common-auth';
import { lockManaged, managedBy } from '../access/membership';
import { ProfileAccess, scopeSql } from '../access/profile-access';
import { Entitlements } from '../entitlements/entitlements.service';
import {
  NotificationType,
  Prisma,
  ProfileVisibility,
} from '../generated/client';
import { tellEmployees } from '../notifications/notify';
import { PrismaService } from '../prisma.service';
import { languageOfText } from '../resume-settings/language-of-text';
import type {
  ResumeLanguage,
  ResumeLookDto,
} from '../resume-settings/resume-settings.dto';
import { UsersService } from '../users/users.service';
import type {
  ChangedProfilesDto,
  ChangeLooksDto,
  DuplicatedProfilesDto,
  DuplicateProfilesDto,
  ShareProfilesDto,
} from './dto/chosen-profiles.dto';
import { lockProfiles, SAVE_WAIT } from './lock-profiles';
import { ProfileDataService } from './profile-data.service';

/** Changes many records at once. Those that are as asked already stay untouched. */
@Injectable()
export class ChosenProfilesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: ProfileAccess,
    private readonly profiles: ProfileDataService,
    private readonly users: UsersService,
    private readonly entitlements: Entitlements,
  ) {}

  /** Gives all of them one look, see `giveLook`. */
  async changeLooks(
    userId: string,
    { profileIds, look }: ChangeLooksDto,
  ): Promise<ChangedProfilesDto> {
    await this.profiles.assertLook(look);
    return this.prisma.$transaction(async (tx) => {
      const scope = await this.access.editable(userId, tx);
      const ids = (await lockProfiles(tx, scope, profileIds)).map(
        ({ id }) => id,
      );
      await giveLook(tx, ids, look);
      return changed(ids.length);
    }, SAVE_WAIT);
  }

  /**
   * Marks a profile of a company as main, or takes the mark away. It is no change
   * of the profile: `updatedAt` stays, with its place in the list and the
   * version an open editor saves over.
   */
  async markMain(userId: string, id: string, isMain: boolean): Promise<void> {
    const organizationId = await managedBy(this.prisma, userId);
    const marked = await this.prisma.$executeRaw`
      UPDATE "ProfileData" SET "isMain" = ${isMain}
      WHERE ${scopeSql({ organizationId })} AND id = ${id}`;
    if (marked === 0) {
      throw new NotFoundException(`ProfileData with ID ${id} not found`);
    }
  }

  /**
   * Copies profiles of a company for a client, all or none: 403 when there is no
   * room for all of them. A copy is as one of `ProfileDataService.duplicate`,
   * with the title of its source. The documents stay in the database, as many
   * of them would not fit into the memory.
   */
  async duplicate(
    account: Account,
    { profileIds, project }: DuplicateProfilesDto,
  ): Promise<DuplicatedProfilesDto> {
    const { userId } = account;
    return this.prisma.$transaction(async (tx) => {
      await this.users.lockActive(tx, userId);
      const organizationId = await lockManaged(tx, userId);
      const sources = (
        await lockProfiles(tx, { organizationId }, profileIds)
      ).map(({ id }) => id);
      if (sources.length === 0) {
        throw new NotFoundException('No profile to copy');
      }
      await this.entitlements.assertProfileRoom(tx, account, sources.length);
      const copies = sources.map(() => randomUUID());
      const now = new Date();
      await tx.$executeRaw`
        INSERT INTO "ProfileData" (id, title, project, content, look,
          "employeeId", "organizationId", "createdById", "createdAt", "updatedAt")
        SELECT copy.id, title, ${project}, content, look,
          "employeeId", "organizationId", ${userId}, ${now}, ${now}
        FROM unnest(${sources}::text[], ${copies}::text[]) AS copy (id_of_source, id)
        JOIN "ProfileData" source ON source.id = copy.id_of_source`;
      const { look } = await tx.organization.findUniqueOrThrow({
        where: { id: organizationId },
        select: { look: true },
      });
      if (look) {
        const plain = await tx.profileData.findMany({
          where: { id: { in: copies }, look: { equals: Prisma.DbNull } },
          select: { id: true },
        });
        await giveLook(
          tx,
          plain.map(({ id }) => id),
          look as unknown as ResumeLookDto,
        );
      }
      return { profiles: copies.length };
    }, SAVE_WAIT);
  }

  /** Says what employees may do with their profiles. */
  async share(
    userId: string,
    { profiles, visibility, employeeAccess }: ShareProfilesDto,
  ): Promise<ChangedProfilesDto> {
    return this.prisma.$transaction(async (tx) => {
      const organizationId = await lockManaged(tx, userId);
      const employees = new Map(
        profiles.map(({ id, employeeId }) => [id, employeeId]),
      );
      const rows = await lockProfiles(tx, { organizationId }, [
        ...employees.keys(),
      ]);
      // Another manager may have given one to somebody else in the meantime
      const chosen = rows.filter(
        ({ id, employeeId }) => employeeId === employees.get(id),
      );
      await tx.profileData.updateMany({
        where: {
          id: { in: chosen.map(({ id }) => id) },
          NOT: { visibility, employeeAccess },
        },
        data: { visibility, employeeAccess },
      });
      if (visibility === ProfileVisibility.SHARED_WITH_EMPLOYEE) {
        const hidden = chosen.filter(
          (row) => row.visibility === ProfileVisibility.INTERNAL,
        );
        await tellEmployees(
          tx,
          NotificationType.PROFILE_SHARED,
          hidden.map(({ id }) => id),
          userId,
        );
      }
      return changed(chosen.length);
    }, SAVE_WAIT);
  }
}

/**
 * Each keeps the language its readers get: its own, or while it has no look
 * that of a link which follows it (`lookOf`), else that of its text. The one of
 * the given look is for those left. Lock the profiles first.
 */
export async function giveLook(
  tx: Prisma.TransactionClient,
  ids: string[],
  { templateId, settings: { language, ...settings } }: ResumeLookDto,
): Promise<void> {
  const languages = JSON.stringify(await languagesOfTexts(tx, ids));
  await tx.$executeRaw`
    UPDATE "ProfileData" p SET look = given.look, "updatedAt" = ${new Date()}
    FROM (
      SELECT id, jsonb_build_object(
        'templateId', ${templateId}::text,
        'settings', ${JSON.stringify(settings)}::jsonb || jsonb_strip_nulls(
          jsonb_build_object('language', CASE
            WHEN look IS NOT NULL THEN look #>> '{settings,language}'
            ELSE COALESCE((
              SELECT l.settings ->> 'language' FROM "ResumeLink" l
              WHERE l."profileDataId" = own.id AND l."followsProfile"
              ORDER BY l."updatedAt" DESC LIMIT 1
            ), ${languages}::jsonb ->> own.id, ${language ?? null}::text)
          END))
      ) AS look
      FROM "ProfileData" own WHERE id = ANY(${ids})
    ) given
    WHERE p.id = given.id AND p.look IS DISTINCT FROM given.look`;
}

/** So many resumes are read at once: one may take a megabyte. */
const TEXTS_AT_ONCE = 50;

/** The languages of the profiles without a look, where the text tells it. */
async function languagesOfTexts(
  tx: Prisma.TransactionClient,
  ids: string[],
): Promise<Record<string, ResumeLanguage>> {
  const languages: Record<string, ResumeLanguage> = {};
  for (let start = 0; start < ids.length; start += TEXTS_AT_ONCE) {
    const rows = await tx.$queryRaw<{ id: string; content: unknown }[]>`
      SELECT id, content #- '{basics,image}' AS content FROM "ProfileData"
      WHERE id = ANY(${ids.slice(start, start + TEXTS_AT_ONCE)})
        AND look IS NULL AND jsonb_typeof(content) = 'object'`;
    for (const { id, content } of rows) {
      const language = languageOfText(content);
      if (language) languages[id] = language;
    }
  }
  return languages;
}

function changed(profiles: number): ChangedProfilesDto {
  if (profiles === 0) throw new NotFoundException('No profile to change');
  return { profiles };
}
