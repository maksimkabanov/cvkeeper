import { BadRequestException } from '@nestjs/common';
import { Prisma } from '../generated/client';
import { decodeCursor, encodeCursor } from '../pagination/pagination';

/** Orders of the profile list. The first one is the default. */
export const PROFILE_SORTS = [
  'updated_desc',
  'created_desc',
  'title_asc',
  'title_desc',
] as const;
export type ProfileSort = (typeof PROFILE_SORTS)[number];

/** What the profile list can be grouped by. */
export const PROFILE_GROUPS = ['project', 'label', 'name', 'employee'] as const;
export type ProfileGroup = (typeof PROFILE_GROUPS)[number];

/** How a list is arranged: groups first, the sort within each of them. */
export type Arrangement = { sort: ProfileSort; group?: ProfileGroup };

/** The position after the last item of a page of an arranged list. */
export type Position = {
  /** The normalized value of the group; absent without groups. */
  groupKey?: string;
  sortKey: Date | string;
  id: string;
};

const SORTS: Record<
  ProfileSort,
  { key: Prisma.Sql; type: 'date' | 'text'; descending: boolean }
> = {
  updated_desc: {
    key: Prisma.sql`"updatedAt"`,
    type: 'date',
    descending: true,
  },
  created_desc: {
    key: Prisma.sql`"createdAt"`,
    type: 'date',
    descending: true,
  },
  title_asc: {
    key: Prisma.sql`title COLLATE "natural_order"`,
    type: 'text',
    descending: false,
  },
  title_desc: {
    key: Prisma.sql`title COLLATE "natural_order"`,
    type: 'text',
    descending: true,
  },
};

/** Of the employee whose resume it is; an individual's records have none. */
export const EMPLOYEE_NAME = Prisma.sql`(SELECT "fullName" FROM "Employee"
  WHERE "Employee".id = "ProfileData"."employeeId")`;

/** The document; of a company the copy without the photo, which is quicker to read for a whole list. */
const DOCUMENT = Prisma.sql`coalesce((SELECT searched.content FROM "SearchedProfile" searched
  WHERE searched."profileDataId" = "ProfileData".id), content)`;

const GROUP_VALUES: Record<ProfileGroup, Prisma.Sql> = {
  project: Prisma.sql`project`,
  label: Prisma.sql`${DOCUMENT} #>> '{basics,label}'`,
  name: Prisma.sql`${DOCUMENT} #>> '{basics,name}'`,
  employee: EMPLOYEE_NAME,
};

/**
 * The key of the main profiles, a group of their own before the projects: no
 * other key is a space, and a space comes before all of them.
 */
const MAIN_KEY = Prisma.raw(`' '`);

/**
 * The key of a group: case and extra spaces (no-break ones too) do not make another one, and an
 * empty key is the group of the records without a value. `groupKeyOf` of the
 * workplace (`model/arrange.ts`) does the same: change both together.
 */
export function groupKeySql(group: ProfileGroup): Prisma.Sql {
  const spaces = Prisma.raw(String.raw`'[\s\u00a0]+'`);
  const key = Prisma.sql`lower(btrim(regexp_replace(coalesce(${GROUP_VALUES[group]}, ''), ${spaces}, ' ', 'g')) COLLATE "natural_order")`;
  return group === 'project'
    ? Prisma.sql`CASE WHEN "isMain" THEN ${MAIN_KEY} ELSE ${key} END`
    : key;
}

/** `ORDER BY`: groups by name, the one without a value last; then the sort. */
export function orderSql({ sort, group }: Arrangement): Prisma.Sql {
  const { key, descending } = SORTS[sort];
  const direction = descending ? Prisma.sql`DESC` : Prisma.sql`ASC`;
  const groups = group
    ? Prisma.sql`"groupKey" = '', "groupKey", `
    : Prisma.empty;
  return Prisma.sql`${groups}${key} ${direction}, id DESC`;
}

/** The condition for rows after `after` in the order of `orderSql`. */
export function afterSql(
  { sort, group }: Arrangement,
  after: Position,
): Prisma.Sql {
  const { key, descending } = SORTS[sort];
  const { groupKey, sortKey, id } = after;
  const beyond = descending ? Prisma.sql`<` : Prisma.sql`>`;
  const inGroup = descending
    ? Prisma.sql`(${key}, id) < (${sortKey}, ${id})`
    : Prisma.sql`(${key} ${beyond} ${sortKey} OR (${key} = ${sortKey} AND id < ${id}))`;
  if (!group || groupKey === undefined) return inGroup;
  // Nothing comes after the group without a value
  const nextGroups =
    groupKey === ''
      ? Prisma.sql`false`
      : Prisma.sql`"groupKey" = '' OR "groupKey" > ${groupKey}`;
  return Prisma.sql`(${nextGroups} OR ("groupKey" = ${groupKey} AND ${inGroup}))`;
}

const isDefault = ({ sort, group }: Arrangement) =>
  sort === 'updated_desc' && group === undefined;

/**
 * The cursor of an arranged list. The default order keeps the cursor of every
 * other list; the rest name their arrangement, as a position means nothing in
 * another one.
 */
export function encodePosition(
  arrangement: Arrangement,
  { groupKey, sortKey, id }: Position,
): string {
  if (isDefault(arrangement) && sortKey instanceof Date) {
    return encodeCursor({ updatedAt: sortKey, id });
  }
  const { sort, group } = arrangement;
  return Buffer.from(
    JSON.stringify([sort, group ?? null, groupKey ?? null, sortKey, id]),
  ).toString('base64url');
}

/** Reads a cursor of this arrangement; any other one gets 400. */
export function decodePosition(
  arrangement: Arrangement,
  cursor: string,
): Position {
  if (isDefault(arrangement)) {
    const { updatedAt, id } = decodeCursor(cursor);
    return { sortKey: updatedAt, id };
  }
  const invalid = () => new BadRequestException('cursor is not valid');
  let parsed: unknown;
  try {
    parsed = JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8'));
  } catch {
    throw invalid();
  }
  if (!Array.isArray(parsed) || parsed.length !== 5) throw invalid();
  const [sort, group, groupKey, sortKey, id] = parsed as unknown[];
  if (
    sort !== arrangement.sort ||
    group !== (arrangement.group ?? null) ||
    (arrangement.group ? typeof groupKey !== 'string' : groupKey !== null) ||
    typeof sortKey !== 'string' ||
    typeof id !== 'string' ||
    id === ''
  ) {
    throw invalid();
  }
  const position = {
    ...(typeof groupKey === 'string' && { groupKey }),
    id,
  };
  // Postgres stores no NUL and refuses a parameter that holds one
  if ([groupKey, sortKey, id].some((v) => String(v).includes('\0'))) {
    throw invalid();
  }
  if (SORTS[arrangement.sort].type === 'text') return { ...position, sortKey };
  const date = new Date(sortKey);
  if (Number.isNaN(date.getTime())) throw invalid();
  return { ...position, sortKey: date };
}

/** The value of a row its list is sorted by. */
export function sortKeyOf(
  sort: ProfileSort,
  row: { title: string; createdAt: Date; updatedAt: Date },
): Date | string {
  if (sort === 'updated_desc') return row.updatedAt;
  return sort === 'created_desc' ? row.createdAt : row.title;
}
