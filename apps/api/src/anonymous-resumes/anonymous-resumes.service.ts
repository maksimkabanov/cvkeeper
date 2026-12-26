import {
  BadRequestException,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { lockCompany, membershipOf } from '../access/membership';
import type { Prisma } from '../generated/client';
import { PrismaService } from '../prisma.service';
import { UsersService } from '../users/users.service';
import { keyOf } from './anonymize';
import type {
  AnonymizeDto,
  AnonymousResumeDto,
  ClientNameDto,
  CompanyBrandDto,
  NamedResumeBrandDto,
} from './anonymous-resumes.dto';
import {
  anonymousResume,
  brandOfNamed,
  COMPANY_OF_RESUME,
  renewResumes,
} from './company-resumes';

/** All are looked for in every text of a resume. */
export const CLIENT_NAMES_MAX = 500;

/** How a company shows its people to clients. Its managers decide it. */
@Injectable()
export class AnonymousResumesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly users: UsersService,
  ) {}

  async brand(userId: string): Promise<CompanyBrandDto> {
    const organizationId = await managedCompany(this.prisma, userId);
    const brand = await this.prisma.organizationBrand.findUnique({
      where: { organizationId },
      select: COMPANY_OF_RESUME.brand.select,
    });
    const {
      logo,
      website = '',
      email = '',
      phone = '',
      onNamedResumes = false,
    } = brand ?? {};
    return { ...(logo && { logo }), website, email, phone, onNamedResumes };
  }

  /** What the preview and the print of a resume that names the person show. */
  async namedBrand(userId: string): Promise<NamedResumeBrandDto> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { organization: { select: COMPANY_OF_RESUME } },
    });
    const brand = brandOfNamed(user?.organization);
    return brand ? { brand } : {};
  }

  async setBrand(
    userId: string,
    { logo, website, email, phone, onNamedResumes }: CompanyBrandDto,
  ): Promise<void> {
    await this.change(userId, async (tx, organizationId) => {
      const brand = {
        logo: logo ?? null,
        website,
        email,
        phone,
        onNamedResumes,
      };
      const before = await tx.organizationBrand.findUnique({
        where: { organizationId },
        select: { onNamedResumes: true },
      });
      const after = await tx.organizationBrand.upsert({
        where: { organizationId },
        create: { organizationId, ...brand },
        update: brand,
        select: { onNamedResumes: true },
      });
      return after.onNamedResumes || before?.onNamedResumes
        ? 'all'
        : 'anonymous';
    });
  }

  async setClientNames(userId: string, names: ClientNameDto[]): Promise<void> {
    await this.change(userId, async (tx, organizationId) => {
      const byKey = new Map(names.map((name) => [keyOf(name.name), name]));
      await tx.clientName.deleteMany({
        where: { organizationId, key: { in: [...byKey.keys()] } },
      });
      await tx.clientName.createMany({
        data: [...byKey]
          .filter(([, { shownAs }]) => shownAs)
          .map(([key, { name, shownAs }]) => ({
            organizationId,
            key,
            name,
            shownAs,
          })),
      });
      const count = await tx.clientName.count({ where: { organizationId } });
      if (count > CLIENT_NAMES_MAX) {
        throw new BadRequestException(
          `A company has at most ${CLIENT_NAMES_MAX} names of clients`,
        );
      }
      return 'anonymous';
    });
  }

  /** What the user checks and prints: exactly what readers of a link get. */
  async anonymize(
    userId: string,
    { data, alias = '', language }: AnonymizeDto,
  ): Promise<AnonymousResumeDto> {
    const id = await managedCompany(this.prisma, userId);
    const company = await this.prisma.organization.findUniqueOrThrow({
      where: { id },
      select: COMPANY_OF_RESUME,
    });
    const resume = anonymousResume(data, company, { alias, language });
    return { ...resume, brand: resume.brand ?? { name: company.name } };
  }

  /** `change` tells which resumes of the company look different after it. */
  private change(
    userId: string,
    change: (
      tx: Prisma.TransactionClient,
      organizationId: string,
    ) => Promise<'all' | 'anonymous'>,
  ): Promise<void> {
    return this.prisma.$transaction(async (tx) => {
      await this.users.lockActive(tx, userId);
      await lockCompany(tx, await managedCompany(tx, userId));
      // Again: the company may have been deleted before the lock
      const organizationId = await managedCompany(tx, userId);
      const which = await change(tx, organizationId);
      await renewResumes(tx, organizationId, which);
    });
  }
}

async function managedCompany(
  db: Pick<Prisma.TransactionClient, 'user'>,
  userId: string,
): Promise<string> {
  const membership = await membershipOf(db, userId);
  if (!membership?.role) {
    throw new ForbiddenException('Only for managers of a company');
  }
  return membership.organizationId;
}
