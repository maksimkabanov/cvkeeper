import { Module } from '@nestjs/common';
import { CommonAuthModule } from '@repo/common-auth';
import { FontsModule } from './fonts/fonts.module';
import { PrintModule } from './print/print.module';
import { RenderModule } from './render/render.module';
import { TemplatesModule } from './templates/templates.module';

@Module({
  imports: [CommonAuthModule, FontsModule, TemplatesModule, RenderModule, PrintModule],
})
export class AppModule {}
