import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { ThrottlerGuard } from '@nestjs/throttler';
import { reportClientError } from '@repo/error-reporting';
import { SiteErrorDto } from './dto/site-error.dto';

/**
 * Of all visitors together: made-up reports must not use up the quota of Sentry,
 * 5000 a month on the free plan, that the services share. It also limits the
 * releases a made-up `version` can add there.
 */
const REPORTS_PER_DAY = 50;

/** Errors of the site (`web`) in the browsers of its visitors, who have no account: limited by IP address and in total. */
@ApiTags('client-errors')
@UseGuards(ThrottlerGuard)
@Controller('api/site-errors')
export class SiteErrorsController {
  @Post()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Report an unexpected error of a page of the site',
    description:
      'Sent on only when error reports are on. The message is passed on only when it is known to hold no data of a user.',
  })
  @ApiResponse({ status: 204, description: 'Taken' })
  @ApiResponse({ status: 400, description: 'Invalid report' })
  @ApiResponse({ status: 429, description: 'Too many requests from this IP' })
  report(@Body() dto: SiteErrorDto): void {
    const { type, message, frames, operation, route, version } = dto;
    reportClientError(
      'web',
      { type, message, frames },
      { operation, route, version },
      { maxPerDay: REPORTS_PER_DAY },
    );
  }
}
