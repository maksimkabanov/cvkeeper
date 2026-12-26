import { Module } from '@nestjs/common';
import { AccessModule } from '../access/access.module';
import { WaitingResultsController } from './waiting-results.controller';
import { WaitingResultsService } from './waiting-results.service';

@Module({
  imports: [AccessModule],
  controllers: [WaitingResultsController],
  providers: [WaitingResultsService],
})
export class WaitingResultsModule {}
