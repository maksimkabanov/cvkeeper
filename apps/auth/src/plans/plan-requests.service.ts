import { Injectable, UnauthorizedException } from '@nestjs/common';

import { AdminPageQueryDto } from '../admin/admin.dto';
import { pageArgs, toPage } from '../admin/paging';
import { CompanyMembershipsService } from '../company/company-memberships.service';
import { PrismaService } from '../prisma.service';
import { findActiveUser } from '../users';
import {
  AddPlanRequestDto,
  PlanOffersDto,
  PlanRequestsPageDto,
} from './plan-requests.dto';
import { wrongPlanKind } from './plan-kind';
import { isCompanyPlan, planCodes, priceOf } from './plans';

/**
 * Collects who wants a paid plan before any is on sale. A request changes no
 * limit: those are decided by `Entitlements` of the api.
 */
@Injectable()
export class PlanRequestsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly memberships: CompanyMembershipsService,
  ) {}

  /** The plans with their prices, and which of them the user asked for. */
  async offers(userId: string): Promise<PlanOffersDto> {
    const requests = await this.prisma.planRequest.findMany({
      where: { userId },
      select: { plan: true },
    });
    const requested = new Set(requests.map(({ plan }) => plan));
    const offersOf = (ofCompany: boolean) =>
      planCodes(ofCompany).map((plan) => ({
        plan,
        priceCents: priceOf(plan),
        requested: requested.has(plan),
      }));
    return { plans: offersOf(false), companyPlans: offersOf(true) };
  }

  /** One request per plan: a repeated one keeps the price and date of the first. */
  async add(
    userId: string,
    { plan, source }: AddPlanRequestDto,
  ): Promise<PlanOffersDto> {
    // The access token may outlive an account deleted on another device
    if (!(await findActiveUser(this.prisma, userId))) {
      throw new UnauthorizedException('User not found');
    }
    // Anyone of the company may ask, unlike for the plan itself
    if (isCompanyPlan(plan) && !(await this.memberships.of(userId))) {
      throw wrongPlanKind('COMPANIES_ONLY', 'The account has no company');
    }
    // Not an upsert: of two requests at once it fails one on the unique key
    await this.prisma.planRequest.createMany({
      data: [{ userId, plan, source, priceCents: priceOf(plan) }],
      skipDuplicates: true,
    });
    return this.offers(userId);
  }

  /** A page of all requests for the admin, newest first, with who asked. */
  async page(query: AdminPageQueryDto): Promise<PlanRequestsPageDto> {
    const { limit, take, after, orderBy } = pageArgs(query);
    const [rows, totals] = await Promise.all([
      this.prisma.planRequest.findMany({ where: after, orderBy, take }),
      Promise.all(
        [...planCodes(false), ...planCodes(true)].map(async (plan) => ({
          plan,
          count: await this.prisma.planRequest.count({ where: { plan } }),
        })),
      ),
    ]);
    const { items, nextCursor } = toPage(rows, limit);
    const users = await this.prisma.user.findMany({
      where: { id: { in: items.map(({ userId }) => userId) } },
      select: { id: true, name: true, email: true },
    });
    const userOf = new Map(users.map((user) => [user.id, user]));
    return {
      items: items.map(
        ({ id, userId, plan, priceCents, source, createdAt }) => ({
          id,
          plan,
          priceCents,
          source,
          createdAt,
          name: userOf.get(userId)?.name ?? '',
          email: userOf.get(userId)?.email ?? '',
        }),
      ),
      nextCursor,
      totals,
    };
  }
}
