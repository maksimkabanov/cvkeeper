import { Module } from '@nestjs/common';
import { TemplatesModule } from '../templates/templates.module';
import { RenderController } from './render.controller';
import { RenderService } from './render.service';
import { SharedPageController } from './shared-page.controller';

@Module({
  imports: [TemplatesModule],
  controllers: [RenderController, SharedPageController],
  providers: [RenderService],
  exports: [RenderService],
})
export class RenderModule {}
