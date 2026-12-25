import { Module } from '@nestjs/common';
import { AccessModule } from '../access/access.module';
import { EntitlementsModule } from '../entitlements/entitlements.module';
import { PrintsModule } from '../prints/prints.module';
import { UsersModule } from '../users/users.module';
import { OffersController } from './offers.controller';
import { OffersService } from './offers.service';

@Module({
  imports: [AccessModule, EntitlementsModule, UsersModule, PrintsModule],
  controllers: [OffersController],
  providers: [OffersService],
})
export class OffersModule {}
