import { randomBytes } from 'node:crypto';
import {
  ConflictException,
  GoneException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';

import { AdminPageQueryDto } from '../admin/admin.dto';
import { pageArgs, toPage } from '../admin/paging';
import { PlanInvitation, Prisma } from '../../generated/client';
import { CompanyMembershipsService } from '../company/company-memberships.service';
import { PrismaService } from '../../prisma.service';
import { findActiveUser, limitsIdOf, lockActiveUser } from '../users';
import { AccountPlanDto } from './account-plans.dto';
import { AccountPlansService } from './account-plans.service';
import { addDuration } from './duration';
import { assertPlanFits, wrongPlanKind } from './plan-kind';
import { isCompanyPlan } from './plans';
import {
  AddPlanInvitationDto,
  AdminPlanInvitationDto,
  InvitationRefusedDto,
  PlanInvitationDto,
  PlanInvitationsPageDto,
} from './plan-invitations.dto';

/** Links that give a plan for a time to whoever accepts them. */
@Injectable()
export class PlanInvitationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly plans: AccountPlansService,
    private readonly memberships: CompanyMembershipsService,
  ) {}

  async add(dto: AddPlanInvitationDto): Promise<AdminPlanInvitationDto> {
    const { plan, duration, maxUses, openFor } = dto;
    // Nobody could accept it
    if (isCompanyPlan(plan) && !(await this.memberships.areOpen())) {
      throw wrongPlanKind('COMPANIES_ONLY', 'Companies are off');
    }
    return forAdmin(
      await this.prisma.planInvitation.create({
        data: {
          code: randomBytes(16).toString('base64url'),
          plan,
          durationCount: duration.count,
          durationUnit: duration.unit,
          maxUses,
          expiresAt: addDuration(new Date(), openFor),
        },
      }),
    );
  }

  /** A page of all invitations, newest first. */
  async page(query: AdminPageQueryDto): Promise<PlanInvitationsPageDto> {
    const { limit, take, after, orderBy } = pageArgs(query);
    const { items, nextCursor } = toPage(
      await this.prisma.planInvitation.findMany({
        where: after,
        orderBy,
        take,
      }),
      limit,
    );
    return { items: items.map(forAdmin), nextCursor };
  }

  /** Nobody accepts it any more; the plans it gave stay. Safe to repeat. */
  async revoke(id: string): Promise<void> {
    if (!(await this.prisma.planInvitation.findUnique({ where: { id } }))) {
      throw new NotFoundException();
    }
    await this.prisma.planInvitation.updateMany({
      where: { id, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  /** What the link offers, to anyone who has it. */
  async find(code: string): Promise<PlanInvitationDto> {
    const invitation = await this.prisma.planInvitation.findUnique({
      where: { code },
    });
    if (!invitation) throw new NotFoundException();
    const { plan, expiresAt } = invitation;
    return {
      plan,
      duration: durationOf(invitation),
      expiresAt,
      open: isOpen(invitation),
    };
  }

  /**
   * Gives the user, or the company they own or will make, the plan. Answers with the plans of
   * this kind they have now.
   */
  async accept(userId: string, code: string): Promise<AccountPlanDto[]> {
    const person = await findActiveUser(this.prisma, userId);
    if (!person) throw new UnauthorizedException('User not found');
    // Also before asking the api, so that its silence hides no better reason
    const offered = await this.acceptable(
      this.prisma,
      code,
      limitsIdOf(person),
    );
    // Before the transaction, as it asks another service. Who makes a company
    // meanwhile gets a plan of a person, which does it no harm
    const membership = await this.memberships.of(userId);
    // An individual may make the company afterwards: the plan waits for it
    const beforeCompany =
      !membership &&
      isCompanyPlan(offered.plan) &&
      (await this.memberships.areOpen());
    const { limitsId, ofCompany } = await this.prisma.$transaction(
      async (tx) => {
        // The access token may outlive an account deleted on another device
        const user = await lockActiveUser(tx, userId);
        if (!user) throw new UnauthorizedException('User not found');
        const limitsId = limitsIdOf(user);

        const invitation = await this.acceptable(tx, code, limitsId);
        const { id, plan, maxUses } = invitation;
        const use = { invitationId: id, limitsId };
        if (!beforeCompany) assertPlanFits(plan, membership);
        // Whatever is thrown from here on takes the plan back
        if (
          !(await this.plans.extend(tx, limitsId, plan, durationOf(invitation)))
        ) {
          throw refused('NOTHING_TO_ADD', 'The account has it without an end');
        }
        const { count: added } = await tx.planInvitationUse.createMany({
          data: [use],
          skipDuplicates: true,
        });
        if (!added) throw usedBefore();
        // Last, as everyone who accepts waits for this row: whoever comes after
        // the maximum, or after the admin stopped the link, changes nothing
        const { count: taken } = await tx.planInvitation.updateMany({
          where: {
            id,
            revokedAt: null,
            expiresAt: { gt: new Date() },
            uses: { lt: maxUses },
          },
          data: { uses: { increment: 1 } },
        });
        if (!taken) throw closed();
        return { limitsId, ofCompany: isCompanyPlan(plan) };
      },
    );
    await this.plans.tell(limitsId);
    const plans = (await this.plans.plansOf([limitsId])).get(limitsId) ?? [];
    return plans.filter(({ plan }) => isCompanyPlan(plan) === ofCompany);
  }

  /** The invitation, if this person may still accept it. */
  private async acceptable(
    db: Pick<Prisma.TransactionClient, 'planInvitation' | 'planInvitationUse'>,
    code: string,
    limitsId: string,
  ): Promise<PlanInvitation> {
    const invitation = await db.planInvitation.findUnique({ where: { code } });
    if (!invitation) throw new NotFoundException();
    const use = { invitationId: invitation.id, limitsId };
    // First: who took the last place must not read that the link is closed
    if (await db.planInvitationUse.count({ where: use })) throw usedBefore();
    if (!isOpen(invitation)) throw closed();
    return invitation;
  }
}

const isOpen = ({ revokedAt, expiresAt, uses, maxUses }: PlanInvitation) =>
  !revokedAt && expiresAt > new Date() && uses < maxUses;

const durationOf = ({ durationCount, durationUnit }: PlanInvitation) => ({
  count: durationCount,
  unit: durationUnit,
});

function forAdmin(invitation: PlanInvitation): AdminPlanInvitationDto {
  const { id, code, plan, maxUses, uses, expiresAt, revokedAt, createdAt } =
    invitation;
  return {
    id,
    code,
    plan,
    duration: durationOf(invitation),
    maxUses,
    uses,
    expiresAt,
    revokedAt,
    createdAt,
  };
}

const closed = () => new GoneException('The invitation is closed');
const usedBefore = () => refused('INVITATION_USED', 'Accepted before');

function refused(code: InvitationRefusedDto['code'], message: string) {
  const body: InvitationRefusedDto = { statusCode: 409, message, code };
  return new ConflictException(body);
}
