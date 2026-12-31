import { Injectable } from '@nestjs/common';
import { EmployeeAccess, Prisma, ProfileVisibility } from '../generated/client';
import { PrismaService } from '../prisma.service';
import { membershipOf } from './membership';

/**
 * A part of a `where` that leaves only the profiles somebody may use. Callers
 * spread it and add keys of their own (`id`, `updatedAt`, the `OR` of a cursor),
 * which would replace the same key here: a choice between owners goes into
 * `AND`, as `{ AND: [{ OR: [...] }] }`, never into a top-level `OR`.
 */
type EditableScope = { createdById: string } | { organizationId: string };

/** What a company has shared with one of its employees. */
type SharedScope = {
  visibility: typeof ProfileVisibility.SHARED_WITH_EMPLOYEE;
  employee: { userId: string };
  /** Only what they may propose changes of. */
  employeeAccess?: typeof EmployeeAccess.EDIT;
};

type ProfileScope = EditableScope | SharedScope;

/** The same for links to profiles. */
type LinkScope =
  { createdById: string } | { profileData: { organizationId: string } };

/** Leaves nothing: no user has this id. */
const NOTHING: EditableScope = { createdById: '' };

/**
 * The one place that knows whose profiles a user may see and change. Every
 * query of `ProfileData` for a user takes its filter from here. A profile
 * outside of it is answered like one that does not exist. In a transaction pass
 * it as `db`: a second connection for each would use up the pool.
 *
 * An individual has their own profiles, a manager those of the company. The
 * other accounts of a company read what it shares with them of their own.
 */
@Injectable()
export class ProfileAccess {
  constructor(private readonly prisma: PrismaService) {}

  /** What the user may open, list and copy. */
  async readable(
    userId: string,
    db: Pick<Prisma.TransactionClient, 'user'> = this.prisma,
  ): Promise<ProfileScope> {
    const membership = await membershipOf(db, userId);
    if (!membership) return { createdById: userId };
    const { organizationId, role, stopped } = membership;
    if (role) return { organizationId };
    if (stopped) return NOTHING;
    return {
      visibility: ProfileVisibility.SHARED_WITH_EMPLOYEE,
      employee: { userId },
    };
  }

  /** What the user may change, delete, tailor and share by a link. */
  async editable(
    userId: string,
    db: Pick<Prisma.TransactionClient, 'user'> = this.prisma,
  ): Promise<EditableScope> {
    const membership = await membershipOf(db, userId);
    if (!membership) return { createdById: userId };
    const { organizationId, role } = membership;
    return role ? { organizationId } : NOTHING;
  }

  /**
   * What an employee may propose changes of, see src/revisions. Nothing for who
   * may change profiles at once.
   */
  async proposable(
    userId: string,
    db: Pick<Prisma.TransactionClient, 'user'>,
  ): Promise<ProfileScope> {
    const scope = await this.readable(userId, db);
    return 'employee' in scope
      ? { ...scope, employeeAccess: EmployeeAccess.EDIT }
      : NOTHING;
  }

  /**
   * What the user may tailor, if they may tailor at all (`Entitlements`): also
   * what an employee may propose changes of, who saves the result as a draft of
   * a new profile (src/profile-drafts).
   */
  async tailorable(
    userId: string,
    db: Pick<Prisma.TransactionClient, 'user'> = this.prisma,
  ): Promise<ProfileScope> {
    const own = await this.editable(userId, db);
    return own === NOTHING ? this.proposable(userId, db) : own;
  }

  /**
   * The links the user may see, change and close. Managers of a company answer
   * together for what is shared of its profiles, so they have the links of each
   * other too, also those of someone who has left.
   */
  async links(
    userId: string,
    db?: Pick<Prisma.TransactionClient, 'user'>,
  ): Promise<LinkScope> {
    const scope = await this.editable(userId, db);
    return 'organizationId' in scope
      ? { profileData: { organizationId: scope.organizationId } }
      : scope;
  }

  /** `readable` for a query written in SQL over "ProfileData". */
  async readableSql(userId: string): Promise<Prisma.Sql> {
    return scopeSql(await this.readable(userId));
  }
}

/**
 * Whether the notes of the company stay hidden: `project` may name a client, so
 * an employee does not get it with what is shared with them.
 */
export const hidesNotes = (scope: ProfileScope): scope is SharedScope =>
  'employee' in scope;

export function scopeSql(scope: ProfileScope): Prisma.Sql {
  if (hidesNotes(scope)) {
    return Prisma.sql`visibility = 'SHARED_WITH_EMPLOYEE' AND "employeeId" = (
      SELECT id FROM "Employee" WHERE "userId" = ${scope.employee.userId})
      ${scope.employeeAccess ? Prisma.sql`AND "employeeAccess" = 'EDIT'` : Prisma.empty}`;
  }
  return 'organizationId' in scope
    ? Prisma.sql`"organizationId" = ${scope.organizationId}`
    : Prisma.sql`"createdById" = ${scope.createdById}`;
}
