import Anthropic from '@anthropic-ai/sdk';
import { Module } from '@nestjs/common';
import { EntitlementsModule } from '../entitlements/entitlements.module';
import { UsersModule } from '../users/users.module';
import { ClaudeResumeExtractor } from './claude-resume-extractor';
import { ParseQueue } from './parse-queue';
import { ParseWorker } from './parse-worker';
import { ResumeExtractor } from './resume-extractor';
import { ResumeImportController } from './resume-import.controller';
import { ResumeImportService } from './resume-import.service';

@Module({
  imports: [EntitlementsModule, UsersModule],
  controllers: [ResumeImportController],
  providers: [
    ResumeImportService,
    ParseQueue,
    ParseWorker,
    {
      provide: ResumeExtractor,
      useFactory: () => {
        const apiKey = process.env.ANTHROPIC_API_KEY;
        return new ClaudeResumeExtractor(
          apiKey ? new Anthropic({ apiKey }) : undefined,
        );
      },
    },
  ],
  exports: [ParseQueue, ParseWorker, ResumeExtractor],
})
export class ResumeImportModule {}
