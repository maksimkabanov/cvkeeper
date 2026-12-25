import { Module } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';
import { AccessModule } from '../access/access.module';
import { EntitlementsModule } from '../entitlements/entitlements.module';
import { PrintsModule } from '../prints/prints.module';
import { UsersModule } from '../users/users.module';
import { PageQueue } from './page-queue';
import { OpenLinks } from './open-links';
import { PageTickets } from './page-tickets';
import { ResumeLinksController } from './resume-links.controller';
import { ResumeLinksService } from './resume-links.service';
import { SharedCards, SharedPages } from './shared-pages';
import { SharedPdfsService } from './shared-pdfs.service';
import { SharedPreviewsService } from './shared-previews.service';
import { SharedPrintQueue } from './shared-print-queue';
import { SharedPrintWorker } from './shared-print-worker';
import { SharedResumesController } from './shared-resumes.controller';
import { SharedResumesService } from './shared-resumes.service';

/**
 * Requests for shared resumes one address may send in a minute. A reader who
 * waits for a turn sends about five, and a whole office may be behind one
 * address. The renderer is protected by `PageQueue`, not by this limit. Counted
 * in memory, by process.
 */
export const PAGES_PER_MINUTE = 300;

@Module({
  imports: [
    AccessModule,
    EntitlementsModule,
    UsersModule,
    PrintsModule,
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: PAGES_PER_MINUTE }]),
  ],
  controllers: [ResumeLinksController, SharedResumesController],
  providers: [
    ResumeLinksService,
    SharedResumesService,
    SharedPages,
    SharedCards,
    SharedPreviewsService,
    PageQueue,
    PageTickets,
    OpenLinks,
    SharedPdfsService,
    SharedPrintQueue,
    SharedPrintWorker,
  ],
  exports: [SharedResumesService, SharedPdfsService, SharedPages],
})
export class ResumeLinksModule {}
