import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Res,
  StreamableFile,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiProduces,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import {
  type Account,
  CommonJwtAuthGuard,
  CurrentAccount,
  CurrentUserId,
} from '@repo/common-auth';
import type { Response } from 'express';
import { LimitReachedDto } from '../entitlements/limit-reached';
import { PrintAllowanceDto } from './dto/print-allowance.dto';
import { PrintJobDto } from './dto/print-job.dto';
import { PrintReadyDto } from './dto/print-ready.dto';
import { PrintsService } from './prints.service';
import type { PrintedPdf } from './renderer-client';

@ApiTags('Prints')
@ApiBearerAuth()
@UseGuards(CommonJwtAuthGuard)
@Controller('api/prints')
export class PrintsController {
  constructor(private readonly prints: PrintsService) {}

  @Get()
  @ApiOperation({ summary: 'How many PDFs the user may still get' })
  @ApiResponse({ status: 200, type: PrintAllowanceDto })
  allowance(@CurrentAccount() account: Account): Promise<PrintAllowanceDto> {
    return this.prints.allowance(account);
  }

  @Post('ready')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Whether the PDF of a resume is kept, so that it is free',
    description: 'Takes the body of `POST /api/prints/jobs`; counts nothing.',
  })
  @ApiBody({ schema: { type: 'object', additionalProperties: true } })
  @ApiResponse({ status: 200, type: PrintReadyDto })
  ready(
    @CurrentUserId() userId: string,
    @Body() body: Record<string, unknown>,
  ): Promise<PrintReadyDto> {
    return this.prints.ready(userId, body);
  }

  @Post('jobs')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({
    summary: 'Put a print of a resume into the queue, counted by the limit',
    description:
      'Takes the body of `POST /api/render/preview`; the renderer checks it ' +
      'when the print runs. A print that gives no PDF is not counted, nor is ' +
      'the same resume again while its PDF is kept: the answer is that print.',
  })
  @ApiBody({ schema: { type: 'object', additionalProperties: true } })
  @ApiResponse({ status: 202, type: PrintJobDto })
  @ApiResponse({
    status: 403,
    description:
      'The limit of the account is reached: of prints, or of different names when no saved resume has this one',
    type: LimitReachedDto,
  })
  @ApiResponse({
    status: 429,
    description: 'Too many prints of the user wait or run',
  })
  add(
    @CurrentAccount() account: Account,
    @Body() body: Record<string, unknown>,
  ): Promise<PrintJobDto> {
    return this.prints.add(account, body);
  }

  @Get('jobs/:id')
  @ApiOperation({
    summary: 'Wait for a print to end',
    description:
      'Answers when the print is over, or after 25 seconds with its state: ask again then. ' +
      'A waiting print nobody asks for is given up after 15 seconds and not counted.',
  })
  @ApiResponse({ status: 200, type: PrintJobDto })
  @ApiResponse({ status: 404, description: 'No such print, or it is too old' })
  wait(
    @CurrentUserId() userId: string,
    @Param('id') id: string,
    @Res({ passthrough: true }) response: Response,
  ): Promise<PrintJobDto> {
    // Also after the answer, when nobody listens any more
    const gone = new AbortController();
    response.once('close', () => gone.abort());
    if (response.destroyed) gone.abort();
    return this.prints.wait(userId, id, { signal: gone.signal });
  }

  @Get('jobs/:id/pdf')
  @ApiOperation({ summary: 'The PDF of a print, kept for 7 days' })
  @ApiProduces('application/pdf')
  @ApiResponse({
    status: 200,
    description: 'The PDF, as an attachment named after the person',
    schema: { type: 'string', format: 'binary' },
  })
  @ApiResponse({ status: 404, description: 'There is no PDF, or no longer' })
  async pdf(
    @CurrentUserId() userId: string,
    @Param('id') id: string,
  ): Promise<StreamableFile> {
    return fileOf(await this.prints.pdf(userId, id));
  }

  @Post()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Print a resume to an A4 PDF within one request',
    description:
      'The same queue as `POST /api/prints/jobs`, but the answer is the PDF. ' +
      'After 50 seconds it answers 503.',
  })
  @ApiBody({ schema: { type: 'object', additionalProperties: true } })
  @ApiProduces('application/pdf')
  @ApiResponse({
    status: 200,
    description: 'The PDF, as an attachment named after the person',
    schema: { type: 'string', format: 'binary' },
  })
  @ApiResponse({
    status: 403,
    description:
      'The limit of the account is reached: of prints, or of different names when no saved resume has this one',
    type: LimitReachedDto,
  })
  @ApiResponse({ status: 422, description: 'Refused by the renderer' })
  @ApiResponse({
    status: 429,
    description: 'Too many prints of the user wait or run',
  })
  @ApiResponse({
    status: 503,
    description: 'The print failed or took too long',
  })
  async print(
    @CurrentAccount() account: Account,
    @Body() body: Record<string, unknown>,
  ): Promise<StreamableFile> {
    return fileOf(await this.prints.print(account, body));
  }
}

const fileOf = ({ pdf, disposition }: PrintedPdf) =>
  new StreamableFile(pdf, {
    type: 'application/pdf',
    disposition,
    length: pdf.length,
  });
