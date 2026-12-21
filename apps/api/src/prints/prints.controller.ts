import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Req,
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
} from '@repo/common-auth';
import type { Request, Response } from 'express';
import { LimitReachedDto } from '../entitlements/limit-reached';
import { PrintAllowanceDto } from './dto/print-allowance.dto';
import { PrintsService } from './prints.service';
import { RendererRefusal } from './renderer-client';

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

  @Post()
  @HttpCode(200)
  @ApiOperation({
    summary: 'Print a resume to an A4 PDF, counted against the limit',
    description:
      'Takes the body of `POST /api/render/preview`; the renderer checks it. ' +
      'A print that gives no PDF is not counted.',
  })
  @ApiBody({ schema: { type: 'object', additionalProperties: true } })
  @ApiProduces('application/pdf')
  @ApiResponse({
    status: 200,
    description: 'The PDF, as an attachment named after the person',
    schema: { type: 'string', format: 'binary' },
  })
  @ApiResponse({ status: 400, description: 'Refused by the renderer' })
  @ApiResponse({
    status: 403,
    description: 'The limit of the account is reached',
    type: LimitReachedDto,
  })
  @ApiResponse({ status: 404, description: 'No template with this id' })
  @ApiResponse({
    status: 429,
    description:
      'Too many prints in a short time; `Retry-After` says in how many seconds to try again',
  })
  @ApiResponse({
    status: 503,
    description: 'Too many prints at once, or the print took too long',
  })
  async print(
    @CurrentAccount() account: Account,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
    @Body() body: Record<string, unknown>,
  ): Promise<StreamableFile> {
    try {
      const { pdf, disposition } = await this.prints.print(
        account,
        accessTokenOf(request),
        body,
      );
      return new StreamableFile(pdf, {
        type: 'application/pdf',
        disposition,
        length: pdf.length,
      });
    } catch (error) {
      if (error instanceof RendererRefusal && error.retryAfter) {
        response.setHeader('Retry-After', error.retryAfter);
      }
      throw error;
    }
  }
}

/** The token `CommonJwtAuthGuard` has accepted: the cookie goes first there too. */
function accessTokenOf(request: Request): string {
  const cookies = request.cookies as Record<string, string | undefined>;
  return (
    cookies.access_token ??
    (request.headers.authorization ?? '').replace(/^bearer\s+/i, '')
  );
}
