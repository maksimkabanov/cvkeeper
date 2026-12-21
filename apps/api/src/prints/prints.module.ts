import { Module } from '@nestjs/common';
import { EntitlementsModule } from '../entitlements/entitlements.module';
import { UsersModule } from '../users/users.module';
import { PrintsController } from './prints.controller';
import { PrintsService } from './prints.service';
import { RendererClient } from './renderer-client';

@Module({
  imports: [EntitlementsModule, UsersModule],
  controllers: [PrintsController],
  providers: [PrintsService, RendererClient],
})
export class PrintsModule {}
