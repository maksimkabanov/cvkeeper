import { createHash, randomUUID } from 'node:crypto';
import {
  BadRequestException,
  HttpException,
  HttpStatus,
  NotFoundException,
  PayloadTooLargeException,
} from '@nestjs/common';
import { membershipOf } from '../access/membership';
import { DAY_MS } from '../durations';
import type { Prisma } from '../generated/client';
import { isJsonObject } from '../json-object';
import { PHOTO_PATH, PHOTO_PATH_PATTERN } from './photo-path';

/** How many different photos an owner may add in a day: a photo costs nothing, and room does. */
export const PHOTOS_A_DAY = { person: 200, company: 3_000 } as const;

/** What the renderer takes (1 MB), less what comes with the document: settings, levels of skills. */
const WITH_PHOTO_MAX_BYTES = 1_000_000;

type Db = Pick<Prisma.TransactionClient, 'photo' | 'user'>;

const DATA_URL = /^data:(image\/(?:png|jpeg));base64,([A-Za-z0-9+/=]+)$/;

/** `basics.image` of a document. */
const imageOf = (content: unknown): string | undefined => {
  const basics = isJsonObject(content) ? content.basics : undefined;
  const image = isJsonObject(basics) ? basics.image : undefined;
  return typeof image === 'string' ? image : undefined;
};

/** The same document with another photo. Only for one that has a photo. */
function withImage<T>(content: T, image: string | undefined): T {
  const { basics } = content as { basics: Record<string, unknown> };
  return { ...content, basics: { ...basics, image } };
}

const idOf = (image: string | undefined): string | undefined =>
  image && PHOTO_PATH_PATTERN.test(image)
    ? image.slice(PHOTO_PATH.length)
    : undefined;

/** Whether `storePhoto` would add a photo: call it after `UsersService.lockActive` then. */
export const bringsPhoto = (content: unknown): boolean =>
  DATA_URL.test(imageOf(content) ?? '');

function assertFits(bytesWithPhoto: number): void {
  if (bytesWithPhoto > WITH_PHOTO_MAX_BYTES) {
    throw new PayloadTooLargeException('Too long for a resume with a photo');
  }
}

/** Whose a new photo is: of the company, which keeps it when the account goes, or of an individual. */
async function ownerFor(db: Db, userId: string) {
  const membership = await membershipOf(db, userId);
  return membership
    ? { organizationId: membership.organizationId }
    : { userId };
}

/** The photos an account may use: its own and those of its company, none once the company has stopped it. */
async function usableBy(
  db: Db,
  userId: string,
): Promise<Prisma.PhotoWhereInput> {
  const membership = await membershipOf(db, userId);
  if (!membership) return { userId };
  const { organizationId, stopped } = membership;
  if (stopped) return { id: { in: [] } };
  return { OR: [{ userId }, { organizationId }] };
}

/** Stores a photo given as a `data:` URL, once for each owner, and returns its address. */
async function addPhoto(
  db: Db,
  userId: string,
  dataUrl: string,
): Promise<string> {
  const [, type, base64] = DATA_URL.exec(dataUrl) ?? [];
  if (!type) throw new BadRequestException('Not a PNG or JPEG data URL');
  const data = Buffer.from(base64, 'base64');
  const sha256 = createHash('sha256').update(data).digest('hex');
  const owner = await ownerFor(db, userId);
  const same = { ...owner, sha256 };
  const touch = () =>
    db.photo.updateManyAndReturn({
      where: same,
      data: { usedAt: new Date() },
      select: { id: true },
    });
  const [known] = await touch();
  if (known) return PHOTO_PATH + known.id;
  const today = await db.photo.count({
    where: { ...owner, createdAt: { gt: new Date(Date.now() - DAY_MS) } },
  });
  const most = PHOTOS_A_DAY['userId' in owner ? 'person' : 'company'];
  if (today >= most) {
    throw new HttpException(
      'Too many photos in a day',
      HttpStatus.TOO_MANY_REQUESTS,
    );
  }
  const id = randomUUID();
  const { count } = await db.photo.createMany({
    data: [{ ...same, id, type, data }],
    // Another request may be storing the same one
    skipDuplicates: true,
  });
  return PHOTO_PATH + (count > 0 ? id : (await touch())[0].id);
}

/** The photo itself, for an account that may use it. */
export async function photoFor(db: Db, userId: string, id: string) {
  const photo = await db.photo.findFirst({
    where: { AND: [await usableBy(db, userId), { id }] },
    select: { type: true, data: true },
  });
  if (!photo) throw new NotFoundException(`Photo with ID ${id} not found`);
  return photo;
}

/**
 * The document as it is to be stored: a photo inside of it (an imported file, a
 * tab opened before photos were uploaded apart) is kept apart and named by its
 * address. Refuses a document with a photo of somebody else, or one deleted meanwhile
 * (400), and one that would be too large with its photo inside, as the renderer
 * gets it (413). Call after `lockCompany` and before every write of a document that came from a client. In a
 * transaction it also keeps `deleteUnusedPhotos` from the photo until its end.
 */
export async function storePhoto<T>(
  db: Db,
  userId: string,
  content: T,
): Promise<T> {
  const image = imageOf(content);
  if (image && DATA_URL.test(image)) {
    assertFits(Buffer.byteLength(JSON.stringify(content)));
    return withImage(content, await addPhoto(db, userId, image));
  }
  const id = idOf(image);
  if (!id) return content;
  const [photo] = await db.photo.updateManyAndReturn({
    where: { AND: [await usableBy(db, userId), { id }] },
    data: { usedAt: new Date() },
    select: { data: true },
  });
  if (!photo) {
    throw new BadRequestException({
      statusCode: HttpStatus.BAD_REQUEST,
      message: 'The photo is no longer there. Remove it or upload it again.',
      code: 'PHOTO_UNKNOWN',
    });
  }
  assertFits(
    Buffer.byteLength(JSON.stringify(content)) +
      Math.ceil(photo.data.length / 3) * 4,
  );
  return content;
}

/**
 * The document with the photo itself instead of its address, for whoever cannot
 * ask for it: the renderer and files. Only for documents read from the
 * database: whose the photo is was checked when they were saved.
 */
export async function withPhoto<T>(
  db: Pick<Prisma.TransactionClient, 'photo'>,
  content: T,
): Promise<T> {
  const id = idOf(imageOf(content));
  if (!id) return content;
  const photo = await db.photo.findUnique({
    where: { id },
    select: { type: true, data: true },
  });
  return withImage(
    content,
    photo
      ? `data:${photo.type};base64,${Buffer.from(photo.data).toString('base64')}`
      : undefined,
  );
}
