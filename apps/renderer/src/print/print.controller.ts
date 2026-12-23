import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  StreamableFile,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiProduces,
  ApiServiceUnavailableResponse,
  ApiTags,
} from '@nestjs/swagger';
import { RendererKeyGuard } from '../renderer-key.guard';
import { RenderRequestDto } from '../render/dto/render-request.dto';
import { attachmentDisposition } from './print-requests';
import { PrintService } from './print.service';

@ApiTags('render')
@ApiBearerAuth()
@UseGuards(RendererKeyGuard)
@Controller('api/render')
export class PrintController {
  constructor(private readonly printer: PrintService) {}

  @Post('pdf')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Print resume data with a template to an A4 PDF',
    description:
      'For the queue of `api` only, which comes with `RENDERER_KEY`. ' +
      'Takes the same body as `POST /api/render/preview` and gives the ' +
      'pages the preview shows. The page is printed without network access: ' +
      'a photo must be a `data:` URL, an https photo is left out.',
  })
  @ApiProduces('application/pdf')
  @ApiOkResponse({
    description: 'The PDF, as an attachment named after the person',
    schema: { type: 'string', format: 'binary' },
  })
  @ApiNotFoundResponse({ description: 'No template with this id' })
  @ApiServiceUnavailableResponse({
    description: 'Too many prints at once, or the print took too long',
  })
  async pdf(@Body() request: RenderRequestDto): Promise<StreamableFile> {
    const printed = await this.printer.print(request);
    return new StreamableFile(printed.pdf, {
      type: 'application/pdf',
      disposition: attachmentDisposition(printed.fileName),
      length: printed.pdf.length,
    });
  }
}
