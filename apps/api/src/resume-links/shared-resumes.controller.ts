import {
  Controller,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  Res,
  StreamableFile,
  UseGuards,
} from '@nestjs/common';
import {
  ApiOperation,
  ApiProduces,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { ThrottlerGuard } from '@nestjs/throttler';
import { CurrentUserId } from '@repo/common-auth';
import type { Response } from 'express';
import {
  SharedPdfDto,
  SharedPdfLimitDto,
  SharedResumeDto,
  SharedResumePreviewDto,
  SharedResumeQueryDto,
} from './dto/resume-link.dto';
import { OptionalJwtGuard } from './optional-jwt.guard';
import { SharedPdfsService } from './shared-pdfs.service';
import { SharedPreviewsService } from './shared-previews.service';
import { SharedResumesService } from './shared-resumes.service';

/**
 * The only routes of `api` that take requests without an account. `robots.txt`
 * lets crawlers in for the pictures, so whatever shows a resume is `noindex`.
 */
@ApiTags('shared-resumes')
@UseGuards(ThrottlerGuard, OptionalJwtGuard)
@Controller('api/shared-resumes')
export class SharedResumesController {
  constructor(
    private readonly resumes: SharedResumesService,
    private readonly pdfs: SharedPdfsService,
    private readonly previews: SharedPreviewsService,
  ) {}

  @Get(':code')
  // Whoever closes a link must be sure that no copy goes on showing it
  @Header('Cache-Control', 'private, no-store')
  @Header('X-Robots-Tag', 'noindex, nofollow')
  @ApiOperation({
    summary: 'The page of a resume shared by a link',
    description:
      'Answers within 15 seconds, with the page or with the time left.',
  })
  @ApiResponse({ status: 200, type: SharedResumeDto })
  @ApiResponse({ status: 401, description: 'Open to signed-in users only' })
  @ApiResponse({ status: 404, description: 'No such link, or it is closed' })
  @ApiResponse({ status: 429, description: 'Too many requests from this IP' })
  @ApiResponse({ status: 503, description: 'The page cannot be made now' })
  page(
    @Param('code') code: string,
    @Query() { ticket }: SharedResumeQueryDto,
    @CurrentUserId() readerId: string | undefined,
    @Res({ passthrough: true }) response: Response,
  ): Promise<SharedResumeDto> {
    return this.resumes.page(code, readerId, {
      ticket,
      signal: goneSignal(response),
    });
  }

  @Get(':code/preview')
  @Header('Cache-Control', 'private, no-store')
  @Header('X-Robots-Tag', 'noindex, nofollow')
  @ApiOperation({
    summary: 'What the preview of the link says of the resume',
    description:
      'For messengers and social networks, so only of a resume open to anyone, ' +
      'whoever asks.',
  })
  @ApiResponse({ status: 200, type: SharedResumePreviewDto })
  @ApiResponse({ status: 401, description: 'Open to signed-in users only' })
  @ApiResponse({ status: 404, description: 'No such link, or it is closed' })
  @ApiResponse({ status: 429, description: 'Too many requests from this IP' })
  preview(@Param('code') code: string): Promise<SharedResumePreviewDto> {
    return this.previews.preview(code);
  }

  @Get(':code/card.jpg')
  @Header('Cache-Control', 'private, no-store')
  @Header('X-Robots-Tag', 'noindex, nofollow')
  @ApiOperation({ summary: 'The picture of the preview of the link' })
  @ApiProduces('image/jpeg')
  @ApiResponse({
    status: 200,
    description: 'A JPEG of 1200x630',
    schema: { type: 'string', format: 'binary' },
  })
  @ApiResponse({ status: 401, description: 'Open to signed-in users only' })
  @ApiResponse({ status: 404, description: 'No such link, or it is closed' })
  @ApiResponse({ status: 429, description: 'Too many requests from this IP' })
  @ApiResponse({ status: 503, description: 'The picture cannot be made now' })
  async card(@Param('code') code: string): Promise<StreamableFile> {
    const picture = await this.previews.card(code);
    return new StreamableFile(picture, {
      type: 'image/jpeg',
      length: picture.length,
    });
  }

  @Post(':code/pdf')
  @HttpCode(HttpStatus.OK)
  @Header('Cache-Control', 'private, no-store')
  @ApiOperation({
    summary: 'Have the PDF of a shared resume made',
    description:
      'Answers within 5 seconds: the PDF can be downloaded, or the time left. ' +
      'A resume that did not change is printed once for all readers.',
  })
  @ApiResponse({ status: 200, type: SharedPdfDto })
  @ApiResponse({ status: 401, description: 'Open to signed-in users only' })
  @ApiResponse({
    status: 403,
    description: 'Too many new PDFs of this resume today',
    type: SharedPdfLimitDto,
  })
  @ApiResponse({ status: 404, description: 'No such link, or it is closed' })
  @ApiResponse({ status: 429, description: 'Too many requests from this IP' })
  @ApiResponse({ status: 503, description: 'The PDF cannot be made now' })
  preparePdf(
    @Param('code') code: string,
    @CurrentUserId() readerId: string | undefined,
    @Res({ passthrough: true }) response: Response,
  ): Promise<SharedPdfDto> {
    return this.pdfs.prepare(code, readerId, goneSignal(response));
  }

  @Get(':code/pdf')
  @Header('Cache-Control', 'private, no-store')
  @Header('X-Robots-Tag', 'noindex, nofollow')
  @ApiOperation({ summary: 'The PDF of a shared resume, once it is made' })
  @ApiProduces('application/pdf')
  @ApiResponse({
    status: 200,
    description: 'The PDF, as an attachment named after the person',
    schema: { type: 'string', format: 'binary' },
  })
  @ApiResponse({ status: 401, description: 'Open to signed-in users only' })
  @ApiResponse({ status: 404, description: 'No such link, or no PDF yet' })
  @ApiResponse({ status: 429, description: 'Too many requests from this IP' })
  async pdf(
    @Param('code') code: string,
    @CurrentUserId() readerId: string | undefined,
  ): Promise<StreamableFile> {
    const { pdf, disposition } = await this.pdfs.pdf(code, readerId);
    return new StreamableFile(pdf, {
      type: 'application/pdf',
      disposition,
      length: pdf.length,
    });
  }
}

/** Tells when the reader has left; also after the answer, when nobody listens any more. */
function goneSignal(response: Response): AbortSignal {
  const gone = new AbortController();
  response.once('close', () => gone.abort());
  // The reader may have left while the guards ran
  if (response.destroyed) gone.abort();
  return gone.signal;
}
