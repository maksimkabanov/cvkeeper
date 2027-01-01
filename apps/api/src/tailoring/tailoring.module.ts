import Anthropic from '@anthropic-ai/sdk';
import { Module } from '@nestjs/common';
import { AccessModule } from '../access/access.module';
import { EntitlementsModule } from '../entitlements/entitlements.module';
import { UsersModule } from '../users/users.module';
import { ClaudeResumeTailor } from './claude-resume-tailor';
import { CompanyTailoringsController } from './company-tailorings.controller';
import { LetterQueue } from './letter-queue';
import { LetterWorker } from './letter-worker';
import { LettersController } from './letters.controller';
import { LettersService } from './letters.service';
import { PickQueue } from './pick-queue';
import { PickWorker } from './pick-worker';
import { PicksController } from './picks.controller';
import { PicksService } from './picks.service';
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
  controllers: [
    TailoringController,
    CompanyTailoringsController,
    LettersController,
    PicksController,
  ],
  providers: [
    TailoringService,
    TailorQueue,
    TailorWorker,
    WordingQueue,
    WordingWorker,
    LettersService,
    LetterQueue,
    LetterWorker,
    PicksService,
    PickQueue,
    PickWorker,
    {
      provide: ResumeTailor,
      useFactory: () => createResumeTailor(process.env),
    },
  ],
})
export class TailoringModule {}
