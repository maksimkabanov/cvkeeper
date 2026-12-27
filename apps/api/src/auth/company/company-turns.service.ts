import {
  HttpException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';

import type { Company, Prisma } from '../../generated/client';
import { PrismaService } from '../../prisma.service';
import { type ActiveUser, lockActiveUser, lockCompanyOf } from '../users';

/** At once, of all companies: each holds a connection, and signing in needs the others when `api` hangs. */
const TURNS_AT_ONCE = 3;
/** How long one waits in line, which takes no connection. */
const WAIT_MS = 10 * 1000;
/** How long one waits for each lock: whoever holds it may be waiting for `api`. */
const LOCK_TIMEOUT = '3s';
/** Covers the locks and two requests to `api`, of 10 seconds each at most. */
const TURN_TIMEOUT_MS = 30 * 1000;

export type CompanyTurn = {
  tx: Prisma.TransactionClient;
  /** Null when the account is deleted. */
  owner: ActiveUser | null;
  /** Null when the owner has none here yet. */
  company: Company | null;
};

/** Lets `limit` run at once; the others wait in line. */
class Line {
  private running = 0;
  private readonly waiting: (() => void)[] = [];

  constructor(private readonly limit: number) {}

  get empty(): boolean {
    return this.running === 0;
  }

  async run<T>(work: () => Promise<T>): Promise<T> {
    await this.enter();
    try {
      return await work();
    } finally {
      // The next one takes the place, so the number stays
      const next = this.waiting.shift();
      if (next) next();
      else this.running--;
    }
  }

  private async enter(): Promise<void> {
    if (this.running < this.limit) {
      this.running++;
      return;
    }
    await new Promise<void>((resolve, reject) => {
      const start = () => {
        clearTimeout(timer);
        resolve();
      };
      const timer = setTimeout(() => {
        this.waiting.splice(this.waiting.indexOf(start), 1);
        reject(busy());
      }, WAIT_MS);
      this.waiting.push(start);
    });
  }
}

/**
 * What changes the accounts of a company takes turns, the orders to `api`
 * included: otherwise two of them for one account could arrive there in the
 * wrong order.
 */
@Injectable()
export class CompanyTurnsService {
  private readonly all = new Line(TURNS_AT_ONCE);
  /** By owner. A company waits here first, or one of them could take all the places. */
  private readonly companies = new Map<string, Line>();

  constructor(private readonly prisma: PrismaService) {}

  /** Runs `work` in a transaction that holds the owner and the company; 503 when the turn does not come. */
  async take<T>(
    ownerId: string,
    work: (turn: CompanyTurn) => Promise<T>,
  ): Promise<T> {
    const line = this.companies.get(ownerId) ?? new Line(1);
    this.companies.set(ownerId, line);
    try {
      return await line.run(() => this.all.run(() => this.lock(ownerId, work)));
    } finally {
      if (line.empty) this.companies.delete(ownerId);
    }
  }

  private async lock<T>(
    ownerId: string,
    work: (turn: CompanyTurn) => Promise<T>,
  ): Promise<T> {
    try {
      return await this.prisma.$transaction(
        async (tx) => {
          await tx.$queryRaw`SELECT set_config('lock_timeout', ${LOCK_TIMEOUT}, true)`;
          const owner = await lockActiveUser(tx, ownerId);
          const company = await lockCompanyOf(tx, ownerId);
          return work({ tx, owner, company });
        },
        { timeout: TURN_TIMEOUT_MS },
      );
    } catch (error) {
      if (!(error instanceof HttpException) && isLockTimeout(error)) {
        throw busy();
      }
      throw error;
    }
  }
}

const busy = () => new ServiceUnavailableException('Try again later');

/** `lock_not_available` of Postgres, which Prisma wraps in errors of several kinds. */
const isLockTimeout = (error: unknown): boolean =>
  `${String(error)} ${JSON.stringify(error)}`.includes('55P03');
