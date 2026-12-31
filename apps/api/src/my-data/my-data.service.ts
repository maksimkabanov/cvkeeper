import { Injectable } from '@nestjs/common';
import { membershipOf } from '../access/membership';
import { hidesNotes, ProfileAccess } from '../access/profile-access';
import { withPhoto } from '../photos/stored-photos';
import { PrismaService } from '../prisma.service';
import { visibleDrafts } from '../profile-drafts/visible-drafts';
import type {
  MyOfferedProfilesDto,
  MyProfilesDto,
  MyVacanciesDto,
} from './my-data.dto';

/** Few, as each is a whole document, maybe with a photo. */
export const MY_DATA_PAGE = 20;

/**
 * In the order of the ids: unlike the latest change, an id stays the same, so
 * what is edited between two pages is neither left out nor told twice.
 */
const pageAfter = (cursor: string | undefined) => ({
  orderBy: { id: 'asc' as const },
  // One more tells whether there is a next page
  take: MY_DATA_PAGE + 1,
  where: cursor === undefined ? {} : { id: { gt: cursor } },
});

function toPage<T extends { id: string }>(rows: T[]) {
  const shown = rows.slice(0, MY_DATA_PAGE);
  return {
    items: shown.map(({ id: _id, ...item }) => item),
    nextCursor: rows.length > MY_DATA_PAGE ? (shown.at(-1)?.id ?? null) : null,
  };
}

/** What the file "Download my data" is made of: whole records, many at a time. */
@Injectable()
export class MyDataService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: ProfileAccess,
  ) {}

  /** The profiles the user sees; a manager those of the whole company. */
  async profiles(userId: string, cursor?: string): Promise<MyProfilesDto> {
    const scope = await this.access.readable(userId);
    const { where, ...page } = pageAfter(cursor);
    const { items, nextCursor } = toPage(
      await this.prisma.profileData.findMany({
        ...page,
        where: { AND: [scope, where] },
        select: {
          id: true,
          title: true,
          project: true,
          createdAt: true,
          updatedAt: true,
          content: true,
        },
      }),
    );
    const whole = await this.withPhotos(items);
    return {
      items: hidesNotes(scope)
        ? whole.map((item) => ({ ...item, project: '' }))
        : whole,
      nextCursor,
    };
  }

  async offeredProfiles(
    userId: string,
    cursor?: string,
  ): Promise<MyOfferedProfilesDto> {
    const membership = await membershipOf(this.prisma, userId);
    if (!membership) return { items: [], nextCursor: null };
    const { where, ...page } = pageAfter(cursor);
    const { items, nextCursor } = toPage(
      await this.prisma.profileDraft.findMany({
        ...page,
        where: { AND: [visibleDrafts(userId, membership), where] },
        select: {
          id: true,
          title: true,
          project: true,
          comment: true,
          updatedAt: true,
          content: true,
        },
      }),
    );
    return { items: await this.withPhotos(items), nextCursor };
  }

  /** The file is read where the address of a photo leads nowhere. */
  private withPhotos<T extends { content: unknown }>(items: T[]): Promise<T[]> {
    return Promise.all(
      items.map(async (item) => ({
        ...item,
        content: await withPhoto(this.prisma, item.content),
      })),
    );
  }

  async vacancies(userId: string, cursor?: string): Promise<MyVacanciesDto> {
    const { where, ...page } = pageAfter(cursor);
    return toPage(
      await this.prisma.vacancy.findMany({
        ...page,
        where: { userId, ...where },
        select: {
          id: true,
          title: true,
          company: true,
          text: true,
          createdAt: true,
        },
      }),
    );
  }
}
