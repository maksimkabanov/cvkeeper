import type { Prisma } from '../generated/client';
import { ResumeLanguage } from '../resume-settings/resume-settings.dto';
import { anonymize } from './anonymize';
import type { ResumeBrandDto } from './anonymous-resumes.dto';

/** What of a company its resumes need. */
export const COMPANY_OF_RESUME = {
  name: true,
  brand: {
    select: {
      logo: true,
      website: true,
      email: true,
      phone: true,
      onNamedResumes: true,
    },
  },
  clientNames: {
    select: { name: true, shownAs: true },
    orderBy: { key: 'asc' },
  },
} satisfies Prisma.OrganizationSelect;

type CompanyOfResume = Prisma.OrganizationGetPayload<{
  select: typeof COMPANY_OF_RESUME;
}>;

/**
 * The resume as a client may see it, under the name of the company. Without a
 * company it is still anonymous.
 */
export function anonymousResume(
  data: unknown,
  company: CompanyOfResume | null | undefined,
  options: { alias: string; language?: ResumeLanguage },
) {
  const { brand, name = '', clientNames = [] } = company ?? {};
  return {
    ...anonymize(data, { ...options, clientNames, companyName: name }),
    brand: company && brandOf(name, brand),
  };
}

/** What stands above a resume that names the person, when the company wants it there. */
export const brandOfNamed = (
  company: CompanyOfResume | null | undefined,
): ResumeBrandDto | undefined =>
  company?.brand?.onNamedResumes
    ? brandOf(company.name, company.brand)
    : undefined;

/** The parts the company has filled in. */
function brandOf(
  name: string,
  brand: CompanyOfResume['brand'] | undefined,
): ResumeBrandDto {
  const { logo, website, email, phone } = brand ?? {};
  return {
    name,
    ...(logo && { logo }),
    ...(website && { website }),
    ...(email && { email }),
    ...(phone && { phone }),
  };
}

/**
 * Call in the transaction that changes what resumes of a company show besides
 * the profile: pages and PDFs are kept by the version of their link or of the
 * person in an offer. `which` are those the change can be seen on.
 */
export async function renewResumes(
  tx: Prisma.TransactionClient,
  organizationId: string,
  which: 'all' | 'anonymous',
): Promise<void> {
  const chosen = which === 'anonymous' ? { anonymous: true } : {};
  await tx.resumeLink.updateMany({
    where: { ...chosen, profileData: { organizationId } },
    data: { updatedAt: new Date() },
  });
  await tx.offerPerson.updateMany({
    where: { ...chosen, offer: { organizationId } },
    data: { version: { increment: 1 } },
  });
}
