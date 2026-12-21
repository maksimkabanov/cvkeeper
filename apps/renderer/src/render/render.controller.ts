import {
  Body,
  Controller,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiProduces,
  ApiTags,
} from '@nestjs/swagger';
import { CommonJwtAuthGuard } from '@repo/common-auth';
import { PreviewRequestDto } from './dto/render-request.dto';
import { RenderService } from './render.service';
import { SAMPLE_RESUME } from './sample-resume';

@ApiTags('render')
@ApiBearerAuth()
@UseGuards(CommonJwtAuthGuard)
@Controller('api/render')
export class RenderController {
  constructor(private readonly renderer: RenderService) {}

  @Post('preview')
  @HttpCode(HttpStatus.OK)
  @Header('Content-Type', 'text/html; charset=utf-8')
  // Keeps proxies from rewriting the document: Cloudflare's Email Address
  // Obfuscation would replace emails with "[email protected]" and a decoding
  // script that cannot load in the sandboxed preview iframe.
  @Header('Cache-Control', 'no-transform')
  @ApiOperation({
    summary: 'Render resume data with a template as a paged HTML document',
    description:
      'The document lays itself out on A4 pages in the browser and posts ' +
      '`{ type: "cvkeeper:paginated", pages, height }` to its parent window, ' +
      'with `editable` also `marks`: where each marked element is. ' +
      'Show it in a sandboxed iframe (`sandbox="allow-scripts"`, no ' +
      '`allow-same-origin`); printing it gives the same pages as the preview.',
  })
  @ApiProduces('text/html')
  @ApiOkResponse({ type: String, description: 'The HTML document' })
  @ApiNotFoundResponse({ description: 'No template with this id' })
  preview(@Body() request: PreviewRequestDto): string {
    return this.renderer.render(request);
  }

  @Get('sample')
  @ApiOperation({
    summary: 'A made-up resume in English that fills every field',
    description:
      'JSON Resume data to show templates with: send it as `data` to ' +
      '`POST /api/render/preview`.',
  })
  @ApiOkResponse({
    description: 'JSON Resume data',
    schema: { type: 'object', additionalProperties: true },
  })
  sample(): object {
    return SAMPLE_RESUME;
  }
}
