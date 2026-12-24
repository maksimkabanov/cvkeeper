import { Module } from '@nestjs/common';
import { AccountPlansController } from './account-plans.controller';
import { Entitlements } from './entitlements.service';
import { LimitsController } from './limits.controller';
import { PlanController } from './plan.controller';

@Module({
  controllers: [LimitsController, AccountPlansController, PlanController],
  providers: [Entitlements],
  exports: [Entitlements],
})
export class EntitlementsModule {}
