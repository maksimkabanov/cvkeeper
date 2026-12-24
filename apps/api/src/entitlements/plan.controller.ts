import { Controller, Get, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import {
  CommonJwtAuthGuard,
  CurrentAccount,
  type Account,
} from '@repo/common-auth';
import { Entitlements } from './entitlements.service';
import { PlanDto } from './plan.dto';
import type { FlowMetric, StockMetric } from './plans';

@ApiTags('plan')
@ApiBearerAuth()
@UseGuards(CommonJwtAuthGuard)
@Controller('api/plan')
export class PlanController {
  constructor(private readonly entitlements: Entitlements) {}

  @Get()
  @ApiOperation({ summary: 'The plan of the user and what is left of it' })
  @ApiResponse({ status: 200, type: PlanDto })
  async plan(@CurrentAccount() account: Account): Promise<PlanDto> {
    const [company, held, max] = await Promise.all([
      this.entitlements.isOfCompany(account),
      this.entitlements.plansOf(account),
      this.entitlements.limitsOf(account),
    ]);
    const stock = async (metric: StockMetric) => ({
      limit: max[metric],
      used: await this.entitlements.stockOf(account, metric),
    });
    const flow = async (metric: FlowMetric) => {
      const { limit, days, remaining, renewsAt } =
        await this.entitlements.allowance(account, metric);
      return { limit, days, remaining, ...(renewsAt && { renewsAt }) };
    };
    const [profiles, links, parses, prints, aiActions] = await Promise.all([
      stock('profiles'),
      stock('links'),
      flow('parses'),
      flow('prints'),
      flow('aiActions'),
    ]);
    return {
      company,
      // A plan of the person says nothing of what the company allows
      ...(company ? { plan: 'FREE' as const } : held),
      limits: { profiles, links, parses, prints, aiActions },
    };
  }
}
