import { Prisma } from '../../generated/client';

/** What the company can tell of the account of an employee. */
export const EMPLOYEE_STATUSES = [
  'none',
  'noAccount',
  'invited',
  'active',
  'stopped',
] as const;
export type EmployeeStatus = (typeof EMPLOYEE_STATUSES)[number];

type AccountParts = {
  /** Joins what the others read. */
  join: Prisma.Sql;
  /** An `EmployeeStatus`. */
  status: Prisma.Sql;
  /** The columns `accountEmail`, `fixedEmail` and `invitedUntil`. */
  columns: Prisma.Sql;
};

/**
 * Parts of a query of `"Employee" e` that tell of the accounts. Invitations,
 * stopped accounts and all the emails are only for the owner (`owns`): for
 * another manager there is `active` or `noAccount`.
 */
export function employeeAccounts(owns: boolean): AccountParts {
  if (!owns) {
    return {
      join: Prisma.empty,
      status: Prisma.sql`CASE WHEN e."userId" IS NULL THEN 'noAccount' ELSE 'active' END`,
      columns: Prisma.sql`NULL::text AS "accountEmail", NULL::text AS "fixedEmail",
        NULL::timestamp AS "invitedUntil"`,
    };
  }
  const active = Prisma.sql`(a.id IS NOT NULL AND a."deactivatedAt" IS NULL)`;
  return {
    // The invitations are those of `openInvitation`
    join: Prisma.sql`
      LEFT JOIN "Account" a ON a."employeeId" = e.id
        AND a."companyId" = e."organizationId" AND a."deletedAt" IS NULL
      LEFT JOIN LATERAL (
        SELECT email, "expiresAt" FROM "CompanyInvitation"
        WHERE "employeeId" = e.id AND "companyId" = e."organizationId"
          AND "acceptedAt" IS NULL AND "revokedAt" IS NULL AND "expiresAt" > ${new Date()}
        ORDER BY "createdAt" DESC LIMIT 1
      ) i ON NOT ${active}`,
    status: Prisma.sql`CASE WHEN ${active} THEN 'active' WHEN i.email IS NOT NULL THEN 'invited'
      WHEN a.id IS NOT NULL THEN 'stopped' ELSE 'none' END`,
    columns: Prisma.sql`coalesce(i.email, a.email) AS "accountEmail",
      CASE WHEN a."deactivatedAt" IS NOT NULL THEN a.email END AS "fixedEmail",
      i."expiresAt" AS "invitedUntil"`,
  };
}
