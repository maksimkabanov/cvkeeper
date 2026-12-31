import { Module } from '@nestjs/common';
import { AccessModule } from '../access/access.module';
import { EntitlementsModule } from '../entitlements/entitlements.module';
import { PrintsModule } from '../prints/prints.module';
import { UsersModule } from '../users/users.module';
import { Handles } from './handles';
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

@Module({
  imports: [AccessModule, EntitlementsModule, UsersModule, PrintsModule],
  controllers: [ResumeLinksController, SharedResumesController],
  providers: [
    Handles,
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
