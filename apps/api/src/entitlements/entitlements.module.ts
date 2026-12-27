import { Module } from '@nestjs/common';
import { Entitlements } from './entitlements.service';
import { PlanController } from './plan.controller';

@Module({
  controllers: [PlanController],
  providers: [Entitlements],
  exports: [Entitlements],
})
export class EntitlementsModule {}
