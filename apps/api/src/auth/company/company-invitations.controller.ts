import {
  Body,
  Controller,
  Delete,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { CommonJwtAuthGuard, CurrentUserId } from '@repo/common-auth';
import type { Response } from 'express';

import { sendSession } from '../auth-cookies';
import { LoginResult } from '../dto/auth.dto';
import { LimitReachedDto, ServiceLimitReachedDto } from '../limit-reached';
import { type MailLanguage, RequestLanguage } from '../mail/mail-language';
import { CredentialRateLimit, InvitationRateLimit } from '../rate-limits';
import {
  AcceptCompanyInvitationDto,
  CompanyInvitationCodeDto,
  CompanyInvitationDto,
  CompanyInvitationRefusedDto,
  SendCompanyInvitationDto,
} from './company-invitations.dto';
import { CompanyInvitationsService } from './company-invitations.service';

/** Links that make an account of a company for an employee. */
@ApiTags('auth')
@Controller('api/auth')
export class CompanyInvitationsController {
  constructor(private readonly invitations: CompanyInvitationsService) {}

  @UseGuards(CommonJwtAuthGuard)
  @Post('company/invitations')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Invite an employee of the company the user owns, by email',
    description:
      'The link works once and for 7 days; the last one of the employee stops working. It makes an account, or lets a stopped one in again.',
  })
  @ApiResponse({ status: 204, description: 'The email is on its way' })
  @ApiResponse({ status: 404, description: 'No such employee' })
  @ApiResponse({ status: 409, type: CompanyInvitationRefusedDto })
  @ApiResponse({
    status: 429,
    type: LimitReachedDto,
    description:
      'Over a limit of the day; without `code`, the employee got one within a minute',
  })
  @ApiResponse({ status: 503, type: ServiceLimitReachedDto })
  send(
    @CurrentUserId() userId: string,
    @Body() dto: SendCompanyInvitationDto,
    @RequestLanguage() language: MailLanguage,
  ): Promise<void> {
    return this.invitations.send(userId, dto, language);
  }

  @UseGuards(CommonJwtAuthGuard)
  @Delete('company/invitations/:employeeId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Cancel the invitation of an employee',
    description: 'Safe to repeat.',
  })
  @ApiResponse({ status: 204, description: 'The link does not work any more' })
  cancel(
    @CurrentUserId() userId: string,
    @Param('employeeId') employeeId: string,
  ): Promise<void> {
    return this.invitations.cancel(userId, employeeId);
  }

  @InvitationRateLimit()
  @Post('company-invitations/find')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Which company invites, and whom',
    description: 'For the person who got the link, signed in or not.',
  })
  @ApiResponse({ status: 200, type: CompanyInvitationDto })
  @ApiResponse({ status: 404, description: 'No such invitation' })
  @ApiResponse({ status: 410, description: 'Used, cancelled or too old' })
  find(
    @Body() { code }: CompanyInvitationCodeDto,
  ): Promise<CompanyInvitationDto> {
    return this.invitations.find(code);
  }

  @CredentialRateLimit()
  @Post('company-invitations/accept')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Accept an invitation to an account of a company',
    description:
      'Makes the account, which belongs to the company, and signs in to it.',
  })
  @ApiResponse({ status: 200, type: LoginResult })
  @ApiResponse({ status: 404, description: 'No such invitation' })
  @ApiResponse({ status: 409, type: CompanyInvitationRefusedDto })
  @ApiResponse({ status: 410, description: 'Used, cancelled or too old' })
  @ApiResponse({ status: 503, description: 'Not accepted; try again' })
  async accept(
    @Body() dto: AcceptCompanyInvitationDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<LoginResult> {
    return sendSession(res, await this.invitations.accept(dto));
  }
}
