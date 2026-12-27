import { Injectable, UnauthorizedException } from '@nestjs/common';

import { AdminPageQueryDto } from '../admin/admin.dto';
import { pageArgs, toPage } from '../admin/paging';
import { CompanyMembershipsService } from '../company/company-memberships.service';
import { PlanCode, PlanRequest, Account } from '../../generated/client';
import { PrismaService } from '../../prisma.service';
import { findActiveUser, limitsIdOf } from '../users';
import { AccountPlansService } from './account-plans.service';
import {
  AddPlanRequestDto,
  AdminPlanRequestDto,
  PlanOffersDto,
  PlanRequestsPageDto,
} from './plan-requests.dto';
import { wrongPlanKind } from './plan-kind';
import { isCompanyPlan, planCodes, priceOf, rankOf } from './plans';

/**
 * Collects who wants a paid plan before any is on sale. A request changes no
 * limit: those are decided by `Entitlements` of the api.
 */
@Injectable()
export class PlanRequestsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly memberships: CompanyMembershipsService,
    private readonly plans: AccountPlansService,
  ) {}

  /** The plans with their prices, and which of them the user waits for. */
  async offers(userId: string): Promise<PlanOffersDto> {
    const requests = await this.prisma.planRequest.findMany({
      where: { userId, closedAt: null },
      select: { plan: true, createdAt: true },
    });
    const requestedAt = new Map(
      requests.map(({ plan, createdAt }) => [plan, createdAt]),
    );
    const offersOf = (ofCompany: boolean) =>
      planCodes(ofCompany).map((plan) => ({
        plan,
        priceCents: priceOf(plan),
        requested: requestedAt.has(plan),
        requestedAt: requestedAt.get(plan) ?? null,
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
    let holder: Account | undefined = user;
    if (isCompanyPlan(plan)) {
      const membership = await this.memberships.of(userId);
      if (!membership) {
        throw wrongPlanKind('COMPANIES_ONLY', 'The account has no company');
      }
      if (!membership.owner) {
        holder = (await this.ownersOf([user])).get(user.companyId ?? '');
      }
    }
    // As from a page opened before the plan was given
    if (holder && (await this.has(holder, plan))) return this.offers(userId);
    const asked = { source, priceCents: priceOf(plan) };
    // Not an upsert: of two requests at once it fails one on the unique key
    await this.prisma.planRequest.createMany({
      data: [{ userId, plan, ...asked }],
      skipDuplicates: true,
    });
    await this.prisma.planRequest.updateMany({
      where: { userId, plan, closedAt: { not: null } },
      data: { ...asked, createdAt: new Date(), closedAt: null },
    });
    return this.offers(userId);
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
  async page(query: AdminPageQueryDto): Promise<PlanRequestsPageDto> {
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
      this.memberships.ofMany([...new Set(userIds)]),
    ]);
    const userOf = new Map(users.map((user) => [user.id, user]));
    const ownerOf = await this.ownersOf(users);
    /** Whose plans count for the user: those of a company are its owner's. */
    const holderOf = (user: Account) =>
      companies?.get(user.id)?.owner === false
        ? ownerOf.get(user.companyId ?? '')
        : user;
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
        const membership = companies?.get(userId);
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
          plans: companies
            ? held.filter(
                ({ plan }) => isCompanyPlan(plan) === Boolean(membership),
              )
            : held,
          // Without the api it is not known which plans fit the account
          holder:
            companies && holder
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

  /** The owners of the companies that made these accounts, by the company. */
  private async ownersOf(users: Account[]): Promise<Map<string, Account>> {
    const companies = await this.prisma.company.findMany({
      where: {
        id: { in: users.flatMap(({ companyId }) => companyId ?? []) },
      },
    });
    const owners = await this.prisma.account.findMany({
      where: {
        id: { in: companies.map(({ ownerId }) => ownerId) },
        deletedAt: null,
      },
    });
    const byId = new Map(owners.map((owner) => [owner.id, owner]));
    return new Map(
      companies.flatMap(({ id, ownerId }) => {
        const owner = byId.get(ownerId);
        return owner ? [[id, owner] as const] : [];
      }),
    );
  }
}
