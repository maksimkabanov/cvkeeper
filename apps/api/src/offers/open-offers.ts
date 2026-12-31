import {
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { membershipOf } from '../access/membership';
import {
  anonymousResume,
  brandOfNamed,
  COMPANY_OF_RESUME,
} from '../anonymous-resumes/company-resumes';
import { LinkAccess, OfferStatus, Prisma } from '../generated/client';
import type { RenderRequest } from '../prints/renderer-client';
import { withPhoto } from '../photos/stored-photos';
import { PrismaService } from '../prisma.service';
import { CODE } from '../resume-links/link-parts';
import { LinkChanged, type OpenResume } from '../resume-links/open-resume';
import { SharedPages } from '../resume-links/shared-pages';
import type { ResumeSettingsDto } from '../resume-settings/resume-settings.dto';
import { UsersService } from '../users/users.service';
import type { SharedOfferDto, SharedOfferPersonDto } from './shared-offers.dto';
import { WHO_ANSWERS, whoAnswers } from './who-answers';

const ENTRY = {
  id: true,
  organizationId: true,
  status: true,
  access: true,
  expiresAt: true,
  updatedAt: true,
  title: true,
  ...WHO_ANSWERS,
  people: {
    select: { id: true, version: true },
    orderBy: { position: 'asc' },
  },
} satisfies Prisma.OfferSelect;

type Entry = Prisma.OfferGetPayload<{ select: typeof ENTRY }>;

/** Read back in SQL by `SharedPrintQueue.cleanUp`. */
const pageOf = ({ id, version }: { id: string; version: number }) =>
  `${id} ${version}`;

const isOver = ({ status, expiresAt }: Pick<Entry, 'status' | 'expiresAt'>) =>
  status === OfferStatus.CLOSED ||
  (status === OfferStatus.OPEN && expiresAt <= new Date());

const notFound = () => new NotFoundException('There is no such offer');

/** Offers as clients may see them: every way to show one asks here, on every request. */
@Injectable()
export class OpenOffers {
  constructor(
    private readonly prisma: PrismaService,
    private readonly users: UsersService,
    private readonly kept: SharedPages,
  ) {}

  /** What the page of the offer says, without the resumes. */
  async offer(
    code: string,
    readerId: string | undefined,
  ): Promise<SharedOfferDto> {
    for (;;) {
      const entry = await this.open(code, readerId);
      const offer = await this.prisma.offer.findUnique({
        where: { id: entry.id },
        select: {
          title: true,
          intro: true,
          contactName: true,
          contactEmail: true,
          expiresAt: true,
          status: true,
          updatedAt: true,
          organization: {
            select: {
              name: true,
              brand: { select: { logo: true, website: true } },
            },
          },
        },
      });
      const people = await this.cards(entry);
      // Changed between the reads: what is told must be of one version
      if (!people || offer?.updatedAt.getTime() !== entry.updatedAt.getTime()) {
        continue;
      }
      const { title, intro, contactName, contactEmail, expiresAt } = offer;
      const { name, brand } = offer.organization;
      return {
        draft: offer.status === OfferStatus.DRAFT,
        title,
        intro,
        contactName,
        contactEmail,
        expiresAt,
        company: {
          name,
          ...(brand?.logo && { logo: brand.logo }),
          ...(brand?.website && { website: brand.website }),
        },
        people,
      };
    }
  }

  /** The resume of one person of the offer. */
  async resume(
    code: string,
    personId: string,
    readerId: string | undefined,
  ): Promise<OpenResume> {
    const { resumes } = await this.resumes(code, readerId);
    const resume = resumes.find(({ id }) => id === personId);
    if (!resume) throw notFound();
    return resume;
  }

  /** The resumes of all its people, in their order. */
  async resumes(
    code: string,
    readerId: string | undefined,
  ): Promise<{ title: string; resumes: OpenResume[] }> {
    const { title, people, organization } = await this.open(code, readerId);
    const [owner] = organization.managers;
    if (!owner) throw notFound();
    return {
      title,
      resumes: people.map((person) => ({
        id: person.id,
        // Not its maker, who may leave the company
        ownerId: owner.userId,
        page: pageOf(person),
        of: { offerPersonId: person.id },
        lock: (tx) => this.lock(tx, person),
        request: () => this.request(person),
      })),
    };
  }

  /**
   * The offer, when this reader may see it now. A draft is there for managers of
   * the company, so that they see what the client will. One that is closed,
   * over, blocked or empty looks as if it never was.
   */
  private async open(
    code: string,
    readerId: string | undefined,
  ): Promise<Entry> {
    const offer = CODE.test(code)
      ? await this.prisma.offer.findUnique({ where: { code }, select: ENTRY })
      : null;
    if (!offer || isOver(offer) || offer.people.length === 0) throw notFound();
    if ((await this.users.blockedAmong(whoAnswers(offer))).size > 0) {
      throw notFound();
    }
    if (offer.status === OfferStatus.DRAFT) {
      const reader = readerId && (await membershipOf(this.prisma, readerId));
      if (!reader || !reader.role) throw notFound();
      if (reader.organizationId !== offer.organizationId) throw notFound();
    } else if (offer.access !== LinkAccess.ANYONE && readerId === undefined) {
      throw new UnauthorizedException('Sign in to see this offer');
    }
    return offer;
  }

  private async lock(
    tx: Prisma.TransactionClient,
    { id, version }: { id: string; version: number },
  ): Promise<void> {
    // The offer first, the order in which it is closed and deleted. FOR SHARE, so
    // that nobody closes it before the print is stored
    await tx.$queryRaw`
      SELECT 1 FROM "Offer"
      WHERE "id" = (SELECT "offerId" FROM "OfferPerson" WHERE "id" = ${id})
      FOR SHARE`;
    await tx.$queryRaw`SELECT 1 FROM "OfferPerson" WHERE "id" = ${id} FOR KEY SHARE`;
    const person = await tx.offerPerson.findUnique({
      where: { id, version },
      select: { offer: { select: { status: true, expiresAt: true } } },
    });
    if (!person || isOver(person.offer)) throw new LinkChanged();
  }

  private async request({
    id,
    version,
  }: {
    id: string;
    version: number;
  }): Promise<RenderRequest> {
    // In one snapshot, as Prisma reads each table with a statement of its own
    const [person] = await this.prisma.$transaction(
      [
        this.prisma.offerPerson.findUnique({
          where: { id, version },
          select: {
            content: true,
            anonymous: true,
            alias: true,
            offer: {
              select: {
                templateId: true,
                settings: true,
                organization: { select: COMPANY_OF_RESUME },
              },
            },
          },
        }),
      ],
      { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead },
    );
    if (!person) throw new LinkChanged();
    const { templateId, settings, organization } = person.offer;
    if (!person.anonymous) {
      const brand = brandOfNamed(organization);
      const data = await withPhoto(this.prisma, person.content as object);
      return { templateId, settings, data, ...(brand && { brand }) };
    }
    const { language } = settings as ResumeSettingsDto;
    const { alias } = person;
    const { data, brand } = anonymousResume(person.content, organization, {
      alias,
      language,
    });
    return { templateId, settings, data, ...(brand && { brand }) };
  }

  /**
   * What the page says of each person. Kept in memory, as it takes the whole
   * documents to find what to cut from the texts. Undefined when somebody was
   * changed since `entry` was read.
   */
  private async cards(
    entry: Entry,
  ): Promise<SharedOfferPersonDto[] | undefined> {
    const key = [
      'offer',
      entry.id,
      entry.updatedAt.getTime(),
      ...entry.people.map(pageOf),
    ].join(' ');
    const known = this.kept.find(key);
    if (known) return JSON.parse(known) as SharedOfferPersonDto[];
    const [offer] = await this.prisma.$transaction(
      [
        this.prisma.offer.findUnique({
          where: { id: entry.id, updatedAt: entry.updatedAt },
          select: {
            showRates: true,
            settings: true,
            organization: { select: COMPANY_OF_RESUME },
            people: { orderBy: { position: 'asc' } },
          },
        }),
      ],
      { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead },
    );
    const now = offer?.people.map(pageOf).join(' ');
    if (!offer || now !== entry.people.map(pageOf).join(' ')) return undefined;
    const { language } = offer.settings as ResumeSettingsDto;
    const cards = offer.people.map((person): SharedOfferPersonDto => {
      const { id, role, summary, availableFrom, allocation, rate } = person;
      const content = person.content as { basics?: { name?: string } };
      const said = { name: content.basics?.name ?? '', role, summary };
      if (person.anonymous) {
        // As texts of the resume, so that they are cut in the same way
        const { data } = anonymousResume(
          {
            ...content,
            basics: { ...content.basics, label: role, summary },
          },
          offer.organization,
          { alias: person.alias, language },
        );
        const basics = data.basics as Record<string, string>;
        said.name = basics.name;
        said.role = basics.label;
        said.summary = basics.summary;
      }
      return {
        id,
        ...said,
        ...(availableFrom && {
          availableFrom: availableFrom.toISOString().slice(0, 10),
        }),
        ...(allocation !== null && { allocation }),
        ...(offer.showRates && rate && { rate }),
      };
    });
    this.kept.keep(key, JSON.stringify(cards));
    return cards;
  }
}
