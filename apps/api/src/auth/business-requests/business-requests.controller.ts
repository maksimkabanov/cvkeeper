import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiBody, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { ServiceLimitReachedDto } from '../limit-reached';
import { type MailLanguage, RequestLanguage } from '../mail/mail-language';
import { MailRateLimit } from '../rate-limits';
import { AddBusinessRequestDto } from './business-requests.dto';
import { BusinessRequestsService } from './business-requests.service';

/** For a visitor of the site; the admin reads them in `AdminController`. */
@ApiTags('auth')
@Controller('api/auth/business-requests')
export class BusinessRequestsController {
  constructor(private readonly requests: BusinessRequestsService) {}

  @Post()
  @MailRateLimit()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiBody({ type: AddBusinessRequestDto })
  @ApiOperation({
    summary: 'Ask for a plan of a company',
    description:
      'Without an account. It makes none and charges nothing: we answer by email.',
  })
  @ApiResponse({ status: 204, description: 'Kept' })
  @ApiResponse({ status: 400, description: 'Bad Request' })
  @ApiResponse({ status: 403, description: 'Captcha check failed' })
  @ApiResponse({
    status: 503,
    description: 'All requests of the day are taken (`SERVICE_LIMIT_REACHED`)',
    type: ServiceLimitReachedDto,
  })
  addBusinessRequest(
    @Body() dto: AddBusinessRequestDto,
    @RequestLanguage() language: MailLanguage,
  ): Promise<void> {
    return this.requests.add(dto, language);
  }
}
