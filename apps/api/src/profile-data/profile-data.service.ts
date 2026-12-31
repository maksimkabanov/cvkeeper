import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpStatus,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import type { Account } from '@repo/common-auth';
import {
  lockCompany,
  type Membership,
  membershipOf,
} from '../access/membership';
import { hidesNotes, ProfileAccess, scopeSql } from '../access/profile-access';
import { Entitlements } from '../entitlements/entitlements.service';
import {
  EmployeeAccess,
  NotificationType,
  Prisma,
  ProfileVisibility,
} from '../generated/client';
import { tellEmployees } from '../notifications/notify';
import { escapeLike } from '../pagination/like-pattern';
import { Page, PAGE_LIMIT_DEFAULT } from '../pagination/pagination';
import { freeTitle, startOfNumbered } from './free-title';
import { SAVE_WAIT } from './lock-profiles';
import { bringsPhoto, storePhoto } from '../photos/stored-photos';
import { PrismaService } from '../prisma.service';
import { storableText } from '../storable-text';
import { RendererClient } from '../prints/renderer-client';
import { assertTemplate } from '../resume-links/link-parts';
import { languageOfText } from '../resume-settings/language-of-text';
import type { ResumeLookDto } from '../resume-settings/resume-settings.dto';
import { UsersService } from '../users/users.service';
import {
  CreateProfileDataDto,
  DuplicateProfileDataDto,
  PROFILE_DATA_TITLE_MAX_LENGTH,
  UpdateProfileDataDto,
} from './dto/profile-data.dto';
import { JsonResumeDto } from './dto/json-resume.dto';
import {
  FreeTitleDto,
  FreeTitleQueryDto,
  ProfileDataQueryDto,
  ProfileIdsDto,
  ProfileIdsQueryDto,
  ProfileDataSummaryDto,
  SUMMARY_TEXT_LENGTH,
} from './dto/profile-data-summary.dto';

import {
  afterSql,
  Arrangement,
  decodePosition,
  EMPLOYEE_NAME,
  encodePosition,
  groupKeySql,
  orderSql,
  Position,
  PROFILE_SORTS,
  type ProfileGroup,
  sortKeyOf,
} from './profile-order';

const notFound = (id: string) =>
  new NotFoundException(`ProfileData with ID ${id} not found`);

/** A whole record names its employee, as the summaries do. */
const WITH_EMPLOYEE = {
  employee: { select: { id: true, fullName: true } },
} satisfies Prisma.ProfileDataInclude;

const COPY_SUFFIX = ' (copy)';

/** Title of a duplicate: `<title> (copy)`, cut to fit the title limit. */
export function copyTitle(title: string): string {
  const room = PROFILE_DATA_TITLE_MAX_LENGTH - COPY_SUFFIX.length;
  return `${storableText(title.slice(0, room))}${COPY_SUFFIX}`;
}

/**
 * The validated DTO is a class instance whose absent fields are own
 * `undefined` properties; store it as plain JSON with only the given fields.
 */
export function toJson(
  content: JsonResumeDto | ResumeLookDto,
): Prisma.InputJsonObject {
  return JSON.parse(JSON.stringify(content)) as Prisma.InputJsonObject;
}

const likePattern = (text: string): string => `%${escapeLike(text)}%`;

/** Path of the endpoint that serves an uploaded photo, versioned for caching. */
function photoPath(id: string, updatedAt: Date): string {
  return `/api/profile-data/${id}/photo?v=${updatedAt.getTime()}`;
}

/** A photo stored as a `data:` URL, decoded. */
function decodePhoto(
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
  isMain: boolean;
  createdAt: Date;
  updatedAt: Date;
  /** Only in a grouped list. */
  groupKey?: string;
  name: string | null;
  label: string | null;
  /** basics.image when it is a link; null for an uploaded photo or none. */
  imageLink: string | null;
  hasPhoto: boolean;
  visibility: ProfileVisibility;
  employeeAccess: EmployeeAccess;
  hasRevision: boolean;
  isShared: boolean;
  editsReady: boolean;
  employeeId: string | null;
  employeeName: string | null;
  /** The start of basics.summary; null when it is blank. */
  summary: string | null;
  /** Of the first work entry. */
  workPosition: string | null;
  workName: string | null;
};

const HAS_REVISION = Prisma.sql`EXISTS (SELECT 1 FROM "ProfileRevision"
  WHERE "profileDataId" = "ProfileData".id AND status = 'PENDING')`;

const IS_SHARED = Prisma.sql`EXISTS (SELECT 1 FROM "ResumeLink"
  WHERE "profileDataId" = "ProfileData".id)`;

/** The user's own request for edits is done, and they have not looked at them (`WaitingResultsService.see`). */
const editsReady = (userId: string) => Prisma.sql`EXISTS (SELECT 1 FROM "Job"
  WHERE "profileDataId" = "ProfileData".id AND "createdById" = ${userId}
    AND type = 'TAILOR' AND status = 'DONE' AND "seenAt" IS NULL)`;

/** Constants of the query as SQL literals: no parameters for them. */
const BLANKS = Prisma.raw(String.raw`E' \t\r\n'`);
const SUMMARY_LENGTH = Prisma.raw(String(SUMMARY_TEXT_LENGTH));

/** Which records of a scope a query is of; `hideProject` for who must not learn the notes, see `hidesNotes`. */
type Matching = {
  scope: Prisma.Sql;
  q?: string;
  employeeId?: string;
  hideProject?: boolean;
};

/** `FROM` and `WHERE` of these records; in a group, with its "groupKey". */
function recordsSql(
  { scope, q, employeeId, hideProject }: Matching,
  group: ProfileGroup | undefined,
): Prisma.Sql {
  // Worked out once per row (OFFSET 0), though the order and the cursor use it
  const groups = group
    ? Prisma.sql`CROSS JOIN LATERAL (
        SELECT ${groupKeySql(group)} AS "groupKey" OFFSET 0) AS grouped`
    : Prisma.empty;
  return Prisma.sql`FROM "ProfileData" ${groups}
    WHERE ${scope}
      ${
        q
          ? Prisma.sql`AND (title ILIKE ${likePattern(q)} ${hideProject ? Prisma.empty : Prisma.sql`OR project ILIKE ${likePattern(q)}`}
        OR ${EMPLOYEE_NAME} ILIKE ${likePattern(q)})`
          : Prisma.empty
      }
      ${employeeId ? Prisma.sql`AND "employeeId" = ${employeeId}` : Prisma.empty}`;
}

/**
 * Summaries of the records in `scope` in the order of `arrangement`, read field by
 * field from the document in the database: neither the document nor an
 * uploaded photo leaves it. `userId` is who looks at them.
 *
 * The page is chosen first: next to a sort, Postgres would read the fields of
 * every record before it. With a photo a document is large, and each `#>>`
 * unpacks it again, so it is unpacked once (OFFSET 0).
 */
export function summaryQuery(
  scope: Prisma.Sql,
  userId: string,
  take: number,
  after: Position | undefined,
  q: string | undefined,
  arrangement: Arrangement,
  employeeId?: string,
  hideProject = false,
  onlyRevised = false,
): Prisma.Sql {
  const records = { scope, q, employeeId, hideProject };
  const image = Prisma.sql`doc #>> '{basics,image}'`;
  return Prisma.sql`
    SELECT id, title, ${hideProject ? Prisma.sql`'' AS project, false AS "isMain"` : Prisma.sql`project, "isMain"`}, "createdAt", "updatedAt",
      visibility, "employeeAccess", ${HAS_REVISION} AS "hasRevision",
      ${hideProject ? Prisma.sql`false` : IS_SHARED} AS "isShared",
      ${editsReady(userId)} AS "editsReady",
      "employeeId", ${EMPLOYEE_NAME} AS "employeeName",
      ${arrangement.group ? Prisma.sql`"groupKey",` : Prisma.empty}
      doc #>> '{basics,name}' AS name,
      doc #>> '{basics,label}' AS label,
      CASE WHEN left(${image}, 5) = 'data:' THEN NULL ELSE ${image} END AS "imageLink",
      coalesce(left(${image}, 5) = 'data:', false) AS "hasPhoto",
      nullif(left(btrim(doc #>> '{basics,summary}', ${BLANKS}), ${SUMMARY_LENGTH}), '') AS summary,
      doc #>> '{work,0,position}' AS "workPosition",
      doc #>> '{work,0,name}' AS "workName"
    FROM (
      SELECT id ${arrangement.group ? Prisma.sql`, "groupKey"` : Prisma.empty}
      ${recordsSql(records, arrangement.group)}
      ${onlyRevised ? Prisma.sql`AND ${HAS_REVISION}` : Prisma.empty}
      ${after ? Prisma.sql`AND ${afterSql(arrangement, after)}` : Prisma.empty}
      ORDER BY ${orderSql(arrangement)}
      LIMIT ${take}
    ) AS page
    JOIN "ProfileData" USING (id)
    -- Changed by nothing, but unpacked
    CROSS JOIN LATERAL (SELECT content || '{}' AS doc OFFSET 0) AS unpacked
    ORDER BY ${orderSql(arrangement)}`;
}

function toSummary(row: SummaryRow): ProfileDataSummaryDto {
  return {
    id: row.id,
    title: row.title,
    project: row.project,
    isMain: row.isMain,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    employee:
      row.employeeId && row.employeeName
        ? { id: row.employeeId, fullName: row.employeeName }
        : null,
    visibility: row.visibility,
    employeeAccess: row.employeeAccess,
    hasRevision: row.hasRevision,
    isShared: row.isShared,
    editsReady: row.editsReady,
    name: row.name,
    label: row.label,
    imageUrl: row.hasPhoto ? photoPath(row.id, row.updatedAt) : row.imageLink,
    summary: row.summary,
    workPosition: row.workPosition,
    workName: row.workName,
  };
}

/**
 * What a profile without a look of its own starts with: the look of the company
 * in the language of the text, if that is clear.
 */
async function companyLook(
  tx: Prisma.TransactionClient,
  membership: Membership | undefined,
  content: unknown,
): Promise<Prisma.InputJsonObject | undefined> {
  if (!membership) return undefined;
  const company = await tx.organization.findUnique({
    where: { id: membership.organizationId },
    select: { look: true },
  });
  if (!company?.look) return undefined;
  const { templateId, settings } = company.look as unknown as ResumeLookDto;
  const language = languageOfText(content) ?? settings.language;
  return toJson({ templateId, settings: { ...settings, language } });
}

@Injectable()
export class ProfileDataService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly users: UsersService,
    private readonly entitlements: Entitlements,
    private readonly access: ProfileAccess,
    private readonly renderer: RendererClient,
  ) {}

  /**
   * Refuses (400) a look links could not be shown with. Only a clear answer
   * counts: while the renderer is away the resume must still be saved.
   */
  async assertLook(look: ResumeLookDto | undefined): Promise<void> {
    if (!look) return;
    try {
      await assertTemplate(this.renderer, look.templateId);
    } catch (error) {
      if (!(error instanceof ServiceUnavailableException)) throw error;
    }
  }

  async create(account: Account, dto: CreateProfileDataDto) {
    await this.assertLook(dto.look);
    return this.prisma.$transaction((tx) => this.createIn(tx, account, dto));
  }

  /** The same as a part of a larger change. */
  createIn(
    tx: Prisma.TransactionClient,
    account: Account,
    dto: CreateProfileDataDto,
  ) {
    return this.insert(tx, account, {
      title: dto.title,
      project: dto.project,
      employeeId: dto.employeeId,
      visibility: dto.visibility,
      employeeAccess: dto.employeeAccess,
      content: toJson(dto.content),
      look: dto.look && toJson(dto.look),
    });
  }

  /**
   * Stores a new record unless its user is at a limit (403). New records of
   * one user wait for each other, so parallel requests cannot pass the limit
   * together.
   */
  private async insert(
    tx: Prisma.TransactionClient,
    account: Account,
    data: Omit<
      Prisma.ProfileDataUncheckedCreateInput,
      'createdById' | 'organizationId'
    >,
  ) {
    const createdById = account.userId;
    await this.users.lockActive(tx, createdById);
    const membership = await this.entitlements.assertProfileRoom(tx, account);
    // After the lock of the company, as every other save
    const content = await storePhoto(tx, createdById, data.content);
    if (data.employeeId) {
      await this.assertEmployee(tx, membership, data.employeeId);
    }
    const look = data.look ?? (await companyLook(tx, membership, content));
    const created = await this.entitlements.withinNames(tx, account, () =>
      tx.profileData.create({
        data: {
          ...data,
          content,
          ...(look && { look }),
          createdById,
          ...(membership && { organizationId: membership.organizationId }),
        },
        include: WITH_EMPLOYEE,
      }),
    );
    if (membership) {
      const { PROFILE_SHARED } = NotificationType;
      await tellEmployees(tx, PROFILE_SHARED, [created.id], createdById);
    }
    return created;
  }

  /**
   * Puts another document into a profile of this employee, as a part of a larger
   * change. 409 when the profile has changed since `updatedAt`, is gone or of
   * somebody else. Call under `lockCompany`.
   */
  async replaceContent(
    tx: Prisma.TransactionClient,
    userId: string,
    profile: { id: string; employeeId: string; updatedAt: string },
    content: JsonResumeDto,
  ): Promise<void> {
    const stored = await storePhoto(tx, userId, content);
    const { count } = await tx.profileData.updateMany({
      where: {
        ...(await this.access.editable(userId, tx)),
        id: profile.id,
        employeeId: profile.employeeId,
        updatedAt: new Date(profile.updatedAt),
      },
      data: { content: toJson(stored) },
    });
    if (count === 0) {
      throw new ConflictException({
        statusCode: HttpStatus.CONFLICT,
        message: 'The profile was changed since it was loaded',
        code: 'VERSION_CHANGED',
      });
    }
    const { PROFILE_CHANGED } = NotificationType;
    await tellEmployees(tx, PROFILE_CHANGED, [profile.id], userId);
  }

  /**
   * Refuses (400) an employee who is not of the user's company. Call under
   * `lockCompany`: until the transaction ends the employee cannot be deleted.
   */
  private async assertEmployee(
    tx: Prisma.TransactionClient,
    membership: Membership | undefined,
    employeeId: string,
  ): Promise<void> {
    const found = membership?.role
      ? await tx.employee.count({
          where: { id: employeeId, organizationId: membership.organizationId },
        })
      : 0;
    if (found === 0) {
      throw new BadRequestException(
        `employeeId ${employeeId} is not an employee of the company`,
      );
    }
  }

  /** A page of summaries of the user's records, newest first by default. */
  async findPage(
    userId: string,
    query: ProfileDataQueryDto,
  ): Promise<Page<ProfileDataSummaryDto>> {
    const limit = query.limit ?? PAGE_LIMIT_DEFAULT;
    const { sort = PROFILE_SORTS[0], group, cursor } = query;
    const scope = query.tailorable
      ? await this.access.tailorable(userId)
      : await this.access.readable(userId);
    const hideProject = hidesNotes(scope);
    const arrangement = {
      sort,
      // A cursor would name the group
      group: hideProject && group === 'project' ? undefined : group,
    };
    const after =
      cursor === undefined ? undefined : decodePosition(arrangement, cursor);
    const q = query.q?.trim();
    const rows = await this.prisma.$queryRaw<SummaryRow[]>(
      // One row more tells whether there is a next page
      summaryQuery(
        scopeSql(scope),
        userId,
        limit + 1,
        after,
        q || undefined,
        arrangement,
        query.employeeId,
        hideProject,
        query.hasRevision === 'true',
      ),
    );
    const shown = rows.slice(0, limit);
    const last = shown.at(-1);
    return {
      items: shown.map((row) => toSummary(row)),
      nextCursor:
        rows.length > limit && last
          ? encodePosition(arrangement, {
              groupKey: last.groupKey,
              sortKey: sortKeyOf(sort, last),
              id: last.id,
            })
          : null,
    };
  }

  /** All records a list would show page by page, or one group of them, in its order. */
  async findIds(
    userId: string,
    {
      q,
      employeeId,
      sort = PROFILE_SORTS[0],
      group,
      groupKey,
    }: ProfileIdsQueryDto,
  ): Promise<ProfileIdsDto> {
    const scope = await this.access.readable(userId);
    const hideProject = hidesNotes(scope);
    const hidden = hideProject && group === 'project';
    // To them no record has a project
    if (hidden && groupKey) return { items: [] };
    const arrangement = { sort, group: hidden ? undefined : group };
    const records = {
      scope: scopeSql(scope),
      q: q?.trim(),
      employeeId,
      hideProject,
    };
    const items = await this.prisma.$queryRaw<ProfileIdsDto['items']>`
      SELECT id, "employeeId" ${recordsSql(records, arrangement.group)}
      ${arrangement.group && groupKey !== undefined ? Prisma.sql`AND "groupKey" = ${groupKey}` : Prisma.empty}
      ORDER BY ${orderSql(arrangement)}`;
    return { items };
  }

  /** A title for a new record that no other of the same employee has, or of nobody. */
  async freeTitle(
    userId: string,
    {
      title,
      employeeId = null,
    }: Pick<FreeTitleQueryDto, 'title'> & {
      employeeId?: string | null;
    },
  ): Promise<FreeTitleDto> {
    const alike = await this.prisma.profileData.findMany({
      where: {
        ...(await this.access.readable(userId)),
        employeeId,
        title: {
          startsWith: escapeLike(startOfNumbered(title)),
          mode: 'insensitive',
        },
      },
      select: { title: true },
    });
    return {
      title: freeTitle(
        title,
        alike.map((record) => record.title),
      ),
    };
  }

  /** The uploaded photo of a record; 404 when it has none. */
  async findPhoto(id: string, userId: string) {
    const record = await this.prisma.profileData.findFirst({
      where: { ...(await this.access.readable(userId)), id },
      select: { content: true },
    });
    const content = record?.content as { basics?: { image?: unknown } } | null;
    const photo = decodePhoto(content?.basics?.image);
    if (!photo) {
      throw new NotFoundException(`ProfileData with ID ${id} has no photo`);
    }
    return photo;
  }

  async findOne(id: string, userId: string) {
    const scope = await this.access.readable(userId);
    const profileData = await this.prisma.profileData.findFirst({
      where: { ...scope, id },
      include: WITH_EMPLOYEE,
    });

    if (!profileData) throw notFound(id);

    return hidesNotes(scope)
      ? { ...profileData, project: '', isMain: false }
      : profileData;
  }

  /** The same for a change: 403 for who may only read the record. */
  private async findEditable(id: string, userId: string) {
    const record = await this.findOne(id, userId);
    const editable = await this.prisma.profileData.count({
      where: { ...(await this.access.editable(userId)), id },
    });
    if (editable === 0) {
      throw new ForbiddenException('Only managers change it');
    }
    return record;
  }

  /**
   * Changes the given fields. With `dto.updatedAt` only when the record is
   * still that version, else 409. One statement checks, writes and returns the
   * record: two saves of the same version cannot both pass, and the caller
   * gets the version it wrote, never a later one. What was shared with one
   * employee is not shared with the next one by itself.
   */
  async update(id: string, account: Account, dto: UpdateProfileDataDto) {
    const { userId } = account;
    const { employeeId } = dto;
    // The profile may have been given to somebody else in the meantime
    const shares = dto.visibility ?? dto.employeeAccess;
    if (shares !== undefined && employeeId === undefined) {
      throw new BadRequestException(
        'visibility and employeeAccess need the employeeId they are for',
      );
    }
    await this.assertLook(dto.look);
    const addsPhoto = bringsPhoto(dto.content);
    const stored = async (db: Prisma.TransactionClient | PrismaService) => {
      if (!dto.content) return dto;
      if (addsPhoto) {
        const { updatedAt } = dto;
        const count = await db.profileData.count({
          where: {
            ...(await this.access.editable(userId, db)),
            id,
            ...(updatedAt && { updatedAt: new Date(updatedAt) }),
          },
        });
        // It is refused below: no photo is kept for it
        if (count === 0) return dto;
      }
      const content = await storePhoto(db, userId, dto.content);
      return { ...dto, content };
    };
    const change = async (tx: Prisma.TransactionClient) => {
      const membership = await membershipOf(tx, userId);
      // Before any row, as those who delete a company with its links do
      if (membership) await lockCompany(tx, membership.organizationId);
      const toStore = await stored(tx);
      const before = membership && (await this.beforeChange(tx, id, toStore));
      const written =
        employeeId !== undefined
          ? await this.assign(tx, id, userId, { ...toStore, employeeId })
          : await this.write(tx, id, userId, toStore);
      if (dto.closeLinks && written.length > 0) {
        await tx.resumeLink.deleteMany({ where: { profileDataId: id } });
      }
      const [after] = written;
      if (before && after) {
        const seen =
          before.visibility === ProfileVisibility.SHARED_WITH_EMPLOYEE &&
          before.employeeId === after.employeeId;
        const { PROFILE_SHARED, PROFILE_CHANGED } = NotificationType;
        if (!seen) await tellEmployees(tx, PROFILE_SHARED, [id], userId);
        else if (before.changes) {
          await tellEmployees(tx, PROFILE_CHANGED, [id], userId);
        }
      }
      return written;
    };
    // Its employee may have to be told
    const ofCompany =
      dto.content !== undefined &&
      (await membershipOf(this.prisma, userId)) !== undefined;
    const mayRename =
      dto.content !== undefined &&
      (await this.entitlements.limitsNames(account));
    const locks = mayRename || dto.closeLinks || addsPhoto;
    const [updated] =
      locks || ofCompany || employeeId !== undefined
        ? await this.prisma.$transaction(async (tx) => {
            if (!locks) return change(tx);
            await this.users.lockActive(tx, userId);
            return this.entitlements.withinNames(tx, account, () => change(tx));
          }, SAVE_WAIT)
        : await this.write(this.prisma, id, userId, await stored(this.prisma));
    if (updated) return updated;

    await this.findEditable(id, userId); // 404 when there is no such record
    throw new ConflictException(
      'This profile data was changed since it was loaded',
    );
  }

  /** Who sees a profile, and whether the change is one of its document. */
  private async beforeChange(
    tx: Prisma.TransactionClient,
    id: string,
    { content }: UpdateProfileDataDto,
  ) {
    const changes = content
      ? Prisma.sql`content IS DISTINCT FROM ${JSON.stringify(toJson(content))}::jsonb`
      : Prisma.sql`false`;
    const [before] = await tx.$queryRaw<
      {
        visibility: ProfileVisibility;
        employeeId: string | null;
        changes: boolean;
      }[]
    >`SELECT visibility, "employeeId", ${changes} AS changes
      FROM "ProfileData" WHERE id = ${id}`;
    return before as typeof before | undefined;
  }

  /**
   * `write` of a profile given to an employee, or taken from one. Call under
   * `lockCompany`.
   */
  private async assign(
    tx: Prisma.TransactionClient,
    id: string,
    userId: string,
    dto: UpdateProfileDataDto & { employeeId: string | null },
  ) {
    const { employeeId } = dto;
    if (employeeId) {
      // Read under the lock: it may have changed during the wait
      const membership = await membershipOf(tx, userId);
      await this.assertEmployee(tx, membership, employeeId);
    }
    const before = await tx.profileData.findFirst({
      where: { ...(await this.access.editable(userId, tx)), id },
      select: { employeeId: true },
    });
    if (before?.employeeId === employeeId) {
      return this.write(tx, id, userId, dto);
    }
    const written = await this.write(tx, id, userId, {
      ...dto,
      visibility: dto.visibility ?? ProfileVisibility.INTERNAL,
      employeeAccess: dto.employeeAccess ?? EmployeeAccess.READ,
    });
    if (written.length > 0) {
      // The words of one employee are not for the next one
      const ofProfile = { where: { profileDataId: id } };
      await tx.profileRevision.deleteMany(ofProfile);
      await tx.notification.deleteMany(ofProfile);
    }
    return written;
  }

  private async write(
    db: Pick<Prisma.TransactionClient, 'profileData' | 'user'>,
    id: string,
    userId: string,
    dto: UpdateProfileDataDto,
  ) {
    return db.profileData.updateManyAndReturn({
      where: {
        ...(await this.access.editable(userId, db)),
        id,
        ...(dto.updatedAt !== undefined && {
          updatedAt: new Date(dto.updatedAt),
        }),
      },
      data: {
        ...(dto.title !== undefined && { title: dto.title }),
        ...(dto.project !== undefined && { project: dto.project }),
        ...(dto.content !== undefined && { content: toJson(dto.content) }),
        ...(dto.look !== undefined && { look: toJson(dto.look) }),
        ...(dto.employeeId !== undefined && { employeeId: dto.employeeId }),
        visibility: dto.visibility,
        employeeAccess: dto.employeeAccess,
      },
      include: WITH_EMPLOYEE,
    });
  }

  /**
   * Copies a record of the user into a new one. The project is not copied: a
   * copy is usually made for another one.
   */
  async duplicate(
    id: string,
    account: Account,
    names: DuplicateProfileDataDto = {},
  ) {
    const source = await this.findOne(id, account.userId); // Ensures existence and access

    return this.prisma.$transaction((tx) =>
      this.insert(tx, account, {
        title: names.title ?? copyTitle(source.title),
        project: names.project,
        employeeId: source.employeeId,
        content: source.content ?? Prisma.JsonNull,
        look: source.look ?? undefined,
      }),
    );
  }

  /** Deletes a record with the links that show it. */
  async remove(id: string, userId: string) {
    const record = await this.findEditable(id, userId);
    const { count } = await this.prisma.profileData.deleteMany({
      where: { ...(await this.access.editable(userId)), id },
    });
    // Another request deleted it in the meantime
    if (count === 0) throw notFound(id);
    return record;
  }
}
