import { Injectable } from '@nestjs/common';
import { Prisma } from '../generated/client';
import { PrismaService } from '../prisma.service';
import { membershipOf } from './membership';

/**
 * A part of a `where` that leaves only the profiles somebody may use. Callers
 * spread it and add keys of their own (`id`, `updatedAt`, the `OR` of a cursor),
 * which would replace the same key here: a choice between owners goes into
 * `AND`, as `{ AND: [{ OR: [...] }] }`, never into a top-level `OR`.
 */
export type ProfileScope = { createdById: string } | { organizationId: string };

/** The same for links to profiles. */
export type LinkScope =
  { createdById: string } | { profileData: { organizationId: string } };

/** Leaves nothing: no user has this id. */
const NOTHING: ProfileScope = { createdById: '' };

/**
 * The one place that knows whose profiles a user may see and change. Every
 * query of `ProfileData` for a user takes its filter from here. A profile
 * outside of it is answered like one that does not exist. In a transaction pass
 * it as `db`: a second connection for each would use up the pool.
 *
 * An individual has their own profiles, a manager those of the company. The
 * other accounts of a company see nothing yet (item 6 of docs/roadmap.md).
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
    const { organizationId, role } = membership;
    return role ? { organizationId } : NOTHING;
  }

  /** What the user may change, delete, tailor and share by a link. */
  editable(
    userId: string,
    db?: Pick<Prisma.TransactionClient, 'user'>,
  ): Promise<ProfileScope> {
    return this.readable(userId, db);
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
    const scope = await this.readable(userId);
    return 'organizationId' in scope
      ? Prisma.sql`"organizationId" = ${scope.organizationId}`
      : Prisma.sql`"createdById" = ${scope.createdById}`;
  }
}
