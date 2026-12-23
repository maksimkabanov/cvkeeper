import { Module } from '@nestjs/common';
import { Entitlements } from './entitlements.service';
import { LimitsController } from './limits.controller';

@Module({
  controllers: [LimitsController],
  providers: [Entitlements],
  exports: [Entitlements],
})
export class EntitlementsModule {}
