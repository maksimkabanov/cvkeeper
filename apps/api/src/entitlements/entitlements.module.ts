import { Module } from '@nestjs/common';
import { Entitlements } from './entitlements.service';
import { LimitsController } from './limits.controller';
import { PlanController } from './plan.controller';

@Module({
  controllers: [LimitsController, PlanController],
  providers: [Entitlements],
  exports: [Entitlements],
})
export class EntitlementsModule {}
