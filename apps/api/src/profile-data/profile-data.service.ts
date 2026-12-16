import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../generated/client';
import { Cursor, Page, pageArgs, toPage } from '../pagination/pagination';
import { PrismaService } from '../prisma.service';
import {
  CreateProfileDataDto,
  DuplicateProfileDataDto,
  PROFILE_DATA_TITLE_MAX_LENGTH,
  UpdateProfileDataDto,
} from './dto/profile-data.dto';
import { JsonResumeDto } from './dto/json-resume.dto';
import { PERSONAL_PROFILE_LIMIT, ProfileLimitException } from './profile-limit';
import {
  ProfileDataQueryDto,
  ProfileDataSummaryDto,
  SectionCountsDto,
  SUMMARY_SECTIONS,
} from './dto/profile-data-summary.dto';

const COPY_SUFFIX = ' (copy)';

/** Title of a duplicate: `<title> (copy)`, cut to fit the title limit. */
export function copyTitle(
  title: string,
  maxLength = PROFILE_DATA_TITLE_MAX_LENGTH,
): string {
  const room = maxLength - COPY_SUFFIX.length;
  return `${title.slice(0, room)}${COPY_SUFFIX}`;
}

/**
 * The validated DTO is a class instance whose absent fields are own
 * `undefined` properties; store it as plain JSON with only the given fields.
 */
function toJson(content: JsonResumeDto): Prisma.InputJsonObject {
  return JSON.parse(JSON.stringify(content)) as Prisma.InputJsonObject;
}

/** Escapes `%`, `_` and `\\` for a LIKE pattern. */
export function likePattern(text: string): string {
  return `%${text.replace(/[\\%_]/g, '\\$&')}%`;
}

/** Path of the endpoint that serves an uploaded photo, versioned for caching. */
export function photoPath(orgId: string, id: string, updatedAt: Date): string {
  return `/api/orgs/${orgId}/profile-data/${id}/photo?v=${updatedAt.getTime()}`;
}

/** A photo stored as a `data:` URL, decoded. */
export function decodePhoto(
  image: unknown,
): { type: string; bytes: Buffer } | undefined {
  if (typeof image !== 'string') return undefined;
  const match = /^data:(image\/(?:png|jpeg));base64,([A-Za-z0-9+/=]+)$/.exec(
    image,
  );
  if (!match) return undefined;
  return { type: match[1], bytes: Buffer.from(match[2], 'base64') };
}

/** A row of the summary query. */
export type SummaryRow = {
  id: string;
  title: string;
  project: string;
  updatedAt: Date;
  name: string | null;
  label: string | null;
  /** basics.image when it is a link; null for an uploaded photo or none. */
  imageLink: string | null;
  hasPhoto: boolean;
  sectionCounts: Record<string, number>;
};

/** A constant section name as an SQL literal: no parameter for it. */
const key = (section: string) => Prisma.raw(`'${section}'`);

/** Items in a list section of `content`, 0 when it is not an array. */
const arrayLength = (section: string) =>
  Prisma.sql`CASE WHEN jsonb_typeof(content -> ${key(section)}) = 'array'
    THEN jsonb_array_length(content -> ${key(section)}) ELSE 0 END`;

/**
 * Counts of every summary section, built in SQL. Projects count only those
 * linked to no work entry (the API guarantees a `workId` names one).
 */
const SECTION_COUNTS = Prisma.sql`jsonb_build_object(${Prisma.join(
  SUMMARY_SECTIONS.map((section) =>
    section === 'projects'
      ? Prisma.sql`${key(section)}, (SELECT count(*)::int FROM jsonb_array_elements(
          CASE WHEN jsonb_typeof(content -> 'projects') = 'array'
            THEN content -> 'projects' ELSE '[]'::jsonb END) AS item
          WHERE NOT (item ? 'workId'))`
      : Prisma.sql`${key(section)}, ${arrayLength(section)}`,
  ),
)})`;

/**
 * Summaries of an organization's records, newest first, read field by field
 * from the document in the database: neither the document nor an uploaded
 * photo leaves it.
 */
export function summaryQuery(
  orgId: string,
  take: number,
  after: Cursor | undefined,
  q: string | undefined,
): Prisma.Sql {
  const image = Prisma.sql`content #>> '{basics,image}'`;
  return Prisma.sql`
    SELECT id, title, project, "updatedAt",
      content #>> '{basics,name}' AS name,
      content #>> '{basics,label}' AS label,
      CASE WHEN left(${image}, 5) = 'data:' THEN NULL ELSE ${image} END AS "imageLink",
      coalesce(left(${image}, 5) = 'data:', false) AS "hasPhoto",
      ${SECTION_COUNTS} AS "sectionCounts"
    FROM "ProfileData"
    WHERE "orgId" = ${orgId}
      ${q ? Prisma.sql`AND (title ILIKE ${likePattern(q)} OR project ILIKE ${likePattern(q)})` : Prisma.empty}
      ${
        after
          ? Prisma.sql`AND ("updatedAt", id) < (${after.updatedAt}, ${after.id})`
          : Prisma.empty
      }
    ORDER BY "updatedAt" DESC, id DESC
    LIMIT ${take}`;
}

export function toSummary(
  orgId: string,
  row: SummaryRow,
): ProfileDataSummaryDto {
  const sectionCounts = Object.fromEntries(
    SUMMARY_SECTIONS.map((section) => [
      section,
      Number(row.sectionCounts[section] ?? 0),
    ]),
  ) as unknown as SectionCountsDto;
  return {
    id: row.id,
    title: row.title,
    project: row.project,
    updatedAt: row.updatedAt,
    name: row.name,
    label: row.label,
    imageUrl: row.hasPhoto
      ? photoPath(orgId, row.id, row.updatedAt)
      : row.imageLink,
    sectionCounts,
  };
}

@Injectable()
export class ProfileDataService {
  constructor(private readonly prisma: PrismaService) {}

  async create(orgId: string, createdById: string, dto: CreateProfileDataDto) {
    return this.insert({
      title: dto.title,
      project: dto.project,
      content: toJson(dto.content),
      orgId,
      createdById,
    });
  }

  /**
   * Stores a new record unless the organization is at its limit (403). New
   * records of one organization wait for each other, so parallel requests
   * cannot pass the limit together.
   */
  private insert(data: Prisma.ProfileDataUncheckedCreateInput) {
    return this.prisma.$transaction(async (tx) => {
      const { orgId } = data;
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`profiles:${orgId}`}, 0))`;
      const org = await tx.organization.findUnique({ where: { id: orgId } });
      if (
        org?.type === 'PERSONAL' &&
        (await tx.profileData.count({ where: { orgId } })) >=
          PERSONAL_PROFILE_LIMIT
      ) {
        throw new ProfileLimitException();
      }
      return tx.profileData.create({ data });
    });
  }

  /** A page of summaries of the organization's records, newest first. */
  async findPage(
    orgId: string,
    query: ProfileDataQueryDto,
  ): Promise<Page<ProfileDataSummaryDto>> {
    const { limit, take, after } = pageArgs(query);
    const q = query.q?.trim();
    const rows = await this.prisma.$queryRaw<SummaryRow[]>(
      summaryQuery(orgId, take, after, q || undefined),
    );
    return toPage(
      rows.map((row) => toSummary(orgId, row)),
      limit,
    );
  }

  /** The uploaded photo of a record; 404 when it has none. */
  async findPhoto(id: string, orgId: string) {
    const record = await this.prisma.profileData.findFirst({
      where: { id, orgId },
      select: { content: true },
    });
    const content = record?.content as { basics?: { image?: unknown } } | null;
    const photo = decodePhoto(content?.basics?.image);
    if (!photo) {
      throw new NotFoundException(`ProfileData with ID ${id} has no photo`);
    }
    return photo;
  }

  async findOne(id: string, orgId: string) {
    const profileData = await this.prisma.profileData.findFirst({
      where: { id, orgId },
    });

    if (!profileData) {
      throw new NotFoundException(`ProfileData with ID ${id} not found`);
    }

    return profileData;
  }

  /**
   * Changes the given fields. With `dto.updatedAt` only when the record is
   * still that version, else 409. One statement checks, writes and returns the
   * record: two saves of the same version cannot both pass, and the caller
   * gets the version it wrote, never a later one.
   */
  async update(id: string, orgId: string, dto: UpdateProfileDataDto) {
    const [updated] = await this.prisma.profileData.updateManyAndReturn({
      where: {
        id,
        orgId,
        ...(dto.updatedAt !== undefined && {
          updatedAt: new Date(dto.updatedAt),
        }),
      },
      data: {
        ...(dto.title !== undefined && { title: dto.title }),
        ...(dto.project !== undefined && { project: dto.project }),
        ...(dto.content !== undefined && { content: toJson(dto.content) }),
      },
    });
    if (updated) return updated;

    await this.findOne(id, orgId); // 404 when there is no such record
    throw new ConflictException(
      'This profile data was changed since it was loaded',
    );
  }

  /**
   * Copies a record of the organization into a new one by `createdById`. The
   * project is not copied: a copy is usually made for another one.
   */
  async duplicate(
    id: string,
    orgId: string,
    createdById: string,
    names: DuplicateProfileDataDto = {},
  ) {
    const source = await this.findOne(id, orgId); // Ensures existence and ownership

    return this.insert({
      title: names.title ?? copyTitle(source.title),
      project: names.project,
      content: source.content ?? Prisma.JsonNull,
      orgId,
      createdById,
    });
  }

  /** Deletes a record that no resume shows; one in use gets 409. */
  async remove(id: string, orgId: string) {
    await this.findOne(id, orgId); // Ensures existence and ownership

    const inUse = () =>
      new ConflictException(
        'This profile data is used by resumes; delete them or pick other data first',
      );
    if (
      (await this.prisma.resume.count({ where: { profileDataId: id } })) > 0
    ) {
      throw inUse();
    }
    try {
      return await this.prisma.profileData.delete({ where: { id } });
    } catch (error) {
      // A resume made between the check and the delete.
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2003'
      ) {
        throw inUse();
      }
      throw error;
    }
  }
}
