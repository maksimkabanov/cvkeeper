import { Module } from '@nestjs/common';
import { EntitlementsModule } from '../entitlements/entitlements.module';
import { UsersModule } from '../users/users.module';
import { PrintQueue } from './print-queue';
import { PrintWorker } from './print-worker';
import { PrintsController } from './prints.controller';
import { PrintsService } from './prints.service';
import { RendererClient } from './renderer-client';

@Module({
  imports: [EntitlementsModule, UsersModule],
  controllers: [PrintsController],
  providers: [PrintsService, PrintQueue, PrintWorker, RendererClient],
  exports: [RendererClient],
})
export class PrintsModule {}
