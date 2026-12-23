import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validate, ValidationError } from 'class-validator';
import { Prisma } from '../generated/client';
import { afterCursor, Cursor, LIST_ORDER } from '../pagination/pagination';
import { PrismaService } from '../prisma.service';
import { JsonResumeDto } from './dto/json-resume.dto';
import {
  REPLACE_LIMITS,
  ReplacePreviewDto,
  ReplacePreviewResultDto,
  ReplaceQueryDto,
  ReplaceResultDto,
  ReplaceTextDto,
} from './dto/replace-text.dto';
import { ReplaceOptions, replaceText, TextChange } from './replace-text';

/** Documents read at once: each may hold a photo of up to 300 KB. */
const READ_BATCH = 20;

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
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Every match in the chosen records, or in all of them when none are named,
   * up to the limits of one replacement. Stores nothing.
   */
  async preview(
    userId: string,
    dto: ReplacePreviewDto,
  ): Promise<ReplacePreviewResultDto> {
    const options = optionsOf(dto);
    const profiles: ReplacePreviewResultDto['profiles'] = [];
    let room: number = REPLACE_LIMITS.changes;
    let after: Cursor | undefined;
    const { profileIds } = dto;
    if (profileIds) await this.ensureAllExist(userId, profileIds);

    for (;;) {
      const rows = await this.prisma.profileData.findMany({
        where: {
          createdById: userId,
          ...(profileIds && { id: { in: profileIds } }),
          ...afterCursor(after),
        },
        orderBy: LIST_ORDER,
        take: READ_BATCH,
        select: { id: true, title: true, updatedAt: true, content: true },
      });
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

  /** 404 when a record is gone or belongs to another user. */
  private async ensureAllExist(userId: string, ids: string[]) {
    const rows = await this.prisma.profileData.findMany({
      where: { createdById: userId, id: { in: ids } },
      select: { id: true },
    });
    const found = new Set(rows.map(({ id }) => id));
    const missing = ids.filter((id) => !found.has(id));
    if (missing.length > 0) {
      throw new NotFoundException(
        `Profile data with ID ${missing.join(', ')} not found`,
      );
    }
  }

  /**
   * Changes the chosen values of the chosen records, all or nothing: 409 when
   * a record is gone or was changed since the preview.
   */
  async replace(
    userId: string,
    dto: ReplaceTextDto,
  ): Promise<ReplaceResultDto> {
    const options = optionsOf(dto);
    const rows = await this.prisma.profileData.findMany({
      where: {
        createdById: userId,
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
        for (const { id, updatedAt, content } of updates) {
          // `updatedAt` again: the record may have changed since it was read.
          const { count } = await tx.profileData.updateMany({
            where: { id, createdById: userId, updatedAt },
            data: { content },
          });
          if (count === 0) throw stale();
        }
      },
      { timeout: 20_000 },
    );
    return { profiles: updates.length, changes };
  }
}
