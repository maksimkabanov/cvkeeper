import { ForbiddenException, Injectable } from '@nestjs/common';
import type { Account, AccountPlansOrder } from '@repo/common-auth';
import { lockCompany, membershipOf } from '../access/membership';
import { companiesOpenTo } from '../companies/companies-enabled';
import type { Prisma } from '../generated/client';
import { PrismaService } from '../prisma.service';
import { heldPlans, HeldPlans } from './held-plans';
import { LimitReachedDto, LimitReachedException } from './limit-reached';
import { nameKey } from './person-name';
import {
  COMPANY_PLANS,
  CompanyLimits,
  FlowLimit,
  FlowMetric,
  INDIVIDUAL_PLANS,
  PlanCode,
  PlanLimits,
  StockMetric,
} from './plans';

type StockTables = Pick<
  Prisma.TransactionClient,
  'profileData' | 'resumeLink' | 'user'
>;

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * A counted use, kept to give it back if what it paid for fails. `limitsId`
 * is the `UsageCounter.userId` it was counted under.
 */
export type Use = { limitsId: string; metric: FlowMetric; periodStart: Date };

/**
 * `UsageCounter.userId` of the counters of the whole service, which no new
 * account can escape. No cuid looks like it.
 */
export const SERVICE_LIMITS_ID = 'service';

/**
 * Makes the uses of one counter wait for each other. `UsersService.lockActive`
 * is not enough: the counter may be shared with the user's deleted accounts.
 */
const lockCounters = (tx: Prisma.TransactionClient, limitsId: string) =>
  tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`limits:${limitsId}`}, 0))`;

/** What tells the plan of an account. */
type PlanTables = Pick<Prisma.TransactionClient, 'accountPlans' | 'user'>;

type CompanyTables = Pick<
  Prisma.TransactionClient,
  'organization' | 'accountPlans' | 'employee'
>;

/**
 * The one place that knows what a user may do. Features ask it instead of
 * reading a plan.
 */
@Injectable()
export class Entitlements {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * The limits of the account's plan now. The end of a plan needs no job: every
   * question looks at the clock. In a transaction pass it as `db`.
   */
  async limitsOf(
    account: Account,
    db: PlanTables = this.prisma,
  ): Promise<PlanLimits> {
    const membership = await membershipOf(db, account.userId);
    return membership
      ? this.companyLimits(membership.limitsId, db)
      : INDIVIDUAL_PLANS[(await this.individualPlans(account, db)).plan];
  }

  /**
   * Under which `UsageCounter.userId` the uses of the account count: all people
   * of a company share its counters.
   */
  private async counterIdOf(
    account: Account,
    db: Pick<Prisma.TransactionClient, 'user'> = this.prisma,
  ): Promise<string> {
    const membership = await membershipOf(db, account.userId);
    return membership?.limitsId ?? account.limitsId;
  }

  /**
   * The plan the account has now, and what it has after that. People of a
   * company have the plan of the company, whatever they had as individuals.
   */
  async plansOf(
    account: Account,
  ): Promise<HeldPlans<PlanCode> & { company: boolean }> {
    const membership = await membershipOf(this.prisma, account.userId);
    const held = membership
      ? await this.companyPlans(membership.limitsId)
      : await this.individualPlans(account);
    return { company: membership !== undefined, ...held };
  }

  private async individualPlans(
    { limitsId }: Pick<Account, 'limitsId'>,
    db: Pick<Prisma.TransactionClient, 'accountPlans'> = this.prisma,
  ) {
    const row = await db.accountPlans.findUnique({ where: { limitsId } });
    return heldPlans(row?.plans, INDIVIDUAL_PLANS);
  }

  /** Whether the account has a plan of a company now, with a company or not. */
  async holdsCompanyPlan({
    limitsId,
  }: Pick<Account, 'limitsId'>): Promise<boolean> {
    return (await this.companyPlans(limitsId)).plan !== 'FREE';
  }

  /** By `Organization.limitsId`. */
  private async companyPlans(
    limitsId: string,
    db: Pick<Prisma.TransactionClient, 'accountPlans'> = this.prisma,
  ) {
    const row = await db.accountPlans.findUnique({ where: { limitsId } });
    return heldPlans(row?.plans, COMPANY_PLANS);
  }

  private async companyLimits(
    limitsId: string,
    db: Pick<Prisma.TransactionClient, 'accountPlans'>,
  ): Promise<CompanyLimits> {
    return COMPANY_PLANS[(await this.companyPlans(limitsId, db)).plan];
  }

  /**
   * Remembers what `auth` says of the plans of an account. Safe to repeat; an
   * order older than the one known changes nothing.
   */
  async setPlans({
    limitsId,
    plans,
    version,
  }: AccountPlansOrder): Promise<void> {
    const { count } = await this.prisma.accountPlans.createMany({
      data: [{ limitsId, plans, version }],
      skipDuplicates: true,
    });
    if (count) return;
    await this.prisma.accountPlans.updateMany({
      where: { limitsId, version: { lt: version } },
      data: { plans, version },
    });
  }

  /** How many of these the account has now. */
  async stockOf(
    { userId }: Pick<Account, 'userId'>,
    metric: StockMetric,
    db: StockTables = this.prisma,
  ): Promise<number> {
    const membership = await membershipOf(db, userId);
    if (membership) {
      const { organizationId } = membership;
      return metric === 'profiles'
        ? db.profileData.count({ where: { organizationId } })
        : db.resumeLink.count({ where: { profileData: { organizationId } } });
    }
    const where = { createdById: userId };
    return metric === 'profiles'
      ? db.profileData.count({ where })
      : db.resumeLink.count({ where });
  }

  /**
   * Refuses (403) one more profile, and any profile of an account that may not
   * manage its company. Call under `UsersService.lockActive`, or parallel
   * requests pass the limit together; people of one company wait for each other
   * here.
   */
  async assertProfileRoom(
    tx: Prisma.TransactionClient,
    account: Account,
  ): Promise<void> {
    await this.lockCompanyOf(tx, account);
    if (!(await this.mayAddProfiles(account, tx))) {
      throw new ForbiddenException('Only managers add profiles of a company');
    }
    const refusal = await this.stockRefusal(tx, account, 'profiles');
    if (refusal) throw refusal;
  }

  /** Of the people of a company only its managers add profiles. */
  async mayAddProfiles(
    { userId }: Pick<Account, 'userId'>,
    db: Pick<Prisma.TransactionClient, 'user'> = this.prisma,
  ): Promise<boolean> {
    const membership = await membershipOf(db, userId);
    return !membership || membership.role !== undefined;
  }

  /** The same for one more link to a resume. */
  async assertLinkRoom(
    tx: Prisma.TransactionClient,
    account: Account,
  ): Promise<void> {
    await this.lockCompanyOf(tx, account);
    const refusal = await this.stockRefusal(tx, account, 'links');
    if (refusal) throw refusal;
  }

  /**
   * Whether the account may keep only so many different names: an individual,
   * once everybody may make a company to move to.
   */
  async limitsNames(
    { userId }: Pick<Account, 'userId'>,
    db: Pick<Prisma.TransactionClient, 'user'> = this.prisma,
  ): Promise<boolean> {
    return (
      companiesOpenTo() === 'everybody' && !(await membershipOf(db, userId))
    );
  }

  /**
   * Makes a change of the profiles and refuses it (403), which undoes the
   * transaction, when it has brought a new name and there are too many now. An
   * account above the limit goes on with the names it has. Every way to write
   * `ProfileData.content` goes through it. Call under `UsersService.lockActive`,
   * or parallel requests pass the limit together.
   */
  async withinNames<T>(
    tx: Prisma.TransactionClient,
    account: Account,
    write: () => Promise<T>,
  ): Promise<T> {
    if (!(await this.limitsNames(account, tx))) return write();
    const before = await this.namesOf(tx, account);
    const result = await write();
    const after = await this.namesOf(tx, account);
    const limit = await this.nameLimit(tx, account);
    if (after.size > limit && [...after].some((name) => !before.has(name))) {
      throw new LimitReachedException('names', limit);
    }
    return result;
  }

  /**
   * Refuses (403) to print a name no profile has when there is no room for one
   * more. While there is, a resume may be printed before it is saved.
   */
  async assertMayPrintName(
    tx: Prisma.TransactionClient,
    account: Account,
    name: unknown,
  ): Promise<void> {
    const key = nameKey(name);
    if (!key || !(await this.limitsNames(account, tx))) return;
    const saved = await this.namesOf(tx, account);
    const limit = await this.nameLimit(tx, account);
    if (saved.size >= limit && !saved.has(key)) {
      throw new LimitReachedException('names', limit);
    }
  }

  private async nameLimit(
    db: Pick<Prisma.TransactionClient, 'accountPlans'>,
    account: Account,
  ): Promise<number> {
    return INDIVIDUAL_PLANS[(await this.individualPlans(account, db)).plan]
      .names;
  }

  /** The different names in the profiles of an individual. */
  private async namesOf(
    tx: Prisma.TransactionClient,
    { userId }: Account,
  ): Promise<ReadonlySet<string>> {
    // In SQL, as the documents with their photos are large
    const rows = await tx.$queryRaw<{ name: string | null }[]>`
      SELECT content #>> '{basics,name}' AS name FROM "ProfileData"
      WHERE "createdById" = ${userId}`;
    return new Set(rows.flatMap(({ name }) => nameKey(name) ?? []));
  }

  /** How many employees a company has and may have. */
  async employeesOf(
    organizationId: string,
    db: CompanyTables = this.prisma,
  ): Promise<{ limit: number; used: number }> {
    return {
      limit: (await this.limitsOfCompany(organizationId, db)).employees,
      used: await db.employee.count({ where: { organizationId } }),
    };
  }

  private async limitsOfCompany(
    id: string,
    db: Pick<CompanyTables, 'organization' | 'accountPlans'>,
  ): Promise<CompanyLimits> {
    const { limitsId } = await db.organization.findUniqueOrThrow({
      where: { id },
      select: { limitsId: true },
    });
    return this.companyLimits(limitsId, db);
  }

  /** The same by an account; undefined for an individual. */
  async employeesOfUser({ userId }: Pick<Account, 'userId'>) {
    const membership = await membershipOf(this.prisma, userId);
    return membership && this.employeesOf(membership.organizationId);
  }

  /** Refuses (403) one more employee of a company. Call under `lockCompany`. */
  async assertEmployeeRoom(
    tx: Prisma.TransactionClient,
    organizationId: string,
  ): Promise<void> {
    const { limit, used } = await this.employeesOf(organizationId, tx);
    if (used >= limit) throw new LimitReachedException('employees', limit);
  }

  /** The same for one more manager besides the owner. */
  async assertManagerRoom(
    tx: Prisma.TransactionClient,
    organizationId: string,
  ): Promise<void> {
    const { managers } = await this.limitsOfCompany(organizationId, tx);
    const used = await tx.organizationManager.count({
      where: { organizationId, role: 'MANAGER' },
    });
    if (used >= managers) throw new LimitReachedException('managers', managers);
  }

  /** How many offers to clients a company may have. */
  async offerLimit(organizationId: string): Promise<number> {
    return (await this.limitsOfCompany(organizationId, this.prisma)).offers;
  }

  /** Refuses (403) one more offer of a company. Call under `lockCompany`. */
  async assertOfferRoom(
    tx: Prisma.TransactionClient,
    organizationId: string,
  ): Promise<void> {
    const { offers } = await this.limitsOfCompany(organizationId, tx);
    const used = await tx.offer.count({ where: { organizationId } });
    if (used >= offers) throw new LimitReachedException('offers', offers);
  }

  private async lockCompanyOf(
    tx: Prisma.TransactionClient,
    { userId }: Account,
  ): Promise<void> {
    const membership = await membershipOf(tx, userId);
    if (membership) await lockCompany(tx, membership.organizationId);
  }

  private async stockRefusal(
    db: StockTables & PlanTables,
    account: Account,
    metric: StockMetric,
  ): Promise<LimitReachedException | undefined> {
    const limit = (await this.limitsOf(account, db))[metric];
    // At a limit that has gone down, as at the end of a plan, one has more
    return (await this.stockOf(account, metric, db)) >= limit
      ? new LimitReachedException(metric, limit)
      : undefined;
  }

  /**
   * The refusal that something using all these metrics would get now, to show
   * before it is tried. Counts nothing and promises nothing: the limits are
   * enforced by `assertProfileRoom` and `spend`.
   */
  async refusalOf(
    account: Account,
    metrics: (keyof PlanLimits)[],
  ): Promise<LimitReachedDto | undefined> {
    for (const metric of metrics) {
      const refusal =
        metric === 'profiles' || metric === 'links'
          ? await this.stockRefusal(this.prisma, account, metric)
          : await this.flowRefusal(account, metric);
      if (refusal) return refusal.getResponse() as LimitReachedDto;
    }
    return undefined;
  }

  private async flowRefusal(
    account: Account,
    metric: FlowMetric,
  ): Promise<LimitReachedException | undefined> {
    const { limit, remaining, availableAt } = await this.allowance(
      account,
      metric,
    );
    return remaining === 0
      ? new LimitReachedException(metric, limit, availableAt)
      : undefined;
  }

  /**
   * Counts one use under the `limitsId` of the account or its company, or refuses it (403) with
   * the time of the next one. The period starts with its first use, not with
   * the calendar. Call after `UsersService.lockActive`.
   */
  async spend(
    tx: Prisma.TransactionClient,
    account: Account,
    metric: FlowMetric,
  ): Promise<Use> {
    const limitsId = await this.counterIdOf(account, tx);
    const flow = (await this.limitsOf(account, tx))[metric];
    const counted = await this.count(tx, limitsId, metric, flow);
    if ('refusedUntil' in counted) {
      throw new LimitReachedException(metric, flow.limit, counted.refusedUntil);
    }
    return { limitsId, metric, periodStart: counted.periodStart };
  }

  /**
   * Counts one use of the whole service, whoever makes it: a cap that new
   * accounts cannot get around. Answers when the next use is allowed instead,
   * as the caller decides how to refuse. Given back only by `giveBackUnpaid`.
   */
  async spendServiceWide(
    tx: Prisma.TransactionClient,
    metric: FlowMetric,
    flow: FlowLimit,
  ): Promise<{ refusedUntil?: Date }> {
    const counted = await this.count(tx, SERVICE_LIMITS_ID, metric, flow);
    return 'refusedUntil' in counted ? counted : {};
  }

  /** One more use of a counter, or the end of its full period. */
  private async count(
    tx: Prisma.TransactionClient,
    limitsId: string,
    metric: FlowMetric,
    { limit, days }: FlowLimit,
  ): Promise<{ periodStart: Date } | { refusedUntil: Date }> {
    await lockCounters(tx, limitsId);
    const key = { userId: limitsId, metric };
    const current = await this.currentPeriod(tx, key, days);

    if (current) {
      const { periodStart, value, end } = current;
      if (value >= limit) return { refusedUntil: end };
      await tx.usageCounter.update({
        where: { userId_metric: key },
        data: { value: { increment: 1 } },
      });
      return { periodStart };
    }

    const period = { periodStart: new Date(), value: 1, days };
    await tx.usageCounter.upsert({
      where: { userId_metric: key },
      create: { ...key, ...period },
      update: period,
    });
    return { periodStart: period.periodStart };
  }

  /** What is left of a limit over time, to show before it is used. */
  async allowance(
    account: Account,
    metric: FlowMetric,
  ): Promise<
    FlowLimit & { remaining: number; renewsAt?: Date; availableAt?: Date }
  > {
    const limitsId = await this.counterIdOf(account);
    const { limit, days } = (await this.limitsOf(account))[metric];
    const current = await this.currentPeriod(
      this.prisma,
      { userId: limitsId, metric },
      days,
    );
    const remaining = Math.max(0, limit - (current?.value ?? 0));
    return {
      limit,
      days,
      remaining,
      ...(current && { renewsAt: current.end }),
      ...(current && remaining === 0 && { availableAt: current.end }),
    };
  }

  /** The counter, if its period still runs and is one of the plan of now. */
  private async currentPeriod(
    db: Pick<Prisma.TransactionClient, 'usageCounter'>,
    key: { userId: string; metric: FlowMetric },
    days: number,
  ) {
    const counter = await db.usageCounter.findUnique({
      where: { userId_metric: key },
    });
    // A period whose uses were all given back never started
    if (!counter || counter.value === 0) return undefined;
    if (counter.days !== null && counter.days !== days) return undefined;
    const end = new Date(counter.periodStart.getTime() + days * DAY_MS);
    return new Date() < end ? { ...counter, end } : undefined;
  }

  /**
   * Forgets every use counted under a `limitsId`, and those of the company when
   * it is the id of one of its people. A job paid for before that
   * gives nothing back when it fails, as its period is gone. Safe to repeat.
   */
  async reset(limitsId: string): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const membership = await membershipOf(tx, limitsId);
      for (const id of new Set([limitsId, membership?.limitsId ?? limitsId])) {
        await lockCounters(tx, id);
        await tx.usageCounter.deleteMany({ where: { userId: id } });
      }
    });
  }

  /** Takes back a use that came to nothing, unless its period is over. */
  async giveBack(
    tx: Prisma.TransactionClient,
    { limitsId, metric, periodStart }: Use,
  ): Promise<void> {
    await tx.usageCounter.updateMany({
      where: { userId: limitsId, metric, periodStart, value: { gt: 0 } },
      data: { value: { decrement: 1 } },
    });
  }

  /**
   * Takes back a use whose job never reached the model, with its attempts, of
   * the user and of the whole service. A job does not keep the period of an
   * attempt, so one that began meanwhile gets it: a day's limit against abuse
   * does not have to be more exact. A use of `SERVICE_LIMITS_ID` is one that no
   * user has paid for.
   */
  async giveBackUnpaid(
    tx: Prisma.TransactionClient,
    use: Use,
    attemptMetric: FlowMetric,
  ): Promise<void> {
    // In the order of `spend`: several counters at once could deadlock
    for (const userId of new Set([use.limitsId, SERVICE_LIMITS_ID])) {
      await lockCounters(tx, userId);
      if (userId === use.limitsId) await this.giveBack(tx, use);
      await tx.usageCounter.updateMany({
        where: { userId, metric: attemptMetric, value: { gt: 0 } },
        data: { value: { decrement: 1 } },
      });
    }
  }
}
