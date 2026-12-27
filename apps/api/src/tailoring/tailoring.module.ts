import Anthropic from '@anthropic-ai/sdk';
import { Module } from '@nestjs/common';
import { AccessModule } from '../access/access.module';
import { EntitlementsModule } from '../entitlements/entitlements.module';
import { UsersModule } from '../users/users.module';
import { ClaudeResumeTailor } from './claude-resume-tailor';
import { CompanyTailoringsController } from './company-tailorings.controller';
import { ResumeTailor } from './resume-tailor';
import { TailorQueue } from './tailor-queue';
import { TailorWorker } from './tailor-worker';
import { TailoringController } from './tailoring.controller';
import { TailoringService } from './tailoring.service';
import { WordingQueue } from './wording-queue';
import { WordingWorker } from './wording-worker';

export function createResumeTailor(env: NodeJS.ProcessEnv): ResumeTailor {
  const apiKey = env.ANTHROPIC_API_KEY;
  return new ClaudeResumeTailor(apiKey ? new Anthropic({ apiKey }) : undefined);
}

@Module({
  imports: [AccessModule, EntitlementsModule, UsersModule],
  controllers: [TailoringController, CompanyTailoringsController],
  providers: [
    TailoringService,
    TailorQueue,
    TailorWorker,
    WordingQueue,
    WordingWorker,
    {
      provide: ResumeTailor,
      useFactory: () => createResumeTailor(process.env),
    },
  ],
})
export class TailoringModule {}
