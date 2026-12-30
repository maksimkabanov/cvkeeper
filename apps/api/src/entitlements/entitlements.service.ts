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
import type { HeldPlans } from './held-plans';
import {
  companyLimits,
  companyPlans,
  hasCompanyPlan,
  individualPlans,
  limitsIn,
} from './current-plans';
import {
  type Allowance,
  allowanceOf,
  type Counter,
  countUse,
  employeeCounter,
  employeesCounter,
  endOf,
  giveBackUse,
  lockAllCounters,
  lockCounters,
  periodsOf,
  refusalBy,
  SERVICE_LIMITS_ID,
  sharesOf,
  takeBack,
  type Use,
} from './usage-counters';
import { LimitReachedDto, LimitReachedException } from './limit-reached';
import { nameKey } from './person-name';
import {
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

/** Of the people of a company only its managers add profiles. */
const addsProfiles = (membership: Membership | undefined) =>
  !membership || membership.role !== undefined;

/** What tells the plan of an account. */
type PlanTables = Pick<Prisma.TransactionClient, 'accountPlan' | 'user'>;

/** The same with what a company lets its employees use. */
type ShareTables = PlanTables & Pick<Prisma.TransactionClient, 'employee'>;

type CompanyTables = Pick<
  Prisma.TransactionClient,
  'organization' | 'accountPlan' | 'employee'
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
    return limitsIn(await membershipOf(db, account.userId), account, db);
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
    const flow = (await limitsIn(membership, account, db))[metric];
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
    if (tailorings === 0 || !(await hasCompanyPlan(limitsId, db))) {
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
    const { aiActions } = await companyLimits(limitsId, this.prisma);
    const together = forAllEmployees(aiActions);
    const metric = 'aiActions';
    const [, ofAll] = await periodsOf(
      this.prisma,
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
      available: await hasCompanyPlan(limitsId, this.prisma),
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
      ? await companyPlans(membership.limitsId, this.prisma)
      : await individualPlans(account, this.prisma);
    return { company: membership !== undefined, ...held };
  }

  /** Whether the account has a plan of a company now, with a company or not. */
  async holdsCompanyPlan({
    limitsId,
  }: Pick<Account, 'limitsId'>): Promise<boolean> {
    return hasCompanyPlan(limitsId, this.prisma);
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
    return INDIVIDUAL_PLANS[(await individualPlans(account, db)).plan].names;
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
    return companyLimits(limitsId, db);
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
    const limit = (await limitsIn(membership, account, db))[metric];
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
    const periods = await periodsOf(this.prisma, counters, metric);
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
      const { periodStart, refusedUntil } = await countUse(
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
    const { refusedUntil } = await countUse(
      tx,
      SERVICE_LIMITS_ID,
      metric,
      flow,
    );
    return { refusedUntil };
  }

  /**
   * What is left of a limit over time, to show before it is used: to an employee
   * what is left for them, which may be less than their own share.
   */
  async allowance(account: Account, metric: FlowMetric): Promise<Allowance> {
    const { counters } = await this.countersOf(account, metric);
    return allowanceOf(
      counters,
      await periodsOf(this.prisma, counters, metric),
    );
  }

  /** The same of the plan: people of a company see what all of them share. */
  async planAllowance(
    account: Account,
    metric: FlowMetric,
  ): Promise<Allowance> {
    const counters = (await this.countersOf(account, metric)).counters;
    const first = counters.slice(0, 1);
    return allowanceOf(first, await periodsOf(this.prisma, first, metric));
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
      const ids = [...new Set([limitsId, membership?.limitsId ?? limitsId])];
      const counters = [
        ...ids,
        ...ids.map(employeesCounter),
        ...employees.map(({ id }) => employeeCounter(id)),
      ];
      await lockAllCounters(tx, counters);
      await tx.usageCounter.deleteMany({
        where: { userId: { in: counters } },
      });
    });
  }

  /** Takes back a use that came to nothing, unless its period is over. */
  giveBack(tx: Prisma.TransactionClient, use: Use): Promise<void> {
    return giveBackUse(tx, use);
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
    await takeBack(tx, [...counters], attemptMetric);
  }
}
