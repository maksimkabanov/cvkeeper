import { Module } from '@nestjs/common';
import { AccessModule } from '../access/access.module';
import { EntitlementsModule } from '../entitlements/entitlements.module';
import { PrintsModule } from '../prints/prints.module';
import { ResumeLinksModule } from '../resume-links/resume-links.module';
import { UsersModule } from '../users/users.module';
import { OffersController } from './offers.controller';
import { OffersService } from './offers.service';
import { OpenOffers } from './open-offers';
import { SharedOffersController } from './shared-offers.controller';

@Module({
  imports: [
    AccessModule,
    EntitlementsModule,
    UsersModule,
    PrintsModule,
    ResumeLinksModule,
  ],
  controllers: [OffersController, SharedOffersController],
  providers: [OffersService, OpenOffers],
})
export class OffersModule {}
