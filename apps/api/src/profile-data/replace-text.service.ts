import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
} from '@nestjs/common';
import type { Account } from '@repo/common-auth';
import { reportError } from '@repo/error-reporting';
import { plainToInstance } from 'class-transformer';
import { validate, ValidationError } from 'class-validator';
import { lockCompany, membershipOf } from '../access/membership';
import { ProfileAccess, scopeSql } from '../access/profile-access';
import { Entitlements } from '../entitlements/entitlements.service';
import { Prisma } from '../generated/client';
import { tellEmployees } from '../notifications/notify';
import { lockProfiles } from './lock-profiles';
import { PrismaService } from '../prisma.service';
import { UsersService } from '../users/users.service';
import { JsonResumeDto } from './dto/json-resume.dto';
import {
  REPLACE_LIMITS,
  ReplacePreviewDto,
  ReplacePreviewResultDto,
  ReplaceQueryDto,
  ReplaceResultDto,
  ReplaceTextDto,
} from './dto/replace-text.dto';
import { afterSql, type Arrangement, orderSql } from './profile-order';
import { ReplaceOptions, replaceText, TextChange } from './replace-text';

/** Documents read at once. */
const READ_BATCH = 20;

const NEWEST_FIRST: Arrangement = { sort: 'updated_desc' };

type SearchedRow = {
  id: string;
  title: string;
  updatedAt: Date;
  content: unknown;
};

const optionsOf = (dto: ReplaceQueryDto): ReplaceOptions => ({
  find: dto.find,
  replacement: dto.replacement,
  matchCase: dto.matchCase ?? false,
  wholeWords: dto.wholeWords ?? true,
});

/** Paths of the values that break a rule, e.g. `work.0.highlights`. */
function errorPaths(errors: ValidationError[], parent = ''): string[] {
  return errors.flatMap((error) => {
    const path = parent ? `${parent}.${error.property}` : error.property;
    return [
      ...(error.constraints ? [path] : []),
      ...errorPaths(error.children ?? [], path),
    ];
  });
}

/** A document that holds nothing but `value`, in the place `path` names. */
function documentWith(path: string, value: string): unknown {
  return path
    .split('.')
    .reduceRight<unknown>(
      (inner, key) => (/^\d+$/.test(key) ? [inner] : { [key]: inner }),
      value,
    );
}

/**
 * The changes whose new value breaks a rule of the document. Only they are
 * looked at: a fault the document had before does not stop a replacement
 * somewhere else in it.
 */
async function invalidPaths(
  { replacement }: ReplaceOptions,
  result: { content: unknown; changes: TextChange[] },
): Promise<Set<string>> {
  const breaks = (faults: string[], path: string) =>
    faults.some((fault) => path === fault || path.startsWith(`${fault}.`));
  const invalid = new Set<string>();
  const faults = await faultsOf(result.content);
  for (const { path, segments, removal } of result.changes) {
    if (removal || !breaks(faults, path)) continue;
    // A list reports a fault as a whole: try the value alone. Not in the whole
    // document, or the work would grow with its size times its faults.
    const value = segments
      .map(({ text, match }) => (match ? replacement : text))
      .join('');
    const alone = await faultsOf(documentWith(path, value));
    if (alone.length > 0) invalid.add(path);
  }
  return invalid;
}

async function faultsOf(content: unknown): Promise<string[]> {
  return errorPaths(
    await validate(plainToInstance(JsonResumeDto, content) as object),
  );
}

/** Replaces a text in many profile data records of a user at once. */
@Injectable()
export class ReplaceTextService {
  private readonly logger = new Logger(ReplaceTextService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly access: ProfileAccess,
    private readonly users: UsersService,
    private readonly entitlements: Entitlements,
  ) {}

  /**
   * Every match in the records of the user, or in the chosen ones, up to the limits of one
   * replacement. Stores nothing.
   */
  async preview(
    userId: string,
    dto: ReplacePreviewDto,
  ): Promise<ReplacePreviewResultDto> {
    const options = optionsOf(dto);
    const scope = scopeSql(await this.access.editable(userId));
    const profiles: ReplacePreviewResultDto['profiles'] = [];
    let room: number = REPLACE_LIMITS.changes;
    let after: SearchedRow | undefined;

    for (;;) {
      // Without the photo of up to 300 KB, which is never searched
      const rows = await this.prisma.$queryRaw<SearchedRow[]>(Prisma.sql`
        SELECT id, title, "updatedAt", content #- '{basics,image}' AS content
        FROM "ProfileData"
        WHERE ${scope}
          ${dto.profileIds ? Prisma.sql`AND id = ANY(${dto.profileIds})` : Prisma.empty}
          ${after ? Prisma.sql`AND ${afterSql(NEWEST_FIRST, { sortKey: after.updatedAt, id: after.id })}` : Prisma.empty}
        ORDER BY ${orderSql(NEWEST_FIRST)}
        LIMIT ${READ_BATCH}`);
      for (const { content, ...row } of rows) {
        const result = replaceText(content, options);
        if (result.changes.length === 0) continue;
        if (room === 0 || profiles.length === REPLACE_LIMITS.profiles) {
          return { profiles, truncated: true };
        }
        const invalid = await invalidPaths(options, result);
        profiles.push({
          ...row,
          changes: result.changes.slice(0, room).map((change) => ({
            ...change,
            invalid: invalid.has(change.path),
          })),
        });
        if (result.changes.length > room) return { profiles, truncated: true };
        room -= result.changes.length;
      }
      if (rows.length < READ_BATCH) return { profiles, truncated: false };
      after = rows[rows.length - 1];
    }
  }

  /**
   * Changes the chosen values of the chosen records, all or nothing: 409 when
   * a record is gone or was changed since the preview, 403 when the account would
   * have too many different names.
   */
  async replace(
    account: Account,
    dto: ReplaceTextDto,
  ): Promise<ReplaceResultDto> {
    const { userId } = account;
    const options = optionsOf(dto);
    const scope = await this.access.editable(userId);
    const rows = await this.prisma.profileData.findMany({
      where: {
        ...scope,
        id: { in: dto.profiles.map(({ id }) => id) },
      },
      select: { id: true, updatedAt: true, content: true },
    });
    const stored = new Map(rows.map((row) => [row.id, row]));
    const stale = () =>
      new ConflictException(
        'Profile data changed since the preview; look at the matches again',
      );

    const updates: {
      id: string;
      updatedAt: Date;
      content: Prisma.InputJsonObject;
    }[] = [];
    let changes = 0;
    for (const { id, updatedAt, paths } of dto.profiles) {
      const row = stored.get(id);
      if (row?.updatedAt.getTime() !== new Date(updatedAt).getTime()) {
        throw stale();
      }
      const only = new Set(paths);
      const result = replaceText(row.content, options, only);
      if (result.changes.length !== only.size) {
        throw new BadRequestException(
          `paths of profile data ${id} name values without a match`,
        );
      }
      const invalid = await invalidPaths(options, result);
      if (invalid.size > 0) {
        throw new BadRequestException(
          [...invalid].map(
            (path) => `${path} of profile data ${id} would not be valid`,
          ),
        );
      }
      changes += result.changes.length;
      updates.push({
        id,
        updatedAt: row.updatedAt,
        content: result.content as Prisma.InputJsonObject,
      });
    }

    await this.prisma.$transaction(
      async (tx) => {
        const write = async () => {
          await lockProfiles(
            tx,
            scope,
            updates.map(({ id }) => id),
          );
          for (const { id, updatedAt, content } of updates) {
            // `updatedAt` again: the record may have changed since it was read.
            const { count } = await tx.profileData.updateMany({
              where: { ...scope, id, updatedAt },
              data: { content },
            });
            if (count === 0) throw stale();
          }
        };
        const renames = dto.profiles.some(({ paths }) =>
          paths.includes('basics.name'),
        );
        // Others need no lock, which holds up every save of the user
        if (!renames || !(await this.entitlements.limitsNames(account, tx))) {
          return write();
        }
        await this.users.lockActive(tx, userId);
        await this.entitlements.withinNames(tx, account, write);
      },
      { timeout: 20_000 },
    );
    await this.tell(
      userId,
      updates.map(({ id }) => id),
    );
    return { profiles: updates.length, changes };
  }

  /**
   * Tells the employees of changed profiles. Apart from the change, which may
   * take long, as everything else in the company would wait for its lock. The
   * change is made by then, so a failure here is not one of the request.
   */
  private async tell(userId: string, profileIds: string[]): Promise<void> {
    try {
      await this.prisma.$transaction(async (tx) => {
        const membership = await membershipOf(tx, userId);
        if (!membership) return;
        await lockCompany(tx, membership.organizationId);
        await tellEmployees(tx, 'PROFILE_CHANGED', profileIds, userId);
      });
    } catch (error) {
      this.logger.error('Could not tell employees of a replaced text', error);
      reportError(error, { operation: 'tell-employees' });
    }
  }
}
