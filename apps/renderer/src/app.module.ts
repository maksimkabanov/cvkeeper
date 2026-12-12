import { Module } from '@nestjs/common';
import { CommonAuthModule } from '@repo/common-auth';
import { FontsModule } from './fonts/fonts.module';
import { RenderModule } from './render/render.module';
import { TemplatesModule } from './templates/templates.module';

@Module({
  imports: [CommonAuthModule, FontsModule, TemplatesModule, RenderModule],
})
export class AppModule {}
