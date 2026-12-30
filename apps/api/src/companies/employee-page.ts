import { BadRequestException } from '@nestjs/common';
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

/**
 * Employees of a company by name, after `after`: those whose name or email has
 * every word of `search`, in any order. The rows are `EmployeeDto`.
 */
export function employeesQuery(
  organizationId: string,
  search: string,
  after: Position | undefined,
  take: number,
): Prisma.Sql {
  const words = wordsOf(search).map(
    (word) => Prisma.sql`AND position(${word} IN ${TEXT}) > 0`,
  );
  return Prisma.sql`
    SELECT e.id, e."fullName", e.email, e."createdAt",
      (SELECT count(*)::int FROM "ProfileData" p WHERE p."employeeId" = e.id) AS profiles,
      e."userId" IS NOT NULL AS "hasAccount",
      EXISTS (SELECT 1 FROM "OrganizationManager" m WHERE m."userId" = e."userId") AS manages
    FROM "Employee" e
    WHERE e."organizationId" = ${organizationId}
      ${words.length > 0 ? Prisma.join(words, ' ') : Prisma.empty}
      ${after ? Prisma.sql`AND (${NAME}, e.id) > (${after.fullName}, ${after.id})` : Prisma.empty}
    ORDER BY ${NAME}, e.id
    LIMIT ${take}`;
}
