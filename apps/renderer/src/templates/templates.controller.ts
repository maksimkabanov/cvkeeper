import { Controller, Get, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { CommonJwtAuthGuard } from '@repo/common-auth';
import { TemplateDto } from './dto/template.dto';
import { TemplateLibrary } from './template-library';

@ApiTags('render-templates')
@ApiBearerAuth()
@UseGuards(CommonJwtAuthGuard)
@Controller('api/render/templates')
export class TemplatesController {
  constructor(private readonly library: TemplateLibrary) {}

  @Get()
  @ApiOperation({ summary: 'List the built-in resume templates' })
  @ApiOkResponse({ type: [TemplateDto] })
  list(): TemplateDto[] {
    return this.library.list().map(({ meta }) => ({
      id: meta.id,
      name: meta.name,
      description: meta.description,
      settings: meta.settings,
    }));
  }
}
