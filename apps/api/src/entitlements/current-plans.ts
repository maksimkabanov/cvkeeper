import type { Account } from '@repo/common-auth';
import type { Membership } from '../access/membership';
import type { Prisma } from '../generated/client';
import { heldPlans } from './held-plans';
import {
  COMPANY_PLANS,
  CompanyLimits,
  INDIVIDUAL_PLANS,
  PlanLimits,
} from './plans';

type PlanTable = Pick<Prisma.TransactionClient, 'accountPlan'>;

/** Given and taken away by `AccountPlansService` of `src/auth`. */
const plansUnder = (limitsId: string, db: PlanTable) =>
  db.accountPlan.findMany({
    where: { limitsId },
    select: { plan: true, endsAt: true },
  });

export async function individualPlans(
  { limitsId }: Pick<Account, 'limitsId'>,
  db: PlanTable,
) {
  return heldPlans(await plansUnder(limitsId, db), INDIVIDUAL_PLANS);
}

/** By `Organization.limitsId`. */
export async function companyPlans(limitsId: string, db: PlanTable) {
  return heldPlans(await plansUnder(limitsId, db), COMPANY_PLANS);
}

export async function hasCompanyPlan(
  limitsId: string,
  db: PlanTable,
): Promise<boolean> {
  return (await companyPlans(limitsId, db)).plan !== 'FREE';
}

export async function companyLimits(
  limitsId: string,
  db: PlanTable,
): Promise<CompanyLimits> {
  return COMPANY_PLANS[(await companyPlans(limitsId, db)).plan];
}

/** The limits of an account in a company, or of one without. */
export async function limitsIn(
  membership: Membership | undefined,
  account: Account,
  db: PlanTable,
): Promise<PlanLimits> {
  return membership
    ? companyLimits(membership.limitsId, db)
    : INDIVIDUAL_PLANS[(await individualPlans(account, db)).plan];
}
