import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  StreamableFile,
  UseFilters,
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
  ApiTooManyRequestsResponse,
} from '@nestjs/swagger';
import { CommonJwtAuthGuard, CurrentUserId } from '@repo/common-auth';
import { RenderRequestDto } from '../render/dto/render-request.dto';
import { attachmentDisposition } from './print-requests';
import { PrintService } from './print.service';
import { TooManyPrintsFilter } from './too-many-prints.filter';

@ApiTags('render')
@ApiBearerAuth()
@UseGuards(CommonJwtAuthGuard)
@Controller('api/render')
export class PrintController {
  constructor(private readonly printer: PrintService) {}

  @Post('pdf')
  @HttpCode(HttpStatus.OK)
  @UseFilters(TooManyPrintsFilter)
  @ApiOperation({
    summary: 'Print resume data with a template to an A4 PDF',
    description:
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
  @ApiTooManyRequestsResponse({
    description:
      'The user has too many prints waiting or got too many PDFs within ' +
      'an hour; `Retry-After` says in how many seconds to try again',
  })
  @ApiServiceUnavailableResponse({
    description: 'Too many prints at once, or the print took too long',
  })
  async pdf(
    @CurrentUserId() userId: string,
    @Body() request: RenderRequestDto,
  ): Promise<StreamableFile> {
    const printed = await this.printer.print(userId, request);
    return new StreamableFile(printed.pdf, {
      type: 'application/pdf',
      disposition: attachmentDisposition(printed.fileName),
      length: printed.pdf.length,
    });
  }
}
