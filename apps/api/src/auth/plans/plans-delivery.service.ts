import { Injectable, Logger } from '@nestjs/common';
import {
  ACCOUNT_PLANS_AUDIENCE,
  type AccountPlansClaims,
} from '@repo/common-auth';
import { reportError } from '@repo/error-reporting';

import { InternalApiService } from '../internal-api.service';
import { PrismaService } from '../../prisma.service';
import { RepeatedOrders } from '../repeated-orders';

/** Tells the api the plans of accounts, see `AccountPlansOrder`. */
@Injectable()
export class PlansDeliveryService extends RepeatedOrders {
  private readonly logger = new Logger(PlansDeliveryService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly api: InternalApiService,
  ) {
    super();
  }

  async deliverPending(): Promise<void> {
    try {
      const pending = await this.prisma.accountPlansOrder.findMany({
        where: { confirmed: false },
        select: { limitsId: true },
      });
      for (const { limitsId } of pending) await this.deliver(limitsId);
    } catch (error) {
      this.logger.error('Could not read pending orders of plans', error);
      reportError(error, { operation: 'read-plan-orders' });
    }
  }

  /** Never rejects, see `deliverPending`. */
  async deliver(limitsId: string): Promise<void> {
    try {
      // Before the plans: read after it, they are of this version or a later
      // one, whose own order follows
      const order = await this.prisma.accountPlansOrder.findUnique({
        where: { limitsId },
      });
      if (!order) return;
      const { version } = order;
      const plans = await this.prisma.accountPlan.findMany({
        where: { limitsId },
        select: { plan: true, endsAt: true },
      });
      const claims: AccountPlansClaims = {
        version,
        plans: plans.map(({ plan, endsAt }) => ({
          plan,
          endsAt: endsAt?.toISOString() ?? null,
        })),
      };
      await this.api.put(
        '/internal/account-plans',
        { subject: limitsId, audience: ACCOUNT_PLANS_AUDIENCE },
        claims,
      );
      await this.prisma.accountPlansOrder.updateMany({
        where: { limitsId, version },
        data: { confirmed: true },
      });
    } catch (error) {
      this.logger.warn(
        `The api does not know the plans of ${limitsId} yet, will retry: ${String(error)}`,
      );
      reportError(error, { operation: 'tell-account-plans' });
    }
  }
}
