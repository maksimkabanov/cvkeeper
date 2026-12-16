import { Module } from '@nestjs/common';
import { CommonAuthModule } from '@repo/common-auth';
import { FontsModule } from './fonts/fonts.module';
import { HealthController } from './health.controller';
import { PrintModule } from './print/print.module';
import { RenderModule } from './render/render.module';
import { TemplatesModule } from './templates/templates.module';

@Module({
  imports: [
    CommonAuthModule,
    FontsModule,
    TemplatesModule,
    RenderModule,
    PrintModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
