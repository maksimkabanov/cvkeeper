import { Module } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';
import { EntitlementsModule } from '../entitlements/entitlements.module';
import { PrintsModule } from '../prints/prints.module';
import { UsersModule } from '../users/users.module';
import { ResumeLinksController } from './resume-links.controller';
import { ResumeLinksService } from './resume-links.service';
import { SharedPages } from './shared-pages';
import { SharedResumesController } from './shared-resumes.controller';
import { SharedResumesService } from './shared-resumes.service';

/**
 * Shared resumes one address may open in a minute. Far above what a person
 * reads, even with an office behind one address. Counted in memory, by process.
 */
export const PAGES_PER_MINUTE = 60;

@Module({
  imports: [
    EntitlementsModule,
    UsersModule,
    PrintsModule,
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: PAGES_PER_MINUTE }]),
  ],
  controllers: [ResumeLinksController, SharedResumesController],
  providers: [ResumeLinksService, SharedResumesService, SharedPages],
})
export class ResumeLinksModule {}
