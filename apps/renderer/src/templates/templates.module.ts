import { Module } from '@nestjs/common';
import { TemplateLibrary } from './template-library';
import { TemplatesController } from './templates.controller';

@Module({
  controllers: [TemplatesController],
  providers: [TemplateLibrary],
  exports: [TemplateLibrary],
})
export class TemplatesModule {}
