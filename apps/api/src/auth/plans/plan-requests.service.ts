import { Injectable, UnauthorizedException } from '@nestjs/common';

import { pageArgs, toPage } from '../admin/paging';
import { companyMembershipsOf } from '../../companies/company-accounts';
import { PlanCode, PlanRequest, Account } from '../../generated/client';
import { CodeMailService } from '../mail/code-mail.service';
import { PrismaService } from '../../prisma.service';
import { findActiveUser, limitsIdOf } from '../users';
import { PageQueryDto } from '../../pagination/pagination';
import { AccountPlansService } from './account-plans.service';
import {
  AddPlanRequestDto,
  AdminPlanRequestDto,
  PlanOffersDto,
  PlanRequestsPageDto,
} from './plan-requests.dto';
import { wrongPlanKind } from './plan-kind';
import {
  FREE_MONTH_PLAN,
  isCompanyPlan,
  planCodes,
  priceOf,
  rankOf,
} from './plans';

/**
 * Collects who wants a paid plan before any is on sale. A request changes no
 * limit: those are decided by `Entitlements` of the api.
 */
@Injectable()
export class PlanRequestsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly plans: AccountPlansService,
    private readonly mail: CodeMailService,
  ) {}

  /** The plans with their prices, and which of them the user waits for. */
  async offers(userId: string): Promise<PlanOffersDto> {
    const [requests, mayHaveFreeMonth] = await Promise.all([
      this.prisma.planRequest.findMany({
        where: { userId, closedAt: null },
        select: { plan: true, createdAt: true },
      }),
      this.mayHaveFreeMonth(userId),
    ]);
    const requestedAt = new Map(
      requests.map(({ plan, createdAt }) => [plan, createdAt]),
    );
    const offersOf = (ofCompany: boolean) =>
      planCodes(ofCompany).map((plan) => ({
        plan,
        priceCents: priceOf(plan),
        requested: requestedAt.has(plan),
        requestedAt: requestedAt.get(plan) ?? null,
        freeMonth: plan === FREE_MONTH_PLAN && mayHaveFreeMonth,
      }));
    return { plans: offersOf(false), companyPlans: offersOf(true) };
  }

  /**
   * One request per plan: a repeated one keeps the price and date of the first.
   * One closed by a plan opens anew, as of today.
   */
  async add(
    userId: string,
    { plan, source }: AddPlanRequestDto,
  ): Promise<PlanOffersDto> {
    // The access token may outlive an account deleted on another device
    const user = await findActiveUser(this.prisma, userId);
    if (!user) throw new UnauthorizedException('User not found');
    // Anyone of the company may ask, unlike for the plan itself
    let holder: Account | null = user;
    if (isCompanyPlan(plan)) {
      const membership = (
        await companyMembershipsOf(this.prisma, [userId])
      ).get(userId);
      if (!membership) {
        throw wrongPlanKind('COMPANIES_ONLY', 'The account has no company');
      }
      if (!membership.owner) {
        holder = await findActiveUser(this.prisma, membership.ownerId ?? '');
      }
    }
    // As from a page opened before the plan was given
    if (holder && (await this.has(holder, plan))) return this.offers(userId);
    const asked = { source, priceCents: priceOf(plan) };
    // Not an upsert: of two requests at once it fails one on the unique key
    const { count: added } = await this.prisma.planRequest.createMany({
      data: [{ userId, plan, ...asked }],
      skipDuplicates: true,
    });
    const { count: reopened } = await this.prisma.planRequest.updateMany({
      where: { userId, plan, closedAt: { not: null } },
      data: { ...asked, createdAt: new Date(), closedAt: null },
    });
    // Not for a repeated one, which changes nothing
    if (added + reopened > 0) this.mail.sendAdminNotice('planRequest');
    return this.offers(userId);
  }

  /** Not for who has had the plan already: its row stays after the end. */
  private async mayHaveFreeMonth(userId: string): Promise<boolean> {
    const user = await findActiveUser(this.prisma, userId);
    if (!user) return false;
    const had = await this.prisma.accountPlan.count({
      where: { limitsId: limitsIdOf(user), plan: FREE_MONTH_PLAN },
    });
    return had === 0;
  }

  /** Whether the account has this plan or a better one of its kind. */
  private async has(user: Account, plan: PlanCode): Promise<boolean> {
    const limitsId = limitsIdOf(user);
    const held = (await this.plans.plansOf([limitsId])).get(limitsId) ?? [];
    return held.some(
      (other) =>
        isCompanyPlan(other.plan) === isCompanyPlan(plan) &&
        rankOf(other.plan) >= rankOf(plan),
    );
  }

  /** A page of the open requests for the admin, newest first, with who asked. */
  async page(query: PageQueryDto): Promise<PlanRequestsPageDto> {
    const { limit, take, after, orderBy } = pageArgs(query);
    const [rows, totals] = await Promise.all([
      this.prisma.planRequest.findMany({
        where: { AND: [{ closedAt: null }, after] },
        orderBy,
        take,
      }),
      Promise.all(
        [...planCodes(false), ...planCodes(true)].map(async (plan) => ({
          plan,
          count: await this.prisma.planRequest.count({
            where: { plan, closedAt: null },
          }),
        })),
      ),
    ]);
    const { items, nextCursor } = toPage(rows, limit);
    return { items: await this.withAskers(items), nextCursor, totals };
  }

  /** Adds who asked, the plans they have now and who would get a new one. */
  private async withAskers(
    requests: PlanRequest[],
  ): Promise<AdminPlanRequestDto[]> {
    const userIds = requests.map(({ userId }) => userId);
    const [users, companies] = await Promise.all([
      this.prisma.account.findMany({ where: { id: { in: userIds } } }),
      companyMembershipsOf(this.prisma, [...new Set(userIds)]),
    ]);
    const userOf = new Map(users.map((user) => [user.id, user]));
    const owners = await this.prisma.account.findMany({
      where: {
        id: { in: [...companies.values()].flatMap((one) => one.ownerId ?? []) },
        deletedAt: null,
      },
    });
    const ownerOf = new Map(owners.map((owner) => [owner.id, owner]));
    /** Whose plans count for the user: those of a company are its owner's. */
    const holderOf = (user: Account) => {
      const membership = companies.get(user.id);
      return membership ? ownerOf.get(membership.ownerId ?? '') : user;
    };
    const plans = await this.plans.plansOf(
      users.flatMap((user) => {
        const holder = holderOf(user);
        return holder ? [limitsIdOf(holder)] : [];
      }),
    );
    return requests.map(
      ({ id, userId, plan, priceCents, source, createdAt }) => {
        const user = userOf.get(userId);
        const holder = user && holderOf(user);
        const membership = companies.get(userId);
        const held = (holder && plans.get(limitsIdOf(holder))) ?? [];
        return {
          id,
          plan,
          priceCents,
          source,
          createdAt,
          name: user?.name ?? '',
          email: user?.email ?? '',
          // Those of the other kind count for nothing now
          plans: held.filter(
            ({ plan }) => isCompanyPlan(plan) === Boolean(membership),
          ),
          holder: holder
            ? {
                id: holder.id,
                email: holder.email ?? '',
                company: membership?.company ?? null,
              }
            : null,
        };
      },
    );
  }
}
