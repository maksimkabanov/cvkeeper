import { BadRequestException } from '@nestjs/common';
import { employeeAccounts, type EmployeeStatus } from '../auth';
import { forEachEmployee } from '../entitlements/plans';
import { employeeCounter, usedSql } from '../entitlements/usage-counters';
import { Prisma } from '../generated/client';

/** The position after the last employee of a page. */
type Position = { fullName: string; id: string };

export const encodePosition = ({ fullName, id }: Position): string =>
  Buffer.from(JSON.stringify([fullName, id])).toString('base64url');

/** What `encodePosition` wrote; anything else gets 400. */
export function decodePosition(cursor: string): Position {
  let parsed: unknown;
  try {
    parsed = JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8'));
  } catch {
    parsed = undefined;
  }
  if (
    !Array.isArray(parsed) ||
    parsed.length !== 2 ||
    // Postgres refuses a parameter that holds a NUL
    !parsed.every((part) => typeof part === 'string' && !part.includes('\0'))
  ) {
    throw new BadRequestException('cursor is not valid');
  }
  const [fullName, id] = parsed as [string, string];
  return { fullName, id };
}

/** The marks `normalize('NFD')` parts from their letters, here and in Postgres. */
const MARKS = '[\u0300-\u036f]';

/** The words of a search without case and accents, so that "Jose" finds "José". */
const wordsOf = (search: string): string[] =>
  search
    .normalize('NFD')
    .replace(new RegExp(MARKS, 'g'), '')
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);

const NAME = Prisma.sql`e."fullName" COLLATE "natural_order"`;
const TEXT = Prisma.sql`lower(regexp_replace(
  normalize(e."fullName" || ' ' || coalesce(e.email, ''), NFD), ${Prisma.raw(`'${MARKS}'`)}, '', 'g')
  COLLATE "natural_order")`;

const TAILORED = usedSql(
  Prisma.sql`${employeeCounter('')} || e.id`,
  'aiActions',
  forEachEmployee(0).aiActions.days,
);

/** Which employees a query is of; without a part, whatever it is. */
export type Wanted = {
  /** Every word is in the name or the email, in any order. */
  search?: string;
  status?: EmployeeStatus;
  id?: string;
  after?: Position;
  take?: number;
};

/** Employees of a company by name. The rows are `EmployeeDto`; `owns` as in `employeeAccounts`. */
export function employeesQuery(
  organizationId: string,
  owns: boolean,
  { search = '', status, id, after, take }: Wanted = {},
): Prisma.Sql {
  const account = employeeAccounts(owns);
  const conditions = [
    Prisma.sql`e."organizationId" = ${organizationId}`,
    ...wordsOf(search).map(
      (word) => Prisma.sql`position(${word} IN ${TEXT}) > 0`,
    ),
    ...(status ? [Prisma.sql`${account.status} = ${status}`] : []),
    ...(id === undefined ? [] : [Prisma.sql`e.id = ${id}`]),
    ...(after
      ? [Prisma.sql`(${NAME}, e.id) > (${after.fullName}, ${after.id})`]
      : []),
  ];
  return Prisma.sql`
    SELECT e.id, e."fullName", e.email, e."createdAt",
      (SELECT count(*)::int FROM "ProfileData" p WHERE p."employeeId" = e.id) AS profiles,
      ${TAILORED} AS tailored,
      e."userId" IS NOT NULL AS "hasAccount",
      EXISTS (SELECT 1 FROM "OrganizationManager" m WHERE m."userId" = e."userId") AS manages,
      ${account.status} AS status, ${account.columns}
    FROM "Employee" e ${account.join}
    WHERE ${Prisma.join(conditions, ' AND ')}
    ORDER BY ${NAME}, e.id
    ${take === undefined ? Prisma.empty : Prisma.sql`LIMIT ${take}`}`;
}

/** How many employees of the company have each status. The rows are `StatusCountDto`. */
export function statusesQuery(
  organizationId: string,
  owns: boolean,
): Prisma.Sql {
  const { join, status } = employeeAccounts(owns);
  return Prisma.sql`
    SELECT ${status} AS status, count(*)::int AS count
    FROM "Employee" e ${join}
    WHERE e."organizationId" = ${organizationId}
    GROUP BY 1`;
}
