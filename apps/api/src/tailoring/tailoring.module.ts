import Anthropic from '@anthropic-ai/sdk';
import { Module } from '@nestjs/common';
import { EntitlementsModule } from '../entitlements/entitlements.module';
import { UsersModule } from '../users/users.module';
import { ClaudeResumeTailor } from './claude-resume-tailor';
import { ResumeTailor } from './resume-tailor';
import { TailorQueue } from './tailor-queue';
import { TailorWorker } from './tailor-worker';
import { TailoringController } from './tailoring.controller';
import { TailoringService } from './tailoring.service';

/**
 * Off in production until the privacy policy names this use of the model, which
 * comes with the page (item 27 of docs/roadmap.md): remove it there.
 */
export const isReleased = (env: NodeJS.ProcessEnv = process.env) =>
  env.NODE_ENV !== 'production';

@Module({
  imports: [EntitlementsModule, UsersModule],
  controllers: [TailoringController],
  providers: [
    TailoringService,
    TailorQueue,
    TailorWorker,
    {
      provide: ResumeTailor,
      useFactory: () => {
        const apiKey = process.env.ANTHROPIC_API_KEY;
        return new ClaudeResumeTailor(
          apiKey && isReleased() ? new Anthropic({ apiKey }) : undefined,
        );
      },
    },
  ],
})
export class TailoringModule {}
