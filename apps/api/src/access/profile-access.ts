import { Injectable } from '@nestjs/common';
import { Prisma } from '../generated/client';

/**
 * A part of a `where` that leaves only the profiles somebody may use. Callers
 * spread it and add keys of their own (`id`, `updatedAt`, the `OR` of a cursor),
 * which would replace the same key here: a choice between owners goes into
 * `AND`, as `{ AND: [{ OR: [...] }] }`, never into a top-level `OR`.
 */
export type ProfileScope = Pick<Prisma.ProfileDataWhereInput, 'createdById'>;

/**
 * The one place that knows whose profiles a user may see and change. Every
 * query of `ProfileData` for a user takes its filter from here, so companies
 * can come without changing the features. A profile outside of it is answered
 * like one that does not exist.
 *
 * Today both are the same: a user's own profiles. The answers are promises, as
 * the rights of a company will be read from the database.
 */
@Injectable()
export class ProfileAccess {
  /** What the user may open, list and copy. */
  readable(userId: string): Promise<ProfileScope> {
    return Promise.resolve({ createdById: userId });
  }

  /** What the user may change, delete, tailor and share by a link. */
  editable(userId: string): Promise<ProfileScope> {
    return Promise.resolve({ createdById: userId });
  }

  /** `readable` for a query written in SQL over "ProfileData". */
  readableSql(userId: string): Promise<Prisma.Sql> {
    return Promise.resolve(Prisma.sql`"createdById" = ${userId}`);
  }
}
