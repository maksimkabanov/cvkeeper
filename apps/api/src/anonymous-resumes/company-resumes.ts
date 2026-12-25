import type { Prisma } from '../generated/client';
import { ResumeLanguage } from '../resume-settings/resume-settings.dto';
import { anonymize } from './anonymize';
import type { ResumeBrandDto } from './anonymous-resumes.dto';

/** What of a company an anonymous resume needs. */
export const COMPANY_OF_RESUME = {
  name: true,
  brand: { select: { logo: true, website: true, email: true, phone: true } },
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

/** The parts the company has filled in. */
const brandOf = (
  name: string,
  brand: CompanyOfResume['brand'] | undefined,
): ResumeBrandDto => ({
  name,
  ...Object.fromEntries(Object.entries(brand ?? {}).filter(([, part]) => part)),
});

/**
 * Call in the transaction that changes what anonymous resumes of a company show
 * besides the profile: pages and PDFs are kept by the version of their link or
 * of the person in an offer.
 */
export async function renewAnonymousResumes(
  tx: Prisma.TransactionClient,
  organizationId: string,
): Promise<void> {
  await tx.resumeLink.updateMany({
    where: { anonymous: true, profileData: { organizationId } },
    // Sets `updatedAt`
    data: { anonymous: true },
  });
  await tx.offerPerson.updateMany({
    where: { anonymous: true, offer: { organizationId } },
    data: { version: { increment: 1 } },
  });
}
