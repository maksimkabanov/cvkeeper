import {
  Body,
  Controller,
  Headers,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import type { IncomingHttpHeaders } from 'node:http';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { isPerson } from './is-person';
import { VisitDto } from './site-counts.dto';
import { SiteCountsService } from './site-counts.service';

/**
 * Requests to one route an address may send in a minute: several people of an
 * office, but no flood. In the memory of the process, like the limit of
 * shared resumes, whose module sets the `ThrottlerModule` up for the app.
 */
export const COUNTS_PER_MINUTE = 20;

/**
 * Adds to the totals of the day. Works without an account and takes nothing
 * that tells who sent it: cookies are not read, and the address and the
 * browser type are only looked at against floods and bots.
 */
@ApiTags('site-counts')
@Throttle({ default: { ttl: 60_000, limit: COUNTS_PER_MINUTE } })
@UseGuards(ThrottlerGuard)
@Controller('api/site-counts')
export class SiteCountsController {
  constructor(private readonly counts: SiteCountsService) {}

  @Post('visits')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Count a visit of the public site' })
  @ApiResponse({ status: 204, description: 'Counted, or left out as a bot' })
  @ApiResponse({ status: 400, description: 'Unknown source' })
  @ApiResponse({ status: 429, description: 'Too many requests from this IP' })
  async visit(
    @Body() { source }: VisitDto,
    @Headers() headers: IncomingHttpHeaders,
  ): Promise<void> {
    if (isPerson(headers)) await this.counts.add('visit', source);
  }

  @Post('sign-up-forms')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Count an opening of the sign-up form' })
  @ApiResponse({ status: 204, description: 'Counted, or left out as a bot' })
  @ApiResponse({ status: 429, description: 'Too many requests from this IP' })
  async signUpForm(@Headers() headers: IncomingHttpHeaders): Promise<void> {
    if (isPerson(headers)) await this.counts.add('signUpForm');
  }
}
