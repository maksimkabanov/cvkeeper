import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpStatus,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Account } from '@repo/common-auth';
import { lockCompany, membershipOf } from '../access/membership';
import { ProfileAccess } from '../access/profile-access';
import { Entitlements } from '../entitlements/entitlements.service';
import { OfferStatus, Prisma } from '../generated/client';
import {
  afterCursor,
  LIST_ORDER,
  pageArgs,
  PageQueryDto,
  toPage,
} from '../pagination/pagination';
import { RendererClient } from '../prints/renderer-client';
import { PrismaService } from '../prisma.service';
import {
  assertTemplate,
  newCode,
  settingsToJson,
} from '../resume-links/link-parts';
import type { ResumeSettingsDto } from '../resume-settings/resume-settings.dto';
import { storableText } from '../storable-text';
import { UsersService } from '../users/users.service';
import {
  AddOfferPeopleDto,
  CreateOfferDto,
  OFFER_DAYS_MAX,
  OFFER_PEOPLE_MAX,
  OfferDto,
  OfferPageDto,
  OfferSummaryDto,
  UpdateOfferDto,
  UpdateOfferPersonDto,
} from './offers.dto';
import { WHO_ANSWERS, whoAnswers } from './who-answers';

const DAY_MS = 24 * 60 * 60 * 1000;
const DAYS_BY_DEFAULT = 30;

/**
 * What the copies of resumes in all offers of a company may take in the
 * database, which its number of offers alone would not keep small.
 */
export const OFFER_RESUMES_MAX_BYTES = 100 * 1024 * 1024;

const SUMMARY = {
  id: true,
  code: true,
  title: true,
  clientName: true,
  status: true,
  expiresAt: true,
  createdAt: true,
  updatedAt: true,
  ...WHO_ANSWERS,
  _count: { select: { people: true } },
} satisfies Prisma.OfferSelect;

type ShownSummary = Prisma.OfferGetPayload<{ select: typeof SUMMARY }>;

const inDays = (days: number) => new Date(Date.now() + days * DAY_MS);

const notFound = () => new NotFoundException('There is no such offer');

/** The offers of a company. Only its managers come here; clients do not. */
@Injectable()
export class OffersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly users: UsersService,
    private readonly access: ProfileAccess,
    private readonly entitlements: Entitlements,
    private readonly renderer: RendererClient,
  ) {}

  async findPage(userId: string, query: PageQueryDto): Promise<OfferPageDto> {
    const organizationId = await managedBy(this.prisma, userId);
    const { limit, take, after } = pageArgs(query);
    const { items, nextCursor } = toPage(
      await this.prisma.offer.findMany({
        where: { organizationId, ...afterCursor(after) },
        orderBy: LIST_ORDER,
        take,
        select: SUMMARY,
      }),
      limit,
    );
    const blocked = await this.users.blockedAmong(items.flatMap(whoAnswers));
    return {
      items: items.map((offer) => toSummary(offer, blocked)),
      nextCursor,
      limit: await this.entitlements.offerLimit(organizationId),
    };
  }

  async findOne(id: string, userId: string): Promise<OfferDto> {
    return this.read(this.prisma, id, await managedBy(this.prisma, userId));
  }

  async create(account: Account, dto: CreateOfferDto): Promise<OfferDto> {
    await assertTemplate(this.renderer, dto.templateId);
    const { expiresAt, settings, ...rest } = dto;
    return this.inCompany(account, async (tx, organizationId) => {
      await this.users.assertMayShare(tx, account);
      await this.entitlements.assertOfferRoom(tx, organizationId);
      const { id } = await tx.offer.create({
        data: {
          ...rest,
          code: newCode(),
          organizationId,
          createdById: account.userId,
          expiresAt: endOf(expiresAt) ?? inDays(DAYS_BY_DEFAULT),
          settings: settingsToJson(settings),
        },
      });
      return this.read(tx, id, organizationId);
    });
  }

  /** Who is stopped from sharing may only close an offer. */
  async update(
    id: string,
    account: Account,
    dto: UpdateOfferDto,
  ): Promise<OfferDto> {
    const { expiresAt, settings, order, status, ...rest } = dto;
    const { templateId } = rest;
    if (templateId !== undefined) {
      await assertTemplate(this.renderer, templateId);
    }
    return this.inOffer(id, account, async (tx, offer) => {
      const onlyCloses =
        status === OfferStatus.CLOSED &&
        Object.entries(dto).every(
          ([field, value]) => field === 'status' || value === undefined,
        );
      if (!onlyCloses) await this.users.assertMayShare(tx, account);
      if (order) await reorder(tx, id, order);
      if (templateId !== undefined || settings !== undefined) {
        await tx.offerPerson.updateMany({
          where: { offerId: id },
          data: { version: { increment: 1 } },
        });
      }
      let end = endOf(expiresAt);
      if (status === OfferStatus.OPEN) {
        await assertHasPeople(tx, id);
        if (offer.expiresAt <= new Date()) end ??= inDays(DAYS_BY_DEFAULT);
      }
      await tx.offer.update({
        where: { id },
        data: {
          ...rest,
          status,
          expiresAt: end,
          ...(settings !== undefined && { settings: settingsToJson(settings) }),
        },
      });
      if (status === OfferStatus.CLOSED) {
        await tx.job.deleteMany({ where: { offerPerson: { offerId: id } } });
      }
    });
  }

  async remove(id: string, account: Account): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const organizationId = await lockManaged(tx, account.userId);
      const { count } = await tx.offer.deleteMany({
        where: { id, organizationId },
      });
      if (count === 0) throw notFound();
    });
  }

  /** Adds people at the end, with a copy of the profile of each. */
  addPeople(
    id: string,
    account: Account,
    { profileDataIds }: AddOfferPeopleDto,
  ): Promise<OfferDto> {
    return this.inOffer(id, account, async (tx, offer) => {
      await this.users.assertMayShare(tx, account);
      const present = await tx.offerPerson.findMany({
        where: { offerId: id },
        select: { profileDataId: true, position: true },
      });
      const added = profileDataIds.filter(
        (added) => !present.some((person) => person.profileDataId === added),
      );
      if (added.length === 0) return;
      if (present.length + added.length > OFFER_PEOPLE_MAX) {
        throw refusal(
          'OFFER_FULL',
          `An offer has at most ${OFFER_PEOPLE_MAX} people`,
        );
      }
      const contents = await this.contentsOf(tx, account.userId, added);
      const last = Math.max(-1, ...present.map(({ position }) => position));
      await tx.offerPerson.createMany({
        data: added.map((profileDataId, index) => {
          const content = contents.get(profileDataId);
          return {
            offerId: id,
            profileDataId,
            position: last + 1 + index,
            role: labelOf(content),
            content: content as Prisma.InputJsonValue,
          };
        }),
      });
      await assertRoomForResumes(tx, offer.organizationId);
    });
  }

  updatePerson(
    id: string,
    personId: string,
    account: Account,
    { renewResume, availableFrom, ...rest }: UpdateOfferPersonDto,
  ): Promise<OfferDto> {
    return this.inOffer(id, account, async (tx, offer) => {
      await this.users.assertMayShare(tx, account);
      const person = await tx.offerPerson.findFirst({
        where: { id: personId, offerId: id },
        select: { profileDataId: true },
      });
      if (!person) throw notFound();
      const { profileDataId } = person;
      const contents =
        renewResume &&
        (await this.contentsOf(tx, account.userId, [profileDataId]));
      const looksDifferent =
        renewResume || rest.alias !== undefined || rest.anonymous !== undefined;
      const { count } = await tx.offerPerson.updateMany({
        where: { id: personId },
        data: {
          ...rest,
          availableFrom: availableFrom && new Date(availableFrom),
          ...(contents && {
            content: contents.get(profileDataId) as Prisma.InputJsonValue,
            contentAt: new Date(),
          }),
          ...(looksDifferent && { version: { increment: 1 } }),
        },
      });
      // The profile was deleted meanwhile
      if (count === 0) throw notFound();
      if (renewResume) await assertRoomForResumes(tx, offer.organizationId);
    });
  }

  removePerson(
    id: string,
    personId: string,
    account: Account,
  ): Promise<OfferDto> {
    return this.inOffer(id, account, async (tx, { status }) => {
      const { count } = await tx.offerPerson.deleteMany({
        where: { id: personId, offerId: id },
      });
      if (count === 0) throw notFound();
      if (status === OfferStatus.OPEN) await assertHasPeople(tx, id);
    });
  }

  /** The saved resumes, of profiles this user may send to clients. */
  private async contentsOf(
    tx: Prisma.TransactionClient,
    userId: string,
    ids: string[],
  ): Promise<Map<string, Prisma.JsonValue>> {
    // Kept from being deleted until the copies are stored
    await tx.$queryRaw`
      SELECT 1 FROM "ProfileData" WHERE "id" = ANY(${ids}::text[])
      ORDER BY "id" FOR KEY SHARE`;
    const profiles = await tx.profileData.findMany({
      where: { ...(await this.access.editable(userId, tx)), id: { in: ids } },
      select: { id: true, content: true },
    });
    if (profiles.length < ids.length) {
      throw new BadRequestException(
        'profileDataIds has a profile that is not of this company',
      );
    }
    return new Map(profiles.map(({ id, content }) => [id, content]));
  }

  private inCompany<T>(
    { userId }: Account,
    change: (
      tx: Prisma.TransactionClient,
      organizationId: string,
    ) => Promise<T>,
  ): Promise<T> {
    return this.prisma.$transaction(async (tx) => {
      await this.users.lockActive(tx, userId);
      return change(tx, await lockManaged(tx, userId));
    });
  }

  /** Changes an offer of the company of the user and returns it. */
  private inOffer(
    id: string,
    account: Account,
    change: (
      tx: Prisma.TransactionClient,
      offer: { organizationId: string; expiresAt: Date; status: OfferStatus },
    ) => Promise<void>,
  ): Promise<OfferDto> {
    return this.inCompany(account, async (tx, organizationId) => {
      // Before its people, as a print for a client locks them (`OpenOffers`)
      await tx.$queryRaw`SELECT 1 FROM "Offer" WHERE "id" = ${id} FOR NO KEY UPDATE`;
      const offer = await tx.offer.findFirst({
        where: { id, organizationId },
        select: { organizationId: true, expiresAt: true, status: true },
      });
      if (!offer) throw notFound();
      await change(tx, offer);
      // Also when only its people changed: the latest change comes first
      await tx.offer.update({
        where: { id },
        data: { updatedAt: new Date() },
      });
      return this.read(tx, id, organizationId);
    });
  }

  private async read(
    db: Prisma.TransactionClient,
    id: string,
    organizationId: string,
  ): Promise<OfferDto> {
    const offer = await db.offer.findFirst({
      where: { id, organizationId },
      select: {
        ...SUMMARY,
        intro: true,
        contactName: true,
        contactEmail: true,
        showRates: true,
        access: true,
        templateId: true,
        settings: true,
        people: {
          orderBy: { position: 'asc' },
          select: {
            id: true,
            profileDataId: true,
            role: true,
            summary: true,
            availableFrom: true,
            allocation: true,
            rate: true,
            anonymous: true,
            alias: true,
            contentAt: true,
          },
        },
      },
    });
    if (!offer) throw notFound();
    // Without the documents, which may be large
    const profiles = await db.$queryRaw<
      { id: string; name: string | null; title: string; changed: boolean }[]
    >`
      SELECT "person"."id", "profile"."title",
        "person"."content" #>> '{basics,name}' AS "name",
        "person"."content" <> "profile"."content" AS "changed"
      FROM "OfferPerson" "person"
      JOIN "ProfileData" "profile" ON "profile"."id" = "person"."profileDataId"
      WHERE "person"."offerId" = ${id}`;
    const blocked = await this.users.blockedAmong(whoAnswers(offer), db);
    const ofPerson = new Map(profiles.map((profile) => [profile.id, profile]));
    const { people, settings } = offer;
    return {
      ...toSummary(offer, blocked),
      intro: offer.intro,
      contactName: offer.contactName,
      contactEmail: offer.contactEmail,
      showRates: offer.showRates,
      access: offer.access,
      templateId: offer.templateId,
      settings: settings as ResumeSettingsDto,
      people: people.map((person) => {
        const profile = ofPerson.get(person.id);
        return {
          ...person,
          availableFrom:
            person.availableFrom?.toISOString().slice(0, 10) ?? null,
          profileDataTitle: profile?.title ?? '',
          name: profile?.name ?? '',
          profileChanged: profile?.changed ?? false,
        };
      }),
    };
  }
}

function toSummary(
  offer: ShownSummary,
  blocked: ReadonlySet<string>,
): OfferSummaryDto {
  const { id, code, title, clientName, status } = offer;
  const { expiresAt, createdAt, updatedAt, _count } = offer;
  return {
    id,
    code,
    title,
    clientName,
    status,
    expiresAt,
    createdAt,
    updatedAt,
    opens: !whoAnswers(offer).some((userId) => blocked.has(userId)),
    peopleCount: _count.people,
  };
}

/** The given end of an offer, unless it has passed or is too far away. */
function endOf(expiresAt: string | undefined): Date | undefined {
  if (expiresAt === undefined) return undefined;
  const end = new Date(expiresAt);
  if (!(end > new Date() && end <= inDays(OFFER_DAYS_MAX))) {
    throw new BadRequestException(
      `expiresAt must be within ${OFFER_DAYS_MAX} days from now`,
    );
  }
  return end;
}

/** What a person does, by the resume; the company may write it anew. */
function labelOf(content: unknown): string {
  const { basics } = (content ?? {}) as { basics?: { label?: unknown } };
  return typeof basics?.label === 'string'
    ? // Without the half of an emoji at the cut
      storableText(basics.label.trim().slice(0, 200))
    : '';
}

async function assertHasPeople(
  tx: Prisma.TransactionClient,
  offerId: string,
): Promise<void> {
  if ((await tx.offerPerson.count({ where: { offerId } })) === 0) {
    throw refusal('OFFER_EMPTY', 'An open offer has at least one person');
  }
}

async function reorder(
  tx: Prisma.TransactionClient,
  offerId: string,
  order: string[],
): Promise<void> {
  const people = await tx.offerPerson.findMany({
    where: { offerId },
    select: { id: true },
  });
  const known = new Set(people.map(({ id }) => id));
  if (order.length !== known.size || !order.every((id) => known.has(id))) {
    // A colleague has added or removed somebody meanwhile
    throw new ConflictException('order must name all people of the offer');
  }
  for (const [position, id] of order.entries()) {
    // Of nobody when the profile was deleted meanwhile
    await tx.offerPerson.updateMany({ where: { id }, data: { position } });
  }
}

/** Call after the copies are stored: the transaction takes them back. */
async function assertRoomForResumes(
  tx: Prisma.TransactionClient,
  organizationId: string,
): Promise<void> {
  const [{ bytes }] = await tx.$queryRaw<{ bytes: number }[]>`
    SELECT COALESCE(SUM(pg_column_size("person"."content")), 0)::float8 AS "bytes"
    FROM "OfferPerson" "person"
    JOIN "Offer" "offer" ON "offer"."id" = "person"."offerId"
    WHERE "offer"."organizationId" = ${organizationId}`;
  if (bytes > OFFER_RESUMES_MAX_BYTES) {
    throw refusal(
      'OFFERS_TOO_LARGE',
      'The resumes in the offers of the company take too much room',
    );
  }
}

const refusal = (code: string, message: string) =>
  new ConflictException({ statusCode: HttpStatus.CONFLICT, message, code });

/** `managedBy`, true until the transaction ends. */
async function lockManaged(
  tx: Prisma.TransactionClient,
  userId: string,
): Promise<string> {
  await lockCompany(tx, await managedBy(tx, userId));
  // The company may have been deleted during the wait
  return managedBy(tx, userId);
}

/** The company the user manages; 403 for anybody else. */
async function managedBy(
  db: Pick<Prisma.TransactionClient, 'user'>,
  userId: string,
): Promise<string> {
  const membership = await membershipOf(db, userId);
  if (!membership?.role) {
    throw new ForbiddenException('Only managers of a company have offers');
  }
  return membership.organizationId;
}
