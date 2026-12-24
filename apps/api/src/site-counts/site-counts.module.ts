import { Module } from '@nestjs/common';
import { SiteCountsController } from './site-counts.controller';
import { SiteCountsService } from './site-counts.service';

/** How many visit the site and open the sign-up form, by day. */
@Module({
  controllers: [SiteCountsController],
  providers: [SiteCountsService],
})
export class SiteCountsModule {}
