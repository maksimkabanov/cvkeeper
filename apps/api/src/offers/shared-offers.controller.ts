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
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { CurrentUserId } from '@repo/common-auth';
import type { Response } from 'express';
import { CompaniesGuard } from '../companies/companies.guard';
import { PagesRateLimit } from '../resume-links/pages-per-minute';
import {
  SharedPdfDto,
  SharedPdfLimitDto,
  SharedResumeDto,
  SharedResumeQueryDto,
} from '../resume-links/dto/resume-link.dto';
import { goneSignal } from '../resume-links/gone-signal';
import { OptionalJwtGuard } from '../resume-links/optional-jwt.guard';
import { pdfFile } from '../resume-links/pdf-file';
import { SharedPdfsService } from '../resume-links/shared-pdfs.service';
import { SharedResumesService } from '../resume-links/shared-resumes.service';
import { archiveDisposition, archiveOf } from './offer-archive';
import { OpenOffers } from './open-offers';
import { SharedOfferDto } from './shared-offers.dto';

/** Archives one address may download in a minute: each is several MB. */
export const ARCHIVES_PER_MINUTE = 20;

const NOT_SHOWN = { status: 404, description: 'No such offer, or it is over' };
const SIGN_IN = { status: 401, description: 'Open to signed-in users only' };
const TOO_MANY = { status: 429, description: 'Too many requests from this IP' };

/**
 * The page of an offer for the client, who needs no account. As shared resumes
 * (`SharedResumesController`): nothing is kept by a browser or a proxy, so a
 * closed offer is gone at once.
 */
@ApiTags('shared-offers')
@PagesRateLimit()
@UseGuards(ThrottlerGuard, CompaniesGuard, OptionalJwtGuard)
@Controller('api/shared-offers')
export class SharedOffersController {
  constructor(
    private readonly offers: OpenOffers,
    private readonly pages: SharedResumesService,
    private readonly pdfs: SharedPdfsService,
  ) {}

  @Get(':code')
  @Header('Cache-Control', 'private, no-store')
  @Header('X-Robots-Tag', 'noindex, nofollow')
  @ApiOperation({
    summary: 'An offer with its people, without their resumes',
    description: 'Managers of the company get a draft too.',
  })
  @ApiResponse({ status: 200, type: SharedOfferDto })
  @ApiResponse(SIGN_IN)
  @ApiResponse(NOT_SHOWN)
  @ApiResponse(TOO_MANY)
  offer(
    @Param('code') code: string,
    @CurrentUserId() readerId: string | undefined,
  ): Promise<SharedOfferDto> {
    return this.offers.offer(code, readerId);
  }

  @Get(':code/people/:personId')
  @Header('Cache-Control', 'private, no-store')
  @Header('X-Robots-Tag', 'noindex, nofollow')
  @ApiOperation({
    summary: 'The page of a resume in an offer',
    description:
      'Answers within 15 seconds, with the page or with the time left.',
  })
  @ApiResponse({ status: 200, type: SharedResumeDto })
  @ApiResponse(SIGN_IN)
  @ApiResponse(NOT_SHOWN)
  @ApiResponse(TOO_MANY)
  @ApiResponse({ status: 503, description: 'The page cannot be made now' })
  page(
    @Param('code') code: string,
    @Param('personId') personId: string,
    @Query() { ticket }: SharedResumeQueryDto,
    @CurrentUserId() readerId: string | undefined,
    @Res({ passthrough: true }) response: Response,
  ): Promise<SharedResumeDto> {
    return this.pages.page(() => this.offers.resume(code, personId, readerId), {
      ticket,
      signal: goneSignal(response),
    });
  }

  @Post(':code/people/:personId/pdf')
  @HttpCode(HttpStatus.OK)
  @Header('Cache-Control', 'private, no-store')
  @ApiOperation({
    summary: 'Have the PDF of a resume in an offer made',
    description:
      'Answers within 5 seconds: the PDF can be downloaded, or the time left.',
  })
  @ApiResponse({ status: 200, type: SharedPdfDto })
  @ApiResponse(SIGN_IN)
  @ApiResponse({
    status: 403,
    description: 'Too many new PDFs of this company today',
    type: SharedPdfLimitDto,
  })
  @ApiResponse(NOT_SHOWN)
  @ApiResponse(TOO_MANY)
  @ApiResponse({ status: 503, description: 'The PDF cannot be made now' })
  preparePdf(
    @Param('code') code: string,
    @Param('personId') personId: string,
    @CurrentUserId() readerId: string | undefined,
    @Res({ passthrough: true }) response: Response,
  ): Promise<SharedPdfDto> {
    return this.pdfs.prepare(
      () => this.offers.resume(code, personId, readerId),
      goneSignal(response),
    );
  }

  @Get(':code/people/:personId/pdf')
  @Header('Cache-Control', 'private, no-store')
  @Header('X-Robots-Tag', 'noindex, nofollow')
  @ApiOperation({ summary: 'The PDF of a resume in an offer, once it is made' })
  @ApiProduces('application/pdf')
  @ApiResponse({
    status: 200,
    description: 'The PDF, as an attachment',
    schema: { type: 'string', format: 'binary' },
  })
  @ApiResponse(SIGN_IN)
  @ApiResponse({ status: 404, description: 'No such offer, or no PDF yet' })
  @ApiResponse(TOO_MANY)
  async pdf(
    @Param('code') code: string,
    @Param('personId') personId: string,
    @CurrentUserId() readerId: string | undefined,
  ): Promise<StreamableFile> {
    const resume = await this.offers.resume(code, personId, readerId);
    return pdfFile(await this.pdfs.pdf(resume));
  }

  @Post(':code/archive')
  @HttpCode(HttpStatus.OK)
  @Header('Cache-Control', 'private, no-store')
  @ApiOperation({
    summary: 'Have the PDFs of all people of an offer made',
    description:
      'Answers within 5 seconds: the archive can be downloaded, or the time left.',
  })
  @ApiResponse({ status: 200, type: SharedPdfDto })
  @ApiResponse(SIGN_IN)
  @ApiResponse({
    status: 403,
    description: 'Too many new PDFs of this company today',
    type: SharedPdfLimitDto,
  })
  @ApiResponse(NOT_SHOWN)
  @ApiResponse(TOO_MANY)
  @ApiResponse({ status: 503, description: 'A PDF cannot be made now' })
  prepareArchive(
    @Param('code') code: string,
    @CurrentUserId() readerId: string | undefined,
    @Res({ passthrough: true }) response: Response,
  ): Promise<SharedPdfDto> {
    return this.pdfs.prepare(
      async () => (await this.offers.resumes(code, readerId)).resumes,
      goneSignal(response),
    );
  }

  @Get(':code/archive')
  @Throttle({ default: { limit: ARCHIVES_PER_MINUTE, ttl: 60_000 } })
  @Header('Cache-Control', 'private, no-store')
  @Header('X-Robots-Tag', 'noindex, nofollow')
  @ApiOperation({
    summary:
      'The PDFs of all people of an offer in one ZIP, once they are made',
  })
  @ApiProduces('application/zip')
  @ApiResponse({
    status: 200,
    description: 'The archive, as an attachment named after the offer',
    schema: { type: 'string', format: 'binary' },
  })
  @ApiResponse(SIGN_IN)
  @ApiResponse({ status: 404, description: 'No such offer, or no PDFs yet' })
  @ApiResponse(TOO_MANY)
  async archive(
    @Param('code') code: string,
    @CurrentUserId() readerId: string | undefined,
  ): Promise<StreamableFile> {
    const { title, resumes } = await this.offers.resumes(code, readerId);
    await this.pdfs.assertMade(resumes);
    return new StreamableFile(
      archiveOf(
        resumes.map((resume, index) => async () => {
          // Again, as a slow connection may take longer than they are kept
          await this.pdfs.assertMade(resumes.slice(index));
          return this.pdfs.pdf(resume);
        }),
      ),
      { type: 'application/zip', disposition: archiveDisposition(title) },
    );
  }
}
