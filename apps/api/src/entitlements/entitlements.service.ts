import { ForbiddenException, Injectable } from '@nestjs/common';
import type { Account } from '@repo/common-auth';
import {
  lockCompany,
  type Membership,
  membershipOf,
} from '../access/membership';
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
  forAllEmployees,
  forEachEmployee,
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
export type Use = {
  limitsId: string;
  metric: FlowMetric;
  periodStart: Date;
  /** The employee whose share it took too, see `countersOf`. */
  shareOfId?: string;
};

/** `UsageCounter.userId` of what the employees of a company use all together, and of what one does. */
const employeesCounter = (limitsId: string) => `employees:${limitsId}`;
const employeeCounter = (employeeId: string) => `employee:${employeeId}`;

/** One of the counters a use counts in, with its limit. */
type Counter = {
  userId: string;
  flow: FlowLimit;
  /** Its period is the one of the counter of the company. */
  withCompany?: true;
};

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

/** Of the people of a company only its managers add profiles. */
const addsProfiles = (membership: Membership | undefined) =>
  !membership || membership.role !== undefined;

type Period = { value: number; periodStart: Date; end: Date };

type Allowance = FlowLimit & {
  remaining: number;
  renewsAt?: Date;
  availableAt?: Date;
};

/** What tells the plan of an account. */
type PlanTables = Pick<Prisma.TransactionClient, 'accountPlan' | 'user'>;

/** The same with what a company lets its employees use. */
type ShareTables = PlanTables & Pick<Prisma.TransactionClient, 'employee'>;

type CompanyTables = Pick<
  Prisma.TransactionClient,
  'organization' | 'accountPlan' | 'employee'
>;

/** Given and taken away by `AccountPlansService` of `src/auth`. */
const plansUnder = (
  limitsId: string,
  db: Pick<Prisma.TransactionClient, 'accountPlan'>,
) =>
  db.accountPlan.findMany({
    where: { limitsId },
    select: { plan: true, endsAt: true },
  });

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
    return this.limitsIn(await membershipOf(db, account.userId), account, db);
  }

  /** `limitsOf` for a caller that has read the membership. */
  private async limitsIn(
    membership: Membership | undefined,
    account: Account,
    db: PlanTables,
  ): Promise<PlanLimits> {
    return membership
      ? this.companyLimits(membership.limitsId, db)
      : INDIVIDUAL_PLANS[(await this.individualPlans(account, db)).plan];
  }

  /**
   * The counters a use of the account counts in, in the order they are locked.
   * All people of a company share its counter, the first one. What its employees
   * use of its AI actions also counts in one of all employees and in one of
   * their own, so that they leave enough to the managers and to each other.
   */
  private async countersOf(
    account: Account,
    metric: FlowMetric,
    db: ShareTables = this.prisma,
  ): Promise<{ counters: Counter[]; shareOfId?: string }> {
    const membership = await membershipOf(db, account.userId);
    const flow = (await this.limitsIn(membership, account, db))[metric];
    const limitsId = membership?.limitsId ?? account.limitsId;
    const counters = [{ userId: limitsId, flow }];
    if (!membership || membership.role) return { counters };
    if (metric !== 'aiActions' && metric !== 'aiAttempts') return { counters };
    const share = await this.employeeShare(account, db);
    return {
      counters: [
        ...counters,
        {
          // Of a period of its own, employees could use two halves in one of the company
          userId: employeesCounter(limitsId),
          flow: forAllEmployees(flow),
          withCompany: true,
        },
        {
          userId: employeeCounter(share?.employeeId ?? ''),
          flow: forEachEmployee(share?.tailorings ?? 0)[metric],
        },
      ],
      shareOfId: share?.employeeId,
    };
  }

  /** What the company lets one of its employees tailor; undefined when nothing. */
  private async employeeShare(
    { userId }: Pick<Account, 'userId'>,
    db: ShareTables,
  ): Promise<{ employeeId: string; tailorings: number } | undefined> {
    const employee = await db.employee.findUnique({
      where: { userId },
      select: {
        id: true,
        organization: { select: { limitsId: true, employeeTailorings: true } },
      },
    });
    if (!employee) return undefined;
    const { limitsId, employeeTailorings: tailorings } = employee.organization;
    // Kept for the time the company has a plan again
    if (tailorings === 0 || !(await this.hasCompanyPlan(limitsId, db))) {
      return undefined;
    }
    return { employeeId: employee.id, tailorings };
  }

  /** Whether the account may tailor at all: an employee, when the company offers it. */
  async mayTailor(
    account: Account,
    db: ShareTables = this.prisma,
  ): Promise<boolean> {
    const membership = await membershipOf(db, account.userId);
    if (!membership || membership.role) return true;
    if (membership.stopped) return false;
    return (await this.employeeShare(account, db)) !== undefined;
  }

  /** How much employees may tailor, and how much each of them has. */
  async employeeTailoringOf(organizationId: string) {
    const { limitsId, employeeTailorings, employees } =
      await this.prisma.organization.findUniqueOrThrow({
        where: { id: organizationId },
        select: {
          limitsId: true,
          employeeTailorings: true,
          employees: { select: { id: true } },
        },
      });
    const { aiActions } = await this.companyLimits(limitsId, this.prisma);
    const together = forAllEmployees(aiActions);
    const metric = 'aiActions';
    const [, ofAll] = await this.periodsOf(
      [
        { userId: limitsId, flow: aiActions },
        {
          userId: employeesCounter(limitsId),
          flow: together,
          withCompany: true,
        },
      ],
      metric,
    );
    const rows = await this.prisma.usageCounter.findMany({
      where: {
        metric,
        userId: { in: employees.map(({ id }) => employeeCounter(id)) },
      },
    });
    const { days } = forEachEmployee(employeeTailorings).aiActions;
    const used = new Map(
      rows
        .filter((row) => endOf(row, days))
        .map(({ userId, value }) => [userId, value]),
    );
    return {
      available: await this.hasCompanyPlan(limitsId, this.prisma),
      perEmployee: employeeTailorings,
      together: {
        ...together,
        used: ofAll?.value ?? 0,
      },
      employees: employees.flatMap(({ id }) => {
        const value = used.get(employeeCounter(id));
        return value ? [{ id, used: value }] : [];
      }),
    };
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
    db: Pick<Prisma.TransactionClient, 'accountPlan'> = this.prisma,
  ) {
    return heldPlans(await plansUnder(limitsId, db), INDIVIDUAL_PLANS);
  }

  /** Whether the account has a plan of a company now, with a company or not. */
  async holdsCompanyPlan({
    limitsId,
  }: Pick<Account, 'limitsId'>): Promise<boolean> {
    return this.hasCompanyPlan(limitsId, this.prisma);
  }

  private async hasCompanyPlan(
    limitsId: string,
    db: Pick<Prisma.TransactionClient, 'accountPlan'>,
  ): Promise<boolean> {
    return (await this.companyPlans(limitsId, db)).plan !== 'FREE';
  }

  /** By `Organization.limitsId`. */
  private async companyPlans(
    limitsId: string,
    db: Pick<Prisma.TransactionClient, 'accountPlan'> = this.prisma,
  ) {
    return heldPlans(await plansUnder(limitsId, db), COMPANY_PLANS);
  }

  private async companyLimits(
    limitsId: string,
    db: Pick<Prisma.TransactionClient, 'accountPlan'>,
  ): Promise<CompanyLimits> {
    return COMPANY_PLANS[(await this.companyPlans(limitsId, db)).plan];
  }

  /** How many of these the account has now. */
  async stockOf(
    { userId }: Pick<Account, 'userId'>,
    metric: StockMetric,
  ): Promise<number> {
    const membership = await membershipOf(this.prisma, userId);
    return this.stockIn(membership, userId, metric, this.prisma);
  }

  /** `stockOf` for a caller that has read the membership. */
  private stockIn(
    membership: Membership | undefined,
    userId: string,
    metric: StockMetric,
    db: StockTables,
  ): Promise<number> {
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
   * Refuses (403) `count` more profiles, all of them, and any profile of an account that may not
   * manage its company. Call under `UsersService.lockActive`, or parallel
   * requests pass the limit together; people of one company wait for each other
   * here. Returns the membership, which holds until the transaction ends.
   */
  async assertProfileRoom(
    tx: Prisma.TransactionClient,
    account: Account,
    count = 1,
  ): Promise<Membership | undefined> {
    const membership = await this.lockCompanyOf(tx, account);
    if (!addsProfiles(membership)) {
      throw new ForbiddenException('Only managers add profiles of a company');
    }
    const refusal = await this.stockRefusal(
      tx,
      membership,
      account,
      'profiles',
      count,
    );
    if (refusal) throw refusal;
    return membership;
  }

  /** Of the people of a company only its managers add profiles. */
  async mayAddProfiles({ userId }: Pick<Account, 'userId'>): Promise<boolean> {
    return addsProfiles(await membershipOf(this.prisma, userId));
  }

  /** The same for one more link to a resume. */
  async assertLinkRoom(
    tx: Prisma.TransactionClient,
    account: Account,
  ): Promise<void> {
    const membership = await this.lockCompanyOf(tx, account);
    const refusal = await this.stockRefusal(tx, membership, account, 'links');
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
    db: Pick<Prisma.TransactionClient, 'accountPlan'>,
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
    db: Pick<CompanyTables, 'organization' | 'accountPlan'>,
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

  /** Refuses (403) more employees than a company may have. Call under `lockCompany`. */
  async assertEmployeeRoom(
    tx: Prisma.TransactionClient,
    organizationId: string,
    added = 1,
  ): Promise<void> {
    const { limit, used } = await this.employeesOf(organizationId, tx);
    if (used + added > limit) {
      throw new LimitReachedException('employees', limit);
    }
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

  /** The membership of the account, true until the transaction ends. */
  private async lockCompanyOf(
    tx: Prisma.TransactionClient,
    { userId }: Account,
  ): Promise<Membership | undefined> {
    const found = await membershipOf(tx, userId);
    if (!found) return undefined;
    await lockCompany(tx, found.organizationId);
    // It may have changed during the wait
    return membershipOf(tx, userId);
  }

  private async stockRefusal(
    db: StockTables & PlanTables,
    membership: Membership | undefined,
    account: Account,
    metric: StockMetric,
    count = 1,
  ): Promise<LimitReachedException | undefined> {
    const limit = (await this.limitsIn(membership, account, db))[metric];
    const stock = await this.stockIn(membership, account.userId, metric, db);
    // At a limit that has gone down, as at the end of a plan, one has more
    return stock + count > limit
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
          ? await this.stockRefusal(
              this.prisma,
              await membershipOf(this.prisma, account.userId),
              account,
              metric,
            )
          : await this.flowRefusal(account, metric);
      if (refusal) return refusal.getResponse() as LimitReachedDto;
    }
    return undefined;
  }

  private async flowRefusal(
    account: Account,
    metric: FlowMetric,
  ): Promise<LimitReachedException | undefined> {
    const { counters } = await this.countersOf(account, metric);
    const periods = await this.periodsOf(counters, metric);
    return refusalBy(
      metric,
      counters,
      counters.map(({ flow }, index) => {
        const period = periods[index];
        return period && period.value >= flow.limit ? period.end : undefined;
      }),
    );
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
    const { counters, shareOfId } = await this.countersOf(account, metric, tx);
    // Switched off, or the plan is over, since `mayTailor` was asked
    if (counters.length > 1 && !shareOfId) {
      throw new ForbiddenException('The company does not offer it');
    }
    let companyStart: Date | undefined;
    const refusals: (Date | undefined)[] = [];
    for (const { userId, flow, withCompany } of counters) {
      const { periodStart, refusedUntil } = await this.count(
        tx,
        userId,
        metric,
        flow,
        withCompany && companyStart,
      );
      companyStart ??= periodStart;
      refusals.push(refusedUntil);
    }
    // What the others have counted is undone with the transaction
    const refusal = refusalBy(metric, counters, refusals);
    if (refusal) throw refusal;
    const [{ userId: limitsId }] = counters;
    return { limitsId, metric, periodStart: companyStart!, shareOfId };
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
    const { refusedUntil } = await this.count(
      tx,
      SERVICE_LIMITS_ID,
      metric,
      flow,
    );
    return { refusedUntil };
  }

  /** One more use of a counter, or the end of its full period; `startedAt` is the only period that counts. */
  private async count(
    tx: Prisma.TransactionClient,
    limitsId: string,
    metric: FlowMetric,
    { limit, days }: FlowLimit,
    startedAt?: Date,
  ): Promise<{ periodStart: Date; refusedUntil?: Date }> {
    await lockCounters(tx, limitsId);
    const key = { userId: limitsId, metric };
    const current = await this.currentPeriod(tx, key, days, startedAt);

    if (current) {
      const { periodStart, value, end } = current;
      if (value >= limit) return { periodStart, refusedUntil: end };
      await tx.usageCounter.update({
        where: { userId_metric: key },
        data: { value: { increment: 1 } },
      });
      return { periodStart };
    }

    const period = { periodStart: startedAt ?? new Date(), value: 1, days };
    await tx.usageCounter.upsert({
      where: { userId_metric: key },
      create: { ...key, ...period },
      update: period,
    });
    return { periodStart: period.periodStart };
  }

  /**
   * What is left of a limit over time, to show before it is used: to an employee
   * what is left for them, which may be less than their own share.
   */
  async allowance(account: Account, metric: FlowMetric): Promise<Allowance> {
    const { counters } = await this.countersOf(account, metric);
    return allowanceOf(counters, await this.periodsOf(counters, metric));
  }

  /** The same of the plan: people of a company see what all of them share. */
  async planAllowance(
    account: Account,
    metric: FlowMetric,
  ): Promise<Allowance> {
    const counters = (await this.countersOf(account, metric)).counters;
    const first = counters.slice(0, 1);
    return allowanceOf(first, await this.periodsOf(first, metric));
  }

  /** The running period of each counter. */
  private async periodsOf(
    counters: Counter[],
    metric: FlowMetric,
  ): Promise<(Period | undefined)[]> {
    const periods: (Period | undefined)[] = [];
    for (const { userId, flow, withCompany } of counters) {
      const key = { userId, metric };
      periods.push(
        withCompany && !periods[0]
          ? undefined
          : await this.currentPeriod(
              this.prisma,
              key,
              flow.days,
              withCompany && periods[0]?.periodStart,
            ),
      );
    }
    return periods;
  }

  /** The counter, if its period still runs and is one of the plan of now. */
  private async currentPeriod(
    db: Pick<Prisma.TransactionClient, 'usageCounter'>,
    key: { userId: string; metric: FlowMetric },
    days: number,
    startedAt?: Date,
  ): Promise<Period | undefined> {
    const counter = await db.usageCounter.findUnique({
      where: { userId_metric: key },
    });
    if (!counter) return undefined;
    const { value, periodStart } = counter;
    if (startedAt && periodStart.getTime() !== startedAt.getTime()) {
      return undefined;
    }
    const end = endOf(counter, days);
    return end && { value, periodStart, end };
  }

  /**
   * Forgets every use counted under a `limitsId`, and those of the company when
   * it is the id of one of its people. A job paid for before that
   * gives nothing back when it fails, as its period is gone. Safe to repeat.
   */
  async reset(limitsId: string): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const membership = await membershipOf(tx, limitsId);
      const employees = await tx.employee.findMany({
        where: { organization: { limitsId: membership?.limitsId ?? limitsId } },
        select: { id: true },
      });
      const ids = new Set([limitsId, membership?.limitsId ?? limitsId]);
      for (const id of [
        ...ids,
        ...[...ids].map(employeesCounter),
        ...employees.map((employee) => employeeCounter(employee.id)),
      ]) {
        await lockCounters(tx, id);
        await tx.usageCounter.deleteMany({ where: { userId: id } });
      }
    });
  }

  /** Takes back a use that came to nothing, unless its period is over. */
  async giveBack(
    tx: Prisma.TransactionClient,
    { limitsId, metric, periodStart, shareOfId }: Use,
  ): Promise<void> {
    const { count } = await tx.usageCounter.updateMany({
      where: { userId: limitsId, metric, periodStart, value: { gt: 0 } },
      data: { value: { decrement: 1 } },
    });
    // Nothing of the shares either: its period is over, or it was paid with something else
    if (count === 0) return;
    await this.takeBack(tx, sharesOf(limitsId, shareOfId), metric);
  }

  /** One use less in each of these counters, whatever their period. */
  private async takeBack(
    tx: Prisma.TransactionClient,
    counters: string[],
    metric: FlowMetric,
  ): Promise<void> {
    for (const userId of counters) {
      await tx.usageCounter.updateMany({
        where: { userId, metric, value: { gt: 0 } },
        data: { value: { decrement: 1 } },
      });
    }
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
    const counters = new Set([
      use.limitsId,
      ...sharesOf(use.limitsId, use.shareOfId),
      SERVICE_LIMITS_ID,
    ]);
    for (const userId of counters) await lockCounters(tx, userId);
    await this.giveBack(tx, use);
    await this.takeBack(tx, [...counters], attemptMetric);
  }
}

/** Refused by any of the counters, until the last of them has room again. */
function refusalBy(
  metric: FlowMetric,
  counters: Counter[],
  refusals: (Date | undefined)[],
): LimitReachedException | undefined {
  const until = refusals.flatMap((date) => date?.getTime() ?? []);
  if (until.length === 0) return undefined;
  const last = counters.length - 1;
  return new LimitReachedException(
    metric,
    counters[last].flow.limit,
    new Date(Math.max(...until)),
    refusals[last] === undefined,
  );
}

function allowanceOf(
  counters: Counter[],
  periods: (Period | undefined)[],
): Allowance {
  const left = counters.map(({ flow }, index) =>
    Math.max(0, flow.limit - (periods[index]?.value ?? 0)),
  );
  const remaining = Math.min(...left);
  // The last one is of the account itself; the next use needs room in all
  const last = counters.length - 1;
  const { limit, days } = counters[last].flow;
  const full = periods.flatMap((period, index) =>
    period && left[index] === 0 ? period.end.getTime() : [],
  );
  const own = periods[last];
  return {
    limit,
    days,
    remaining,
    ...(own && { renewsAt: own.end }),
    ...(full.length > 0 && { availableAt: new Date(Math.max(...full)) }),
  };
}

/** The counters a use of an employee took besides the one of the company. */
const sharesOf = (limitsId: string, shareOfId: string | undefined) =>
  shareOfId ? [employeesCounter(limitsId), employeeCounter(shareOfId)] : [];

/** The end of the period of a counter; undefined when none of `days` runs. */
function endOf(
  counter: { value: number; days: number | null; periodStart: Date },
  days: number,
): Date | undefined {
  // A period whose uses were all given back never started
  if (counter.value === 0) return undefined;
  if (counter.days !== null && counter.days !== days) return undefined;
  const end = new Date(counter.periodStart.getTime() + days * DAY_MS);
  return new Date() < end ? end : undefined;
}
